package api

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"jitterbug/internal/db"
)

// Change history (SPEC.md 12): every request that asks to change something
// is recorded in the person's own database with who asked (the source),
// what it was and how it was answered, including refusals. Bodies,
// passwords and tokens are never recorded, nor reads or sign-in routes.

// changeNote travels on a request's context: the source, set where the
// request is signed in, and an optional summary a handler or MCP adds.
type changeNote struct {
	source  string
	summary string
}

type changeKey struct{}

func withChangeSource(ctx context.Context, source string) context.Context {
	return context.WithValue(ctx, changeKey{}, &changeNote{source: source})
}

func changeNoteOf(ctx context.Context) *changeNote {
	n, _ := ctx.Value(changeKey{}).(*changeNote)
	return n
}

// setChange replaces the request's source and summary (a phone sync names its device).
func setChange(r *http.Request, source, summary string) {
	if n := changeNoteOf(r.Context()); n != nil {
		n.source, n.summary = source, summary
	}
}

// Paths never recorded: sign-in, the phone's own core handing sync data
// between the app and itself, and the writes that only read (live.go).
func unrecorded(path string) bool {
	return strings.HasPrefix(path, "/api/auth/") || path == "/api/sync/incoming" || path == "/api/live" || noChange[path]
}

// recordChange writes the history row for a finished request. A failure
// is logged and never changes the answer already given.
func (s *Server) recordChange(r *http.Request, code int) {
	switch r.Method {
	case http.MethodGet, http.MethodHead, http.MethodOptions:
		return
	}
	n, d := changeNoteOf(r.Context()), dbOf(r.Context())
	if s.NoHistory || n == nil || d == nil || unrecorded(r.URL.Path) {
		return
	}
	// A sync that only fetched changed nothing.
	if f, ok := r.Context().Value(unchangedKey{}).(*bool); ok && *f {
		return
	}
	if code == 0 {
		code = http.StatusOK
	}
	summary := pathSummary(r.URL.Path)
	if n.summary != "" {
		summary = n.summary
	}
	e := db.ChangeEntry{Source: clip(n.source, 120), Method: r.Method, Path: clip(r.URL.Path, 300), Status: code, Summary: clip(summary, 300)}
	// Recorded even when the client has gone (a closed tab, a weak phone
	// link, an MCP cancel): the change itself may already be saved.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(r.Context()), 5*time.Second)
	defer cancel()
	if err := d.RecordChange(ctx, e); err != nil {
		log.Printf("change history: %v", err)
	}
}

// pathSummary is a path's kind and id in words: /api/sessions/1079 is
// "sessions 1079", /api/tasks/5/move is "tasks 5 move".
func pathSummary(path string) string {
	return strings.Join(strings.FieldsFunc(strings.TrimPrefix(path, "/api/"), func(r rune) bool { return r == '/' }), " ")
}

// clip shortens s to at most n bytes, never cutting a character in two.
func clip(s string, n int) string {
	if len(s) <= n {
		return s
	}
	for n > 0 && !utf8.RuneStart(s[n]) {
		n--
	}
	return s[:n]
}

// syncSummary says what a phone sent: rows per table and how many were deletes.
func syncSummary(rows []db.SyncRow) string {
	per := map[string]int{}
	deletes := 0
	for _, r := range rows {
		per[r.Table]++
		if _, ok := r.Stamps["_deleted"]; ok {
			deletes++
		}
	}
	tables := make([]string, 0, len(per))
	for t := range per {
		tables = append(tables, t)
	}
	sort.Strings(tables)
	parts := make([]string, len(tables))
	for i, t := range tables {
		parts[i] = fmt.Sprintf("%s %d", t, per[t])
	}
	return fmt.Sprintf("received %s (%s), %s", plural(len(rows), "row"), strings.Join(parts, ", "), plural(deletes, "delete"))
}

func plural(n int, word string) string {
	if n == 1 {
		return "1 " + word
	}
	return fmt.Sprintf("%d %ss", n, word)
}

func (s *Server) historyRoutes() {
	s.mux.HandleFunc("GET /api/change-history", func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		offset, _ := strconv.Atoi(q.Get("offset"))
		limit, _ := strconv.Atoi(q.Get("limit"))
		page, err := dbOf(r.Context()).ChangeHistory(r.Context(), q.Get("source"), offset, limit)
		respond(w, page, err)
	})
}
