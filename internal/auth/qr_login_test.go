package auth

import (
	"context"
	"errors"
	"fmt"
	"path/filepath"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"jitterbug/internal/db"
)

func qrStore(t *testing.T) (*Store, *User, string) {
	t.Helper()
	s, err := Open(t.TempDir(), "")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = s.Close() })
	u, err := s.Setup(context.Background(), "alice", "correct horse")
	if err != nil {
		t.Fatal(err)
	}
	token, err := s.newSession(context.Background(), u.ID, "desktop")
	if err != nil {
		t.Fatal(err)
	}
	return s, u, token
}

func TestQRLoginOneUseAndSeparateSession(t *testing.T) {
	s, u, source := qrStore(t)
	ctx := context.Background()
	code, err := s.IssueQRLogin(ctx, source)
	if err != nil {
		t.Fatal(err)
	}
	if len(code.Code) != 64 || code.Username != u.Username || time.Until(code.ExpiresAt) > QRLoginTTL || time.Until(code.ExpiresAt) < QRLoginTTL-time.Second {
		t.Fatal("wrong QR response shape or expiry")
	}
	if _, ok := s.qrTickets[code.Code]; ok {
		t.Fatal("raw QR secret stored")
	}
	if _, ok := s.qrTickets[tokenHash(code.Code)]; !ok {
		t.Fatal("QR verifier missing")
	}
	phoneUser, phone, err := s.RedeemQRLogin(ctx, code.Code, "phone")
	if err != nil || phoneUser.ID != u.ID || phone == source || phone == code.Code {
		t.Fatalf("QR redemption: %v", err)
	}
	if _, err := s.SessionUser(ctx, phone); err != nil {
		t.Fatal(err)
	}
	if _, _, err := s.RedeemQRLogin(ctx, code.Code, "second phone"); !errors.Is(err, ErrQRLogin) {
		t.Fatalf("reuse: %v", err)
	}
	if err := s.Logout(ctx, phone); err != nil {
		t.Fatal(err)
	}
	if _, err := s.SessionUser(ctx, source); err != nil {
		t.Fatal("phone sign-out ended desktop session")
	}
}

func TestQRLoginConcurrentRedemption(t *testing.T) {
	s, u, source := qrStore(t)
	code, err := s.IssueQRLogin(context.Background(), source)
	if err != nil {
		t.Fatal(err)
	}
	var success atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 12; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			ctx := WithClient(context.Background(), fmt.Sprintf("client-%d", i))
			if _, _, err := s.RedeemQRLogin(ctx, code.Code, "phone"); err == nil {
				success.Add(1)
			} else if !errors.Is(err, ErrQRLogin) {
				t.Errorf("concurrent redemption: %v", err)
			}
		}(i)
	}
	wg.Wait()
	var sessions int
	if err := s.sql.QueryRow(`SELECT COUNT(*) FROM login_session WHERE user_id=?`, u.ID).Scan(&sessions); err != nil {
		t.Fatal(err)
	}
	if success.Load() != 1 || sessions != 2 {
		t.Fatalf("successes %d, sessions %d; want one phone and one desktop", success.Load(), sessions)
	}
}

func TestQRLoginInvalidation(t *testing.T) {
	for _, reason := range []string{"expired code", "desktop sign-out", "expired session", "password changed", "disabled account"} {
		t.Run(reason, func(t *testing.T) {
			s, u, source := qrStore(t)
			ctx := context.Background()
			if reason == "disabled account" {
				if _, err := s.CreateUser(ctx, "admin2", "another admin", true); err != nil {
					t.Fatal(err)
				}
			}
			code, err := s.IssueQRLogin(ctx, source)
			if err != nil {
				t.Fatal(err)
			}
			switch reason {
			case "expired code":
				ticket := s.qrTickets[tokenHash(code.Code)]
				ticket.expires = time.Now().Add(-time.Second)
				s.qrTickets[tokenHash(code.Code)] = ticket
			case "desktop sign-out":
				err = s.Logout(ctx, source)
			case "expired session":
				_, err = s.sql.Exec(`UPDATE login_session SET expires_at=? WHERE token_hash=?`, db.FormatTime(time.Now().Add(-time.Hour)), tokenHash(source))
			case "password changed":
				err = s.ChangePassword(ctx, u.ID, "correct horse", "a new password", source)
			case "disabled account":
				err = s.SetDisabled(ctx, u.ID, true)
			}
			if err != nil {
				t.Fatal(err)
			}
			if _, _, err := s.RedeemQRLogin(ctx, code.Code, "phone"); !errors.Is(err, ErrQRLogin) {
				t.Fatalf("invalidated code: %v", err)
			}
		})
	}
}

