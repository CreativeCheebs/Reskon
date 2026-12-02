-- Migration 027: change history (owner request, 2026-12-02). Additive only.
--
-- One row per request that asked to change something, so "who changed
-- this?" has an answer. Written by the HTTP layer after each POST, PUT,
-- PATCH or DELETE, including refused ones. Never holds a request's body,
-- a password or a token. Stays on its own device: it is not synced.
--
-- at:      when, UTC.
-- source:  who asked: "web" (signed in with a browser), "mcp:<token name>",
--          "phone sync <device id>".
-- method, path: the request, without its query string.
-- status:  the HTTP answer (200 done, 400 refused, 404 not found, ...).
-- summary: a few words on what it was ("sessions 1079", or what a sync carried).
--
-- Trimmed as it grows: the newest 20,000 rows, none older than 180 days.
CREATE TABLE change_history (
  id      INTEGER PRIMARY KEY,
  at      TEXT NOT NULL,
  source  TEXT NOT NULL,
  method  TEXT NOT NULL,
  path    TEXT NOT NULL,
  status  INTEGER NOT NULL,
  summary TEXT NOT NULL DEFAULT ''
);
CREATE INDEX change_history_source ON change_history (source, id);
