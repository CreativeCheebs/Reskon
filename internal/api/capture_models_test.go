package api

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"jitterbug/internal/auth"
	"jitterbug/internal/capture"
	"jitterbug/internal/db"
)

type captureModelTransport func(*http.Request) (*http.Response, error)

func (f captureModelTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestCaptureModelsDraftKeysAndIsolation(t *testing.T) {
	store, err := auth.Open(t.TempDir(), "")
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	endpoint := capture.FireworksEndpoint
	p := &capture.Parser{Config: func(ctx context.Context) capture.Config {
		var key string
		_, _ = db.FromContext(ctx).Setting(ctx, "llm_api_key", &key)
		return capture.Config{Endpoint: endpoint, APIKey: key, Provider: capture.ProviderForEndpoint(endpoint)}
	}}
	s := New(store, p, nil)
	var received []string
	s.CaptureClient = &http.Client{Transport: captureModelTransport(func(r *http.Request) (*http.Response, error) {
		received = append(received, r.Header.Get("Authorization"))
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"data":[{"id":"accounts/fireworks/models/gpt-oss-120b","supports_chat":true}]}`))}, nil
	})}
	srv := httptest.NewServer(s)
	defer srv.Close()
	alice := newClient(t, srv)
	if code := alice.do("POST", "/api/capture/models", m{"provider": "fireworks"}, nil); code != 401 {
		t.Fatalf("signed out=%d", code)
	}
	alice.do("POST", "/api/auth/setup", m{"username": "alice", "password": "correct horse"}, nil)
	alice.do("PUT", "/api/settings/llm_api_key", "alice-secret", nil)
	var models struct {
		Models []capture.Model `json:"models"`
	}
	if code := alice.do("POST", "/api/capture/models", m{"provider": "fireworks", "api_key": "draft-secret"}, &models); code != 200 || len(models.Models) != 1 {
		t.Fatalf("models=%+v code=%d", models, code)
	}
	if code := alice.do("POST", "/api/capture/models", m{"provider": "fireworks"}, nil); code != 200 {
		t.Fatalf("saved-key listing=%d", code)
	}
	if strings.Join(received, ",") != "Bearer draft-secret,Bearer alice-secret" {
		t.Fatalf("wrong keys: %v", received)
	}
	alice.do("POST", "/api/users", m{"username": "bob", "password": "bobs password"}, nil)
	bob := newClient(t, srv)
	bob.do("POST", "/api/auth/login", m{"username": "bob", "password": "bobs password"}, nil)
	if code := bob.do("POST", "/api/capture/models", m{"provider": "fireworks"}, nil); code != 400 {
		t.Fatalf("Bob reused Alice key: %d", code)
	}
	endpoint = "http://another.example/v1"
	if code := alice.do("POST", "/api/capture/models", m{"provider": "fireworks"}, nil); code != 400 {
		t.Fatalf("key reused for changed provider: %d", code)
	}
	if len(received) != 2 {
		t.Fatal("unexpected provider calls")
	}
	if code := alice.do("POST", "/api/capture/models", m{"provider": "custom", "api_key": "secret"}, nil); code != 400 {
		t.Fatalf("custom catalogue=%d", code)
	}
}