func TestQRLoginReplacementAndScopedCancel(t *testing.T) {
	s, u, source := qrStore(t)
	ctx := context.Background()
	first, _ := s.IssueQRLogin(ctx, source)
	second, _ := s.IssueQRLogin(ctx, source)
	if _, _, err := s.RedeemQRLogin(ctx, first.Code, "phone"); !errors.Is(err, ErrQRLogin) {
		t.Fatalf("replaced code: %v", err)
	}
	other, err := s.newSession(ctx, u.ID, "another desktop")
	if err != nil {
		t.Fatal(err)
	}
	s.CancelQRLogin(other, second.Code)
	s.CancelQRLogin(source, first.Code)
	if _, _, err := s.RedeemQRLogin(ctx, second.Code, "phone"); err != nil {
		t.Fatal("stale or other-session cancellation revoked current code:", err)
	}
	third, _ := s.IssueQRLogin(ctx, source)
	s.CancelQRLogin(source, third.Code)
	if _, _, err := s.RedeemQRLogin(ctx, third.Code, "phone"); !errors.Is(err, ErrQRLogin) {
		t.Fatalf("cancelled code: %v", err)
	}
}

func TestQRLoginIssuanceRequiresSessionAndMemoryIsBounded(t *testing.T) {
	s, u, source := qrStore(t)
	ctx := context.Background()
	if _, err := s.IssueQRLogin(ctx, ""); !errors.Is(err, ErrNoSession) {
		t.Fatalf("signed-out issuance: %v", err)
	}
	first, _ := s.IssueQRLogin(ctx, source)
	oldest := s.qrTickets[tokenHash(first.Code)]
	oldest.expires = oldest.expires.Add(-time.Second)
	s.qrTickets[tokenHash(first.Code)] = oldest
	for i := 0; i < maxQRPerUser; i++ {
		session, err := s.newSession(ctx, u.ID, "desktop")
		if err != nil {
			t.Fatal(err)
		}
		if _, err := s.IssueQRLogin(ctx, session); err != nil {
			t.Fatal(err)
		}
	}
	if len(s.qrTickets) != maxQRPerUser {
		t.Fatal("per-account pending QR limit not applied")
	}
	if _, _, err := s.RedeemQRLogin(ctx, first.Code, "phone"); !errors.Is(err, ErrQRLogin) {
		t.Fatalf("oldest code not evicted: %v", err)
	}
}

func TestQRLoginRestartAndAttemptLimits(t *testing.T) {
	s, _, source := qrStore(t)
	ctx := context.Background()
	code, _ := s.IssueQRLogin(ctx, source)
	// Another Store sees the same sessions, but no ephemeral QR codes.
	reopened, err := Open(filepath.Clean(s.dataDir), "")
	if err != nil {
		t.Fatal(err)
	}
	defer reopened.Close()
	if _, _, err := reopened.RedeemQRLogin(ctx, code.Code, "phone"); !errors.Is(err, ErrQRLogin) {
		t.Fatalf("code survived store restart: %v", err)
	}
	bad := WithClient(ctx, "bad-client")
	for i := 0; i < maxFailures; i++ {
		if _, _, err := s.RedeemQRLogin(bad, "invalid", "phone"); !errors.Is(err, ErrQRLogin) {
			t.Fatalf("bad-code attempt: %v", err)
		}
	}
	if _, _, err := s.RedeemQRLogin(bad, code.Code, "phone"); !errors.Is(err, ErrLocked) {
		t.Fatalf("QR attempt limit: %v", err)
	}
	if _, _, err := s.RedeemQRLogin(WithClient(ctx, "good-client"), code.Code, "phone"); err != nil {
		t.Fatal("another client was locked out:", err)
	}
}
