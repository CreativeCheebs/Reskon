package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"jitterbug/internal/auth"
)

func qrDesktop(t *testing.T) (*httptest.Server, *client) {
	t.Helper()
	srv := newServer(t)
	desktop := newClient(t, srv)
	if status := desktop.do("POST", "/api/auth/setup", m{"username": "alice", "password": "correct horse"}, nil); status != 200 {
		t.Fatalf("setup: %d", status)
	}
	return srv, desktop
}

func issueQR(t *testing.T, desktop *client) auth.QRLoginCode {
	t.Helper()
	req, _ := http.NewRequest("POST", desktop.url+"/api/auth/qr", nil)
	response, err := desktop.h.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if response.StatusCode != 200 || response.Header.Get("Cache-Control") != "no-store" {
		t.Fatalf("QR issuance status/cache policy: %d %s", response.StatusCode, response.Header.Get("Cache-Control"))
	}
	var code auth.QRLoginCode
	if err := json.NewDecoder(response.Body).Decode(&code); err != nil {
		t.Fatal(err)
	}
	return code
}

func TestQRHTTPFlow(t *testing.T) {
	srv, desktop := qrDesktop(t)
	phone := newClient(t, srv)
	if status := phone.do("POST", "/api/auth/qr", nil, nil); status != 401 {
		t.Fatalf("signed-out issuance: %d", status)
	}
	if status := phone.do("DELETE", "/api/auth/qr", m{"code": "unknown"}, nil); status != 401 {
		t.Fatalf("signed-out cancellation: %d", status)
	}
	if status := phone.do("GET", "/api/auth/qr/redeem", nil, nil); status != 401 {
		t.Fatalf("GET redemption must not be public: %d", status)
	}
	code := issueQR(t, desktop)
	data, _ := json.Marshal(m{"code": code.Code})
	response, err := phone.h.Post(srv.URL+"/api/auth/qr/redeem", "application/json", bytes.NewReader(data))
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if response.StatusCode != 200 || response.Header.Get("Cache-Control") != "no-store" {
		t.Fatalf("redemption status/cache policy: %d %s", response.StatusCode, response.Header.Get("Cache-Control"))
	}
	var body struct{ User auth.User }
	if err := json.NewDecoder(response.Body).Decode(&body); err != nil || body.User.Username != "alice" {
		t.Fatalf("wrong signed-in account: %v", err)
	}
	var session *http.Cookie
	for _, cookie := range response.Cookies() {
		if cookie.Name == cookieName {
			session = cookie
		}
	}
	if session == nil || !session.HttpOnly || session.SameSite != http.SameSiteLaxMode || session.Path != "/" || session.MaxAge != int(auth.SessionTTL.Seconds()) {
		t.Fatal("wrong phone session cookie flags")
	}
	if session.Value == code.Code {
		t.Fatal("QR code reused as the login session")
	}
	if status := phone.do("GET", "/api/bootstrap", nil, nil); status != 200 {
		t.Fatalf("phone did not receive a usable sign-in: %d", status)
	}
	if status := newClient(t, srv).do("POST", "/api/auth/qr/redeem", m{"code": code.Code}, nil); status != 401 {
		t.Fatalf("used QR accepted: %d", status)
	}
}

func TestQRHTTPOriginCancelAndSecureCookie(t *testing.T) {
	srv, desktop := qrDesktop(t)
	code := issueQR(t, desktop)
	for _, route := range []string{"/api/auth/qr", "/api/auth/qr/redeem"} {
		request, _ := http.NewRequest("POST", srv.URL+route, strings.NewReader(`{"code":"`+code.Code+`"}`))
		request.Header.Set("Origin", "https://other.example")
		response, err := desktop.h.Do(request)
		if err != nil {
			t.Fatal(err)
		}
		response.Body.Close()
		if response.StatusCode != 403 {
			t.Fatalf("cross-origin %s accepted: %d", route, response.StatusCode)
		}
	}
	if status := desktop.do("DELETE", "/api/auth/qr", m{"code": code.Code}, nil); status != 200 {
		t.Fatalf("cancellation: %d", status)
	}
	if status := newClient(t, srv).do("POST", "/api/auth/qr/redeem", m{"code": code.Code}, nil); status != 401 {
		t.Fatalf("cancelled QR accepted: %d", status)
	}
	code = issueQR(t, desktop)
	srv.Config.Handler.(*Server).SecureCookie = true
	response, err := http.Post(srv.URL+"/api/auth/qr/redeem", "application/json", strings.NewReader(`{"code":"`+code.Code+`"}`))
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if response.StatusCode != 200 || len(response.Cookies()) != 1 || !response.Cookies()[0].Secure {
		t.Fatal("secure-cookie server issued an insecure QR session")
	}
}

func TestQRHTTPThrottlingUsesRealClientWithUntrustedForwardedHeader(t *testing.T) {
	srv, desktop := qrDesktop(t)
	code := issueQR(t, desktop)
	handler := srv.Config.Handler
	request := func(ip, value string) int {
		r := httptest.NewRequest("POST", "/api/auth/qr/redeem", strings.NewReader(`{"code":"`+value+`"}`))
		r.RemoteAddr = ip + ":12345"
		r.Header.Set("X-Forwarded-For", "malicious-untrusted-header")
		w := httptest.NewRecorder()
		handler.ServeHTTP(w, r)
		return w.Code
	}
	for i := 0; i < 5; i++ {
		if status := request("192.0.2.1", "bad"); status != 401 {
			t.Fatalf("failed guess %d: %d", i, status)
		}
	}
	if status := request("192.0.2.1", code.Code); status != 429 {
		t.Fatalf("guess limit: %d", status)
	}
	if status := request("192.0.2.2", code.Code); status != 200 {
		t.Fatalf("another client was locked: %d", status)
	}
}
