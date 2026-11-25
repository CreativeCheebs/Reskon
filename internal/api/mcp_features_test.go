package api

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/modelcontextprotocol/go-sdk/mcp"
)

// Round trips protect the catalogue against drifting away from the app's
// actual field names. They exercise the published tools, not the helpers.
func TestMCPLookupAndDashboardRoundTrips(t *testing.T) {
	alice, _ := twoUsers(t)
	_, token := mcpTokenFor(t, alice)
	for _, tc := range []struct {
		singular, plural string
		create, patch    m
	}{
		{"area", "areas", m{"name": "New area", "key_prefix": "MCP"}, m{"color": "#123456"}},
		{"tag", "tags", m{"name": "New tag"}, m{"name": "Renamed tag"}},
		{"status", "statuses", m{"name": "New status", "category_id": 1}, m{"on_board": false}},
		{"status_category", "status_categories", m{"name": "New category", "behaviour": "todo"}, m{"name": "Renamed category"}},
		{"priority", "priorities", m{"name": "New priority"}, m{"weight": 2}},
		{"energy_type", "energy_types", m{"name": "New energy"}, m{"points_per_hour": 3}},
		{"subtype", "subtypes", m{"name": "New subtype", "energy_type_id": 1}, m{"name": "Renamed subtype"}},
		{"custom_field", "custom_fields", m{"entity": "task", "key": "mcp_field", "label": "New field", "type": "text"}, m{"label": "Renamed field"}},
		{"view", "views", m{"name": "New view", "layout": "board", "filter": m{}}, m{"card_config": m{}, "board_state": m{}}},
		{"state", "states", m{"name": "New state", "kind": "buff", "started_on": "2026-11-25"}, m{"severity": 2}},
		{"dashboard", "dashboards", m{"name": "New dashboard"}, m{"name": "Renamed dashboard"}},
	} {
		t.Run(tc.singular, func(t *testing.T) {
			var row created
			mcpCall(t, alice, token, "create_"+tc.singular, m{"fields": tc.create}, &row)
			if row.ID == 0 {
				t.Fatal("record missing id")
			}
			mcpCall(t, alice, token, "update_"+tc.singular, m{"id": row.ID, "fields": tc.patch}, nil)
			var rows []struct{ ID int64 }
			mcpCall(t, alice, token, "list_"+tc.plural, m{}, &rows)
			found := false
			for _, got := range rows {
				if got.ID == row.ID {
					found = true
				}
			}
			if !found {
				t.Fatal("created record missing from list")
			}
			mcpCall(t, alice, token, "delete_"+tc.singular, m{"id": row.ID}, nil)
		})
	}
	var dashboard, widget created
	mcpCall(t, alice, token, "create_dashboard", m{"fields": m{"name": "MCP dashboard"}}, &dashboard)
	mcpCall(t, alice, token, "create_widget", m{"fields": m{"dashboard_id": dashboard.ID, "source": "states", "query": m{}}}, &widget)
	mcpCall(t, alice, token, "update_widget", m{"id": widget.ID, "fields": m{"title": "My states"}}, nil)
	mcpCall(t, alice, token, "save_dashboard_layout", m{"id": dashboard.ID, "fields": m{"items": []m{{"id": widget.ID, "x": 0, "y": 0, "w": 4, "h": 3}}}}, nil)
	mcpCall(t, alice, token, "delete_widget", m{"id": widget.ID}, nil)
	mcpCall(t, alice, token, "delete_dashboard", m{"id": dashboard.ID}, nil)
}

