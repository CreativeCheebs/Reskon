package auth

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"path/filepath"
	"strings"
	"testing"

	"jitterbug/internal/db"
)

func mcpTokenStore(t *testing.T) (*Store, *User, *User) {
	t.Helper()
	s, err := Open(t.TempDir(), "")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.Close() })
	ctx := context.Background()
	alice, err := s.Setup(ctx, "alice", "alice password")
	if err != nil {
		t.Fatal(err)
	}
	bob, err := s.CreateUser(ctx, "bob", "bob password", false)
	if err != nil {
		t.Fatal(err)
	}
	return s, alice, bob
}

func TestMCPTokenLifecycleAndIsolation(t *testing.T) {
	s, alice, bob := mcpTokenStore(t)
	ctx := context.Background()
	listed, err := s.ListMCPTokens(ctx, alice.ID)
	if err != nil || listed == nil || len(listed) != 0 {
		t.Fatalf("empty list = %#v, %v", listed, err)
	}
	token, secret, err := s.CreateMCPToken(ctx, alice.ID, "  Desktop app  ")
	if err != nil {
		t.Fatal(err)
	}
	if token.Name != "Desktop app" || token.LastUsedAt != nil || token.CreatedAt == "" || token.ID <= 0 {
		t.Fatalf("metadata = %+v", token)
	}
	if len(secret) != len(mcpTokenPrefix)+43 || !strings.HasPrefix(secret, token.Prefix) || token.Prefix == secret {
		t.Fatalf("unexpected secret or display prefix shape")
	}
	var hash string
	if err := s.sql.QueryRowContext(ctx, `SELECT token_hash FROM mcp_token WHERE id = ?`, token.ID).Scan(&hash); err != nil {
		t.Fatal(err)
	}
	if hash != tokenHash(secret) || hash == secret {
		t.Fatal("secret is not stored as its hash")
	}
	if err := s.RevokeMCPToken(ctx, bob.ID, token.ID); !errors.Is(err, db.ErrNotFound) {
		t.Fatalf("other person revoked key: %v", err)
	}
	if own, err := s.ListMCPTokens(ctx, bob.ID); err != nil || len(own) != 0 {
		t.Fatalf("other person sees tokens: %#v, %v", own, err)
	}
	u, err := s.MCPTokenUser(ctx, secret)
	if err != nil || u.ID != alice.ID {
		t.Fatalf("authenticate = %+v, %v", u, err)
	}
	listed, err = s.ListMCPTokens(ctx, alice.ID)
	if err != nil || len(listed) != 1 || listed[0].LastUsedAt == nil {
		t.Fatalf("used key not listed: %#v, %v", listed, err)
	}
	encoded, err := json.Marshal(listed)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(encoded), secret) || strings.Contains(string(encoded), hash) {
		t.Fatal("listing exposes secret or hash")
	}
	if err := s.RevokeMCPToken(ctx, alice.ID, token.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := s.MCPTokenUser(ctx, secret); !errors.Is(err, ErrNoMCPToken) {
		t.Fatalf("revoked key accepted: %v", err)
	}
	if err := s.RevokeMCPToken(ctx, alice.ID, token.ID); !errors.Is(err, db.ErrNotFound) {
		t.Fatalf("absent key result = %v", err)
	}
}

func TestMCPTokensAreUniqueAndIndependent(t *testing.T) {
	s, alice, bob := mcpTokenStore(t)
	ctx := context.Background()
	first, secret, err := s.CreateMCPToken(ctx, alice.ID, "app")
	if err != nil {
		t.Fatal(err)
	}
	second, otherSecret, err := s.CreateMCPToken(ctx, alice.ID, "app")
	if err != nil {
		t.Fatal(err)
	}
	if secret == otherSecret || first.ID == second.ID {
		t.Fatal("separate tokens must be unique")
	}
	_, bobSecret, err := s.CreateMCPToken(ctx, bob.ID, "app")
	if err != nil {
		t.Fatal(err)
	}
	if err := s.RevokeMCPToken(ctx, alice.ID, first.ID); err != nil {
		t.Fatal(err)
	}
	if u, err := s.MCPTokenUser(ctx, otherSecret); err != nil || u.ID != alice.ID {
		t.Fatalf("revoking one token broke another: %v", err)
	}
	if u, err := s.MCPTokenUser(ctx, bobSecret); err != nil || u.ID != bob.ID {
		t.Fatalf("wrong token owner: %v", err)
	}
	if err := s.SetDisabled(ctx, bob.ID, true); err != nil {
		t.Fatal(err)
	}
	if _, err := s.MCPTokenUser(ctx, bobSecret); !errors.Is(err, ErrNoMCPToken) {
		t.Fatalf("disabled account key accepted: %v", err)
	}
	if _, _, err := s.CreateMCPToken(ctx, bob.ID, "disabled"); !errors.Is(err, ErrNoMCPToken) {
		t.Fatalf("disabled account created key: %v", err)
	}
}

func TestMCPTokenRejectsInvalidInput(t *testing.T) {
	s, alice, _ := mcpTokenStore(t)
	ctx := context.Background()
	for _, name := range []string{"", "  ", strings.Repeat("a", 101), "app\nname", "bad\x00name", string([]byte{0xff})} {
		if _, _, err := s.CreateMCPToken(ctx, alice.ID, name); err == nil {
			t.Errorf("accepted invalid name %q", name)
		}
	}
	if _, _, err := s.CreateMCPToken(ctx, alice.ID, strings.Repeat("猫", 100)); err != nil {
		t.Fatalf("valid unicode name refused: %v", err)
	}
	if _, _, err := s.CreateMCPToken(ctx, 999999, "missing person"); !errors.Is(err, ErrNoMCPToken) {
		t.Fatalf("missing person result = %v", err)
	}
	for _, secret := range []string{"", "garbage", randomHex(32), mcpTokenPrefix + strings.Repeat("!", 43), mcpTokenPrefix + strings.Repeat("a", 43)} {
		if _, err := s.MCPTokenUser(ctx, secret); !errors.Is(err, ErrNoMCPToken) {
			t.Fatalf("invalid key result = %v", err)
		}
	}
}

func TestMCPTokenMigrationPreservesExistingAccounts(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "auth.db")
	old, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"001_init.sql", "002_app_hook.sql"} {
		body, err := migrationFS.ReadFile("migrations/" + name)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := old.Exec(string(body)); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := old.Exec(`INSERT INTO user (id, username, password_hash, db_file, created_at)
		VALUES (7, 'existing', 'old-hash', 'users/existing.db', '2026-11-01T00:00:00Z'); PRAGMA user_version = 2`); err != nil {
		t.Fatal(err)
	}
	old.Close()
	s, err := Open(dir, "")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	u, err := s.GetUser(context.Background(), 7)
	if err != nil || u.Username != "existing" || u.hash != "old-hash" {
		t.Fatalf("old account changed: %+v, %v", u, err)
	}
	if _, _, err := s.CreateMCPToken(context.Background(), u.ID, "migrated"); err != nil {
		t.Fatalf("new token table unavailable: %v", err)
	}
}
