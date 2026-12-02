package auth

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/base64"
	"errors"
	"strings"
	"unicode"
	"unicode/utf8"

	"jitterbug/internal/db"
)

// ErrNoMCPToken does not distinguish unknown keys from disabled accounts.
var ErrNoMCPToken = errors.New("invalid MCP token")

const mcpTokenPrefix = "reskon_mcp_"

// MCPToken is the safe-to-display record of a key. Its secret is never
// returned by list calls or stored in the database.
type MCPToken struct {
	ID         int64   `json:"id"`
	Name       string  `json:"name"`
	Prefix     string  `json:"prefix"`
	CreatedAt  string  `json:"created_at"`
	LastUsedAt *string `json:"last_used_at"`
}

// CreateMCPToken returns the secret once. The caller must already have
// authenticated the person through their ordinary browser sign-in.
func (s *Store) CreateMCPToken(ctx context.Context, userID int64, name string) (*MCPToken, string, error) {
	name = strings.TrimSpace(name)
	if name == "" || !utf8.ValidString(name) || utf8.RuneCountInString(name) > 100 || strings.ContainsFunc(name, unicode.IsControl) {
		return nil, "", &db.InvalidError{Msg: "give the token a name of 1-100 characters, without control characters"}
	}
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return nil, "", err
	}
	secret := mcpTokenPrefix + base64.RawURLEncoding.EncodeToString(b)
	token := &MCPToken{Name: name, Prefix: secret[:len(mcpTokenPrefix)+8], CreatedAt: db.Now()}
	// Check active ownership in the same statement as insertion. A disabled
	// account cannot create keys, including through an already-open session.
	res, err := s.sql.ExecContext(ctx, `INSERT INTO mcp_token (user_id, name, token_hash, prefix, created_at)
		SELECT id, ?, ?, ?, ? FROM user WHERE id = ? AND disabled_at IS NULL`,
		name, tokenHash(secret), token.Prefix, token.CreatedAt, userID)
	if err != nil {
		return nil, "", err
	}
	if n, err := res.RowsAffected(); err != nil {
		return nil, "", err
	} else if n == 0 {
		return nil, "", ErrNoMCPToken
	}
	token.ID, err = res.LastInsertId()
	if err != nil {
		return nil, "", err
	}
	return token, secret, nil
}

func (s *Store) ListMCPTokens(ctx context.Context, userID int64) ([]MCPToken, error) {
	rows, err := s.sql.QueryContext(ctx, `SELECT id, name, prefix, created_at, last_used_at
		FROM mcp_token WHERE user_id = ? ORDER BY id DESC`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []MCPToken{}
	for rows.Next() {
		var token MCPToken
		if err := rows.Scan(&token.ID, &token.Name, &token.Prefix, &token.CreatedAt, &token.LastUsedAt); err != nil {
			return nil, err
		}
		out = append(out, token)
	}
	return out, rows.Err()
}

// RevokeMCPToken only removes a key belonging to this person. An absent
// key and another person's key give the same result.
func (s *Store) RevokeMCPToken(ctx context.Context, userID, tokenID int64) error {
	res, err := s.sql.ExecContext(ctx, `DELETE FROM mcp_token WHERE id = ? AND user_id = ?`, tokenID, userID)
	if err != nil {
		return err
	}
	n, err := res.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return db.ErrNotFound
	}
	return nil
}

// MCPTokenUser checks a bearer key on every request, so revocation and
// disabling an account take effect without waiting for a session to end.
func (s *Store) MCPTokenUser(ctx context.Context, secret string) (*User, error) {
	u, _, err := s.MCPTokenOwner(ctx, secret)
	return u, err
}

// MCPTokenOwner is MCPTokenUser that also gives the token's name, which the
// change history shows as the source ("mcp:<name>").
func (s *Store) MCPTokenOwner(ctx context.Context, secret string) (*User, string, error) {
	if !strings.HasPrefix(secret, mcpTokenPrefix) || len(secret) != len(mcpTokenPrefix)+43 {
		return nil, "", ErrNoMCPToken
	}
	raw, err := base64.RawURLEncoding.Strict().DecodeString(strings.TrimPrefix(secret, mcpTokenPrefix))
	if err != nil || len(raw) != 32 {
		return nil, "", ErrNoMCPToken
	}
	hash := tokenHash(secret)
	var userID int64
	var name string
	err = s.sql.QueryRowContext(ctx, `SELECT t.user_id, t.name FROM mcp_token t JOIN user u ON u.id = t.user_id
		WHERE t.token_hash = ? AND u.disabled_at IS NULL`, hash).Scan(&userID, &name)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, "", ErrNoMCPToken
	}
	if err != nil {
		return nil, "", err
	}
	u, err := s.GetUser(ctx, userID)
	if err != nil {
		return nil, "", err
	}
	if u.DisabledAt != nil {
		return nil, "", ErrNoMCPToken
	}
	// This timestamp is informational; a write failure must not turn a
	// valid key into an authentication failure.
	_, _ = s.sql.ExecContext(ctx, `UPDATE mcp_token SET last_used_at = ? WHERE token_hash = ?`, db.Now(), hash)
	return u, name, nil
}