func TestMCPPlannerTimersCaptureMetricsAndImages(t *testing.T) {
	alice, _ := twoUsers(t)
	_, token := mcpTokenFor(t, alice)
	var area, task, item, event, timer, inbox created
	mcpCall(t, alice, token, "create_area", m{"fields": m{"name": "Timer area", "key_prefix": "TM"}}, &area)
	mcpCall(t, alice, token, "create_task", m{"fields": m{"title": "Timer task", "area_id": area.ID, "status_id": 1, "today": "2026-11-25"}}, &task)
	mcpCall(t, alice, token, "update_day", m{"date": "2026-11-25", "fields": m{"available_min": 480, "note": "Plan"}}, nil)
	mcpCall(t, alice, token, "add_day_item", m{"date": "2026-11-25", "fields": m{"task_id": task.ID, "planned_min": 60}}, &item)
	mcpCall(t, alice, token, "add_day_item", m{"date": "2026-11-25", "fields": m{"title": "Lunch", "planned_min": 30}}, &event)
	mcpCall(t, alice, token, "update_day_item", m{"id": event.ID, "fields": m{"done": true}}, nil)
	mcpCall(t, alice, token, "order_day_items", m{"date": "2026-11-25", "fields": m{"ids": []int64{event.ID, item.ID}}}, nil)
	mcpCall(t, alice, token, "get_day", m{"date": "2026-11-25"}, nil)
	mcpCall(t, alice, token, "list_day_summaries", m{"from": "2026-11-25", "to": "2026-11-26"}, nil)
	mcpCall(t, alice, token, "list_bring_forward_candidates", m{"date": "2026-11-26"}, nil)
	mcpCall(t, alice, token, "bring_forward_tasks", m{"date": "2026-11-26", "fields": m{"task_ids": []int64{task.ID}}}, nil)
	mcpCall(t, alice, token, "start_timer", m{"fields": m{"day": "2026-11-25", "task_id": task.ID}}, &timer)
	for _, action := range []string{"pause", "resume", "stop"} {
		mcpCall(t, alice, token, action+"_timer", m{"id": timer.ID}, nil)
	}
	mcpCall(t, alice, token, "list_timers", m{}, nil)
	mcpCall(t, alice, token, "create_session", m{"fields": m{"task_id": task.ID, "hours": 1, "logged_for": "2026-11-25", "energy_type_id": 1, "timer_id": timer.ID, "energies": []m{{"energy_type_id": 1, "share": 1}}}}, nil)
	mcpCall(t, alice, token, "add_inbox_note", m{"fields": m{"text": "Remember milk"}}, &inbox)
	mcpCall(t, alice, token, "list_inbox", m{}, nil)
	mcpCall(t, alice, token, "triage_inbox_note", m{"id": inbox.ID}, nil)
	mcpCall(t, alice, token, "parse_capture", m{"fields": m{"text": "A new task #mcp"}}, nil)
	mcpCall(t, alice, token, "suggest_capture", m{"q": "Timer"}, nil)
	mcpCall(t, alice, token, "get_journal", m{"from": "2026-11-25", "to": "2026-11-25"}, nil)
	mcpCall(t, alice, token, "list_metrics", m{}, nil)
	mcpCall(t, alice, token, "query_metric", m{"metric": "session_hours", "group": "day", "from": "2026-11-25", "to": "2026-11-25", "filters": m{"area": []any{area.ID}}}, nil)
	mcpCall(t, alice, token, "list_state_shapes", m{}, nil)
	png := "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII="
	var img created
	mcpCall(t, alice, token, "upload_image", m{"data": png}, &img)
	reply := mcpCall(t, alice, token, "get_image", m{"id": img.ID}, nil)
	if len(reply.Result.Content) != 1 || reply.Result.Content[0].Type != "image" || reply.Result.Content[0].Data != png {
		t.Fatalf("image content %+v", reply.Result.Content)
	}
	mcpCall(t, alice, token, "delete_day_item", m{"id": event.ID}, nil)
}

