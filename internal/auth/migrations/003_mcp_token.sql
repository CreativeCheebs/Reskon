-- Each person can issue separate keys for their MCP applications. The
-- secret is shown once; only its SHA-256 hash is kept here.
CREATE TABLE mcp_token (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES user(id),
  name         TEXT NOT NULL,
  token_hash   TEXT NOT NULL UNIQUE,
  prefix       TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  last_used_at TEXT
);
CREATE INDEX mcp_token_user ON mcp_token(user_id);
