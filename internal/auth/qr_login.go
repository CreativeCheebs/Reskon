package auth

import (
	"context"
	"encoding/hex"
	"errors"
	"time"

	"jitterbug/internal/db"
)

// QRLoginTTL is deliberately much shorter than a normal login session.
// Pending codes live only in memory: restarting the server cancels them.
const QRLoginTTL = 2 * time.Minute

const maxQRTickets = 1000
const maxQRPerUser = 5

var ErrQRLogin = errors.New("QR code has expired or was already used; show a new code on your computer")
var ErrQRBusy = errors.New("too many pending QR codes; try again in two minutes")

type qrLoginTicket struct {
	userID       int64
	sourceHash   string
	passwordHash string
	expires      time.Time
}

// QRLoginCode is sent only to the signed-in browser that requested it.
type QRLoginCode struct {
	Code      string    `json:"code"`
	ExpiresAt time.Time `json:"expires_at"`
	Username  string    `json:"username"`
}

// IssueQRLogin replaces this browser session's previous code. The map keeps
// only one-way hashes, never QR secrets or the browser's session token.
func (s *Store) IssueQRLogin(ctx context.Context, sourceToken string) (*QRLoginCode, error) {
	u, err := s.SessionAlive(ctx, sourceToken)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	sourceHash := tokenHash(sourceToken)
	s.qrMu.Lock()
	defer s.qrMu.Unlock()
	if s.qrTickets == nil {
		s.qrTickets = make(map[string]qrLoginTicket)
	}
	var oldestKey string
	var oldest time.Time
	count := 0
	for key, ticket := range s.qrTickets {
		if !now.Before(ticket.expires) || ticket.sourceHash == sourceHash {
			delete(s.qrTickets, key)
			continue
		}
		if ticket.userID == u.ID {
			count++
			if oldestKey == "" || ticket.expires.Before(oldest) {
				oldestKey, oldest = key, ticket.expires
			}
		}
	}
	if count >= maxQRPerUser {
		delete(s.qrTickets, oldestKey)
	}
	if len(s.qrTickets) >= maxQRTickets {
		return nil, ErrQRBusy
	}
	code := randomHex(32)
	expires := now.Add(QRLoginTTL)
	s.qrTickets[tokenHash(code)] = qrLoginTicket{u.ID, sourceHash, u.hash, expires}
	return &QRLoginCode{code, expires, u.Username}, nil
}

// CancelQRLogin is code-specific, so closing an older browser dialog cannot
// cancel the newer code shown by a different dialog or tab.
func (s *Store) CancelQRLogin(sourceToken, code string) {
	s.qrMu.Lock()
	defer s.qrMu.Unlock()
	key := tokenHash(code)
	if ticket, ok := s.qrTickets[key]; ok && ticket.sourceHash == tokenHash(sourceToken) {
		delete(s.qrTickets, key)
	}
}

// RedeemQRLogin creates a fresh, independent phone session. The single SQL
// insert also checks the issuing browser session, active account and password
// version, so logout, expiry, password changes and disabling cannot be bypassed
// by a race between checking the ticket and creating the new session.
func (s *Store) RedeemQRLogin(ctx context.Context, code, userAgent string) (*User, string, error) {
	if s.locked(ctx, "qr:") {
		return nil, "", ErrLocked
	}
	if len(code) != 64 {
		s.recordFailure(ctx, "qr:")
		return nil, "", ErrQRLogin
	}
	if _, err := hex.DecodeString(code); err != nil {
		s.recordFailure(ctx, "qr:")
		return nil, "", ErrQRLogin
	}
	s.qrMu.Lock()
	defer s.qrMu.Unlock()
	key := tokenHash(code)
	ticket, ok := s.qrTickets[key]
	now := time.Now().UTC()
	if !ok || !now.Before(ticket.expires) {
		delete(s.qrTickets, key)
		s.recordFailure(ctx, "qr:")
		return nil, "", ErrQRLogin
	}
	token := randomHex(32)
	res, err := s.sql.ExecContext(ctx, `INSERT INTO login_session (token_hash, user_id, created_at, expires_at, user_agent)
		SELECT ?, u.id, ?, ?, ? FROM user u JOIN login_session parent ON parent.user_id = u.id
		WHERE parent.token_hash = ? AND parent.expires_at > ? AND u.id = ?
		AND u.disabled_at IS NULL AND u.password_hash = ?`,
		tokenHash(token), db.FormatTime(now), db.FormatTime(now.Add(SessionTTL)), userAgent,
		ticket.sourceHash, db.FormatTime(now), ticket.userID, ticket.passwordHash)
	if err != nil {
		return nil, "", err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return nil, "", err
	}
	if n != 1 {
		delete(s.qrTickets, key)
		s.recordFailure(ctx, "qr:")
		return nil, "", ErrQRLogin
	}
	delete(s.qrTickets, key)
	u, err := s.GetUser(ctx, ticket.userID)
	if err != nil {
		_ = s.Logout(ctx, token)
		return nil, "", err
	}
	s.clearFailures(ctx, "qr:")
	return u, token, nil
}
