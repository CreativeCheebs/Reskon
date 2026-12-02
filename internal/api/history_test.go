package api

import (
	"context"
	"fmt"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"jitterbug/internal/db"
)

func historyOf(t *testing.T, c *client, query string) db.ChangePage {
	t.Helper()
	var page db.ChangePage
	if code := c.do("GET", "/api/change-history"+query, nil, &page); code != 200 {
		t.Fatalf("change history = %d", code)
	}
	return page
}

// findChange is the newest entry for method and path.
func findChange(page db.ChangePage, method, path string) *db.ChangeEntry {
	for i := range page.Items {
		if e := page.Items[i]; e.Method == method && e.Path == path {
			return &page.Items[i]
		}
	}
	return nil
}

// Who changed what: MCP calls carry their token's name, the web is "web",
// a phone sync names its device, and refusals are recorded with their status.
func TestChangeHistoryRecordsTheSource(t *testing.T) {
	alice, bob := twoUsers(t)
	_, token := mcpTokenFor(t, alice) // named "Test assistant"

	// An MCP create_session.
	var area, session created
	mcpCall(t, alice, token, "create_area", m{"fields": m{"name": "Home", "key_prefix": "HM"}}, &area)
	mcpCall(t, alice, token, "create_session", m{"fields": m{"area_id": area.ID, "hours": 1, "logged_for": "2026-11-25", "energy_type_id": 1}}, &session)

	// A refused MCP create: a date far after today.
	_, refused := mcpRPC(t, alice, token, "tools/call", m{"name": "create_session", "arguments": m{"fields": m{"hours": 1, "logged_for": "2999-01-01", "energy_type_id": 1}}})
	if !refused.Result.IsError || refused.Result.Structured.Status != 400 || !strings.Contains(string(refused.Result.Structured.Result), "after today") {
		t.Fatalf("future session not refused: %+v", refused)
	}

	// A web delete of a planner line.
	var item created
	if code := alice.do("POST", "/api/day/2026-11-25/items", m{"title": "Walk", "planned_min": 20}, &item); code != 200 {
		t.Fatalf("add line = %d", code)
	}
	if code := alice.do("DELETE", fmt.Sprintf("/api/day-items/%d", item.ID), nil, nil); code != 200 {
		t.Fatalf("delete line = %d", code)
	}

	// A phone sync push: one session row, one of them a delete.
	push := m{"device": "pixel-7a", "token": 0, "changes": []m{
		{"t": "session", "u": "phone-session-1", "s": m{"_deleted": m{"c": 1, "d": "pixel-7a"}}},
	}}
	if code := alice.do("POST", "/api/sync", push, nil); code != 200 {
		t.Fatalf("sync = %d", code)
	}
	// A sync that sends nothing only fetches: not recorded.
	if code := alice.do("POST", "/api/sync", m{"device": "pixel-7a", "token": 0, "changes": []m{}}, nil); code != 200 {
		t.Fatalf("empty sync = %d", code)
	}

	page := historyOf(t, alice, "")
	var mcpOK, mcpRefused *db.ChangeEntry
	for i := range page.Items {
		e := &page.Items[i]
		if e.Method == "POST" && e.Path == "/api/sessions" && e.Status == 200 {
			mcpOK = e
		}
		if e.Method == "POST" && e.Path == "/api/sessions" && e.Status == 400 {
			mcpRefused = e
		}
	}
	if mcpOK == nil || mcpOK.Source != "mcp:Test assistant" || !strings.HasPrefix(mcpOK.Summary, "create_session") {
		t.Errorf("MCP create: %+v", mcpOK)
	}
	if mcpRefused == nil || mcpRefused.Source != "mcp:Test assistant" {
		t.Errorf("refused MCP create: %+v", mcpRefused)
	}
	if e := findChange(page, "DELETE", fmt.Sprintf("/api/day-items/%d", item.ID)); e == nil || e.Source != "web" || e.Status != 200 || e.Summary != fmt.Sprintf("day-items %d", item.ID) {
		t.Errorf("web delete: %+v", e)
	}
	syncs := 0
	for _, e := range page.Items {
		if e.Path == "/api/sync" {
			syncs++
			if e.Source != "phone sync pixel-7a" || e.Summary != "received 1 row (session 1), 1 delete" {
				t.Errorf("sync: %+v", e)
			}
		}
	}
	if syncs != 1 {
		t.Errorf("%d sync entries, want 1 (the empty one only fetched)", syncs)
	}
	// Nothing for reads or sign-in; newest first.
	for i, e := range page.Items {
		if e.Method == "GET" || strings.HasPrefix(e.Path, "/api/auth/") {
			t.Errorf("recorded %s %s", e.Method, e.Path)
		}
		if i > 0 && e.ID > page.Items[i-1].ID {
			t.Errorf("not newest first")
		}
	}

	// The filter and the list of sources.
	mcpOnly := historyOf(t, alice, "?source="+strings.ReplaceAll("mcp:Test assistant", " ", "%20"))
	if mcpOnly.Total != 3 || len(mcpOnly.Items) != 3 {
		t.Errorf("MCP only: %d (%d shown), want 3", mcpOnly.Total, len(mcpOnly.Items))
	}
	if want := []string{"mcp:Test assistant", "phone sync pixel-7a", "web"}; fmt.Sprint(page.Sources) != fmt.Sprint(want) {
		t.Errorf("sources %v, want %v", page.Sources, want)
	}
	if paged := historyOf(t, alice, "?limit=2&offset=1"); len(paged.Items) != 2 || paged.Items[0].ID != page.Items[1].ID {
		t.Errorf("paging: %+v", paged.Items)
	}

	// Each person sees only their own history.
	if other := historyOf(t, bob, ""); other.Total != 0 {
		t.Errorf("bob sees %d entries", other.Total)
	}
}

// A change is recorded even when the client has gone by the time it is saved.
func TestChangeHistoryRecordsAfterTheClientCancels(t *testing.T) {
	d, err := db.Open(filepath.Join(t.TempDir(), "alice.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { d.Close() })
	ctx, cancel := context.WithCancel(withChangeSource(db.WithDB(context.Background(), d), "web"))
	cancel() // the client went away after the change was saved
	r := httptest.NewRequest("DELETE", "/api/day-items/5", nil).WithContext(ctx)
	(&Server{}).recordChange(r, 200)
	page, err := d.ChangeHistory(context.Background(), "", 0, 10)
	if err != nil || page.Total != 1 || page.Items[0].Path != "/api/day-items/5" {
		t.Errorf("history after a cancel: %+v %v", page, err)
	}
}

func TestClipKeepsWholeCharacters(t *testing.T) {
	if got := clip("ab€", 4); got != "ab" { // € is 3 bytes
		t.Errorf("clip = %q", got)
	}
	if got := clip("abc", 5); got != "abc" {
		t.Errorf("clip = %q", got)
	}
}