func TestMCPModernProtocolAndLargeNumbers(t *testing.T) {
	alice, _ := twoUsers(t)
	_, token := mcpTokenFor(t, alice)
	var area, task created
	mcpCall(t, alice, token, "create_area", m{"fields": m{"name": "Exact numbers", "key_prefix": "EX"}}, &area)
	mcpCall(t, alice, token, "create_task", m{"fields": m{"title": "Large integer", "area_id": area.ID, "custom": m{"counter": json.Number("9007199254740993")}}}, &task)
	var got struct{ Custom map[string]json.RawMessage }
	mcpCall(t, alice, token, "get_task", m{"id": task.ID}, &got)
	if string(got.Custom["counter"]) != "9007199254740993" {
		t.Fatalf("custom integer rounded: %s", got.Custom["counter"])
	}
	// IDs at a million must reach integer parsing as decimal, returning a
	// missing record rather than an invalid integer or an unfiltered list.
	_, reply := mcpRPC(t, alice, token, "tools/call", m{"name": "get_task", "arguments": m{"id": json.Number("1e6")}})
	if reply.Result.Structured.Status != 404 {
		t.Fatalf("large id status %+v", reply.Result.Structured)
	}
	for _, method := range []string{"server/discover", "tools/list", "tools/call"} {
		params := m{"_meta": m{mcp.MetaKeyProtocolVersion: "2026-07-28", mcp.MetaKeyClientInfo: m{"name": "modern-test", "version": "1"}, mcp.MetaKeyClientCapabilities: m{}}}
		if method == "tools/call" {
			params["name"] = "list_tags"
			params["arguments"] = m{}
		}
		body, _ := json.Marshal(m{"jsonrpc": "2.0", "id": 1, "method": method, "params": params})
		req, _ := http.NewRequest("POST", alice.url+"/mcp", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Accept", "application/json, text/event-stream")
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("MCP-Protocol-Version", "2026-07-28")
		req.Header.Set("Mcp-Method", method)
		if method == "tools/call" {
			req.Header.Set("Mcp-Name", "list_tags")
		}
		res, err := alice.h.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		data, _ := io.ReadAll(res.Body)
		res.Body.Close()
		var response struct{ Error any }
		if err := json.Unmarshal(data, &response); err != nil || res.StatusCode != 200 || response.Error != nil {
			t.Fatalf("modern %s: %d %s", method, res.StatusCode, data)
		}
	}
}

func TestMCPLoopbackProtectionSupportsTrustedProxy(t *testing.T) {
	for _, trusted := range []bool{false, true} {
		t.Run(fmt.Sprint(trusted), func(t *testing.T) {
			s := New(nil, nil, nil)
			s.TrustProxy = trusted
			r := httptest.NewRequest("GET", "https://reskon.example/mcp", nil)
			r = r.WithContext(context.WithValue(r.Context(), http.LocalAddrContextKey, &net.TCPAddr{IP: net.ParseIP("127.0.0.1"), Port: 8080}))
			w := httptest.NewRecorder()
			s.ServeHTTP(w, r)
			want := 403
			if trusted {
				want = 401
			}
			if w.Code != want {
				t.Fatalf("got %d want %d: %s", w.Code, want, w.Body.String())
			}
		})
	}
}

func TestMCPFullSizeImageAndImageIsolation(t *testing.T) {
	alice, bob := twoUsers(t)
	_, token := mcpTokenFor(t, alice)
	_, bobToken := mcpTokenFor(t, bob)
	// The app accepts sniffed PNG bytes up to 8 MiB. Base64 and the RPC
	// envelope must fit the MCP transport without shrinking that limit.
	data := make([]byte, 8<<20)
	copy(data, []byte{137, 80, 78, 71, 13, 10, 26, 10})
	var image created
	mcpCall(t, alice, token, "upload_image", m{"data": base64.StdEncoding.EncodeToString(data)}, &image)
	got := mcpCall(t, alice, token, "get_image", m{"id": image.ID}, nil)
	if len(got.Result.Content) != 1 {
		t.Fatal("image content absent")
	}
	decoded, err := base64.StdEncoding.DecodeString(got.Result.Content[0].Data)
	if err != nil || !bytes.Equal(decoded, data) {
		t.Fatal("full size image changed")
	}
	_, foreign := mcpRPC(t, bob, bobToken, "tools/call", m{"name": "get_image", "arguments": m{"id": image.ID}})
	if !foreign.Result.IsError || foreign.Result.Structured.Status != 404 {
		t.Fatal("image exposed to another person")
	}
	tooLarge := make([]byte, 9<<20)
	copy(tooLarge, data[:8])
	code, _ := mcpRPC(t, alice, token, "tools/call", m{"name": "upload_image", "arguments": m{"data": base64.StdEncoding.EncodeToString(tooLarge)}})
	if code != http.StatusRequestEntityTooLarge {
		t.Fatalf("oversized request status %d", code)
	}
}
