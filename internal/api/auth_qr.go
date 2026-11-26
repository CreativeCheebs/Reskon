package api

import (
	"errors"
	"net"
	"net/http"

	"jitterbug/internal/auth"
)

func qrNoStore(w http.ResponseWriter) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Pragma", "no-cache")
}

func (s *Server) authQRCreate(w http.ResponseWriter, r *http.Request) {
	qrNoStore(w)
	cookie, err := r.Cookie(cookieName)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "unauthenticated", "sign in before showing a QR code")
		return
	}
	code, err := s.Auth.IssueQRLogin(r.Context(), cookie.Value)
	if errors.Is(err, auth.ErrNoSession) {
		writeError(w, http.StatusUnauthorized, "unauthenticated", "sign in before showing a QR code")
		return
	}
	if errors.Is(err, auth.ErrQRBusy) {
		writeError(w, http.StatusServiceUnavailable, "busy", err.Error())
		return
	}
	respond(w, code, err)
}

type qrCodeBody struct {
	Code string `json:"code"`
}

func (s *Server) authQRCancel(w http.ResponseWriter, r *http.Request) {
	qrNoStore(w)
	var body qrCodeBody
	if err := decodeBody(r, &body); err != nil {
		respond(w, nil, err)
		return
	}
	cookie, err := r.Cookie(cookieName)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "unauthenticated", "sign in before cancelling a QR code")
		return
	}
	s.Auth.CancelQRLogin(cookie.Value, body.Code)
	respond(w, map[string]bool{"ok": true}, nil)
}

func (s *Server) authQRRedeem(w http.ResponseWriter, r *http.Request) {
	qrNoStore(w)
	var body qrCodeBody
	if err := decodeBody(r, &body); err != nil {
		respond(w, nil, err)
		return
	}
	ip := s.clientIP(r)
	if ip == "" {
		// QR attempts have no username to limit. An untrusted forwarded
		// header must not turn their per-client limit into a global lockout.
		ip, _, _ = net.SplitHostPort(r.RemoteAddr)
		if ip == "" {
			ip = r.RemoteAddr
		}
	}
	u, token, err := s.Auth.RedeemQRLogin(auth.WithClient(r.Context(), ip), body.Code, r.UserAgent())
	switch {
	case errors.Is(err, auth.ErrLocked):
		writeError(w, http.StatusTooManyRequests, "locked", "too many QR sign-in attempts; try again in a few minutes")
	case errors.Is(err, auth.ErrQRLogin):
		writeError(w, http.StatusUnauthorized, "unauthenticated", err.Error())
	case err != nil:
		respond(w, nil, err)
	default:
		s.setSessionCookie(w, r, token, auth.SessionTTL)
		respond(w, map[string]any{"user": u}, nil)
	}
}
