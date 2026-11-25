package api

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"testing"

	"jitterbug/internal/auth"
)

type mcpReply struct {
	Result struct {
		IsError    bool `json:"isError"`
		Structured struct {
			Status int             `json:"status"`
			Result json.RawMessage `json:"result"`
		} `json:"structuredContent"`
		Tools []struct {
			Name        string         `json:"name"`
			InputSchema map[string]any `json:"inputSchema"`
		} `json:"tools"`
		ProtocolVersion string                                        `json:"protocolVersion"`
		Content         []struct{ Type, Text, Data, MIMEType string } `json:"content"`
	} `json:"result"`
	Error *struct {
		Code    int
		Message string
	} `json:"error"`
}

func mcpTokenFor(t *testing.T, c *client) (auth.MCPToken, string) {
	t.Helper()
	var token struct {
		auth.MCPToken
		Token string `json:"token"`
	}
	if code := c.do("POST", "/api/mcp/tokens", m{"name": "Test assistant"}, &token); code != 200 || token.Token == "" {
		t.Fatalf("create MCP token: %d %+v", code, token.MCPToken)
	}
	return token.MCPToken, token.Token
}

func mcpRPC(t *testing.T, c *client, token, method string, params any) (int, mcpReply) {
	t.Helper()
	body, _ := json.Marshal(m{"jsonrpc": "2.0", "id": 1, "method": method, "params": params})
	req, _ := http.NewRequest("POST", c.url+"/mcp", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json, text/event-stream")
	req.Header.Set("MCP-Protocol-Version", "2025-11-25")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res, err := c.h.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	data, _ := io.ReadAll(res.Body)
	var reply mcpReply
	if res.StatusCode != http.StatusOK {
		return res.StatusCode, reply
	}
	if err := json.Unmarshal(data, &reply); err != nil {
		t.Fatalf("MCP %s status %d: %s", method, res.StatusCode, data)
	}
	return res.StatusCode, reply
}

func mcpCall(t *testing.T, c *client, token, name string, args any, out any) mcpReply {
	t.Helper()
	code, reply := mcpRPC(t, c, token, "tools/call", m{"name": name, "arguments": args})
	if code != 200 || reply.Error != nil || reply.Result.IsError {
		t.Fatalf("MCP %s failed: status %d %+v content %+v", name, code, reply.Error, reply.Result.Content)
	}
	if out != nil {
		if err := json.Unmarshal(reply.Result.Structured.Result, out); err != nil {
			t.Fatalf("MCP %s decode: %v: %s", name, err, reply.Result.Structured.Result)
		}
	}
	return reply
}

func TestMCPAuthenticationAndTokenLifecycle(t *testing.T) {
	alice, bob := twoUsers(t)
	meta, token := mcpTokenFor(t, alice)
	_, bobToken := mcpTokenFor(t, bob)
	for _, key := range []string{"", "wrong"} {
		if code, _ := mcpRPC(t, alice, key, "tools/list", m{}); code != 401 {
			t.Fatalf("MCP auth status %d", code)
		}
	}
	code, init := mcpRPC(t, alice, token, "initialize", m{"protocolVersion": "2025-11-25", "capabilities": m{}, "clientInfo": m{"name": "test", "version": "1"}})
	if code != 200 || init.Error != nil || init.Result.ProtocolVersion != "2025-11-25" {
		t.Fatalf("initialize: %d %+v", code, init)
	}
	var tokens []auth.MCPToken
	if code := alice.do("GET", "/api/mcp/tokens", nil, &tokens); code != 200 || len(tokens) != 1 || tokens[0].LastUsedAt == nil {
		t.Fatalf("list tokens: %d %+v", code, tokens)
	}
	encoded, _ := json.Marshal(tokens)
	if strings.Contains(string(encoded), token) {
		t.Fatal("secret returned by list")
	}
	if code := bob.do("DELETE", fmt.Sprintf("/api/mcp/tokens/%d", meta.ID), nil, nil); code != 404 {
		t.Fatalf("foreign revoke %d", code)
	}
	if code, _ := mcpRPC(t, bob, bobToken, "tools/list", m{}); code != 200 {
		t.Fatalf("bob token %d", code)
	}
	// A bearer token never grants access to the ordinary API or credentials.
	for _, path := range []string{"/api/bootstrap", "/api/users", "/api/mcp/tokens"} {
		req, _ := http.NewRequest("GET", alice.url+path, nil)
		req.Header.Set("Authorization", "Bearer "+token)
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if res.StatusCode != 401 {
			t.Fatalf("bearer grants browser API access %s: %d", path, res.StatusCode)
		}
	}
	if code := alice.do("DELETE", fmt.Sprintf("/api/mcp/tokens/%d", meta.ID), nil, nil); code != 200 {
		t.Fatalf("revoke %d", code)
	}
	if code, _ := mcpRPC(t, alice, token, "tools/list", m{}); code != 401 {
		t.Fatalf("revoked status %d", code)
	}
}

func TestMCPCatalogAndInputProtection(t *testing.T) {
	alice, _ := twoUsers(t)
	_, token := mcpTokenFor(t, alice)
	code, listed := mcpRPC(t, alice, token, "tools/list", m{})
	if code != 200 || listed.Error != nil || len(listed.Result.Tools) < 90 {
		t.Fatalf("tools/list: %d count=%d error=%+v", code, len(listed.Result.Tools), listed.Error)
	}
	names := map[string]bool{}
	for _, tool := range listed.Result.Tools {
		if names[tool.Name] {
			t.Fatalf("duplicate tool %s", tool.Name)
		}
		names[tool.Name] = true
		if tool.InputSchema["type"] != "object" {
			t.Fatalf("bad schema %s", tool.Name)
		}
	}
	for _, name := range []string{"create_task", "update_task", "delete_task", "move_task", "list_sessions", "create_session", "list_tags", "list_areas", "get_day", "start_timer", "query_metric", "create_view", "create_custom_field", "get_preferences", "get_image"} {
		if !names[name] {
			t.Fatalf("missing %s", name)
		}
	}
	for _, name := range []string{"bootstrap", "get_bootstrap", "create_user", "update_password", "sync", "create_mcp_token", "request", "http_request", "put_setting"} {
		if names[name] {
			t.Fatalf("unsafe tool %s", name)
		}
	}
	for _, tc := range []struct {
		name string
		args m
	}{
		{"get_task", m{"id": "../../users"}},
		{"get_task", m{"id": 1, "path": "/api/bootstrap"}},
		{"get_day", m{"date": "../bootstrap"}},
		{"get_day", m{"date": "2026-11-25/../../bootstrap"}},
		{"update_task", m{"id": 1, "fields": m{"title": "missing timestamp"}}},
		{"update_task", m{"id": 1, "fields": m{"updated_at": "now", "status_id": 3}}},
		{"update_preference", m{"key": "llm_api_key", "value": "secret"}},
		{"update_preference", m{"key": "../auth/password", "value": "secret"}},
		{"update_preference", m{"key": "llm_endpoint", "value": "https://evil.example"}},
	} {
		_, reply := mcpRPC(t, alice, token, "tools/call", m{"name": tc.name, "arguments": tc.args})
		if reply.Error == nil && !reply.Result.IsError {
			t.Errorf("unsafe input accepted: %s %+v", tc.name, tc.args)
		}
	}
	// GET must validate Origin too, and cookies never suffice on /mcp.
	for _, method := range []string{"GET", "POST"} {
		req, _ := http.NewRequest(method, alice.url+"/mcp", strings.NewReader(`{}`))
		req.Header.Set("Origin", "https://evil.example")
		req.Header.Set("Authorization", "Bearer "+token)
		res, err := alice.h.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if res.StatusCode != 403 {
			t.Fatalf("cross-origin %s: %d", method, res.StatusCode)
		}
	}
}

func TestMCPTasksSessionsAndIsolation(t *testing.T) {
	alice, bob := twoUsers(t)
	_, token := mcpTokenFor(t, alice)
	_, bobToken := mcpTokenFor(t, bob)
	var area, task, session, tag created
	mcpCall(t, alice, token, "create_area", m{"fields": m{"name": "Home", "key_prefix": "HM"}}, &area)
	mcpCall(t, alice, token, "create_tag", m{"fields": m{"name": "backend"}}, &tag)
	mcpCall(t, alice, token, "create_task", m{"fields": m{"title": "MCP private", "area_id": area.ID, "tags": []string{"backend"}, "custom": m{"unknown": "kept"}}}, &task)
	if task.ID == 0 || task.UpdatedAt == "" {
		t.Fatalf("task %+v", task)
	}
	mcpCall(t, alice, token, "create_session", m{"fields": m{"task_id": task.ID, "hours": 1.5, "logged_for": "2026-11-25", "energy_type_id": 1, "tags": []string{"backend"}}}, &session)
	var sessions []struct {
		ID     int64
		Hours  float64
		Points *float64
	}
	mcpCall(t, alice, token, "list_sessions", m{"task_id": task.ID}, &sessions)
	if len(sessions) != 1 || sessions[0].Hours != 1.5 || sessions[0].Points == nil {
		t.Fatalf("sessions %+v", sessions)
	}
	mcpCall(t, alice, token, "update_session", m{"id": session.ID, "fields": m{"hours": 2}}, nil)
	mcpCall(t, alice, token, "update_task", m{"id": task.ID, "fields": m{"title": "New title", "updated_at": task.UpdatedAt}}, nil)
	_, conflict := mcpRPC(t, alice, token, "tools/call", m{"name": "update_task", "arguments": m{"id": task.ID, "fields": m{"title": "Stale", "updated_at": task.UpdatedAt}}})
	if !conflict.Result.IsError || conflict.Result.Structured.Status != 409 || !strings.Contains(string(conflict.Result.Structured.Result), "New title") {
		t.Fatalf("lost conflict details: %+v", conflict)
	}
	mcpCall(t, alice, token, "move_task", m{"id": task.ID, "fields": m{"status_id": 3, "today": "2026-11-25"}}, nil)
	var history struct{ Transitions []any }
	mcpCall(t, alice, token, "get_task_transitions", m{"id": task.ID}, &history)
	if len(history.Transitions) < 2 {
		t.Fatalf("missing status history %+v", history)
	}
	_, foreign := mcpRPC(t, bob, bobToken, "tools/call", m{"name": "get_task", "arguments": m{"id": task.ID}})
	if !foreign.Result.IsError || foreign.Result.Structured.Status != 404 {
		t.Fatalf("foreign task visible %+v", foreign)
	}
	var bobTasks []any
	mcpCall(t, bob, bobToken, "list_tasks", m{}, &bobTasks)
	if len(bobTasks) != 0 {
		t.Fatalf("foreign tasks visible %+v", bobTasks)
	}
	mcpCall(t, alice, token, "delete_session", m{"id": session.ID}, nil)
	mcpCall(t, alice, token, "delete_task", m{"id": task.ID}, nil)
	mcpCall(t, alice, token, "delete_tag", m{"id": tag.ID}, nil)
	mcpCall(t, alice, token, "delete_area", m{"id": area.ID}, nil)
}

func TestMCPPreferencesNeverDiscloseSecrets(t *testing.T) {
	alice, _ := twoUsers(t)
	_, token := mcpTokenFor(t, alice)
	alice.do("PUT", "/api/settings/llm_api_key", "secret-should-not-leak", nil)
	alice.do("PUT", "/api/settings/future_secret", "future-secret-should-not-leak", nil)
	mcpCall(t, alice, token, "update_preference", m{"key": "time_zone", "value": "Asia/Kolkata"}, nil)
	mcpCall(t, alice, token, "update_preference", m{"key": "appearance", "value": m{"mode": "compact", "style": "terminal", "density": "compact", "fontSize": 14}}, nil)
	var preferences map[string]any
	mcpCall(t, alice, token, "get_preferences", m{}, &preferences)
	if preferences["time_zone"] != "Asia/Kolkata" {
		t.Fatalf("preferences %+v", preferences)
	}
	appearance, ok := preferences["appearance"].(map[string]any)
	if !ok || appearance["mode"] != "compact" || appearance["style"] != "terminal" {
		t.Fatalf("appearance preference not returned: %+v", preferences["appearance"])
	}
	for key := range preferences {
		if strings.Contains(key, "secret") || strings.HasPrefix(key, "llm_") {
			t.Fatalf("secret setting %s exposed", key)
		}
	}
}
