package api

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strconv"
	"strings"

	"github.com/modelcontextprotocol/go-sdk/mcp"

	"jitterbug/internal/auth"
	"jitterbug/internal/db"
	"jitterbug/internal/version"
)

// MCP has its own bearer authentication. A browser session cannot be used
// here, and an MCP key cannot be used on the browser's API.
func (s *Server) mcpRoutes() {
	server := mcp.NewServer(&mcp.Implementation{Name: "Reskon", Version: version.Version}, &mcp.ServerOptions{
		Capabilities: &mcp.ServerCapabilities{Tools: &mcp.ToolCapabilities{}},
		Instructions: "Manage the connected person's Reskon data. List areas, statuses and energy types before creating records. Tasks use updated_at for edits; use move_task for status changes. Dates are local YYYY-MM-DD. Derived totals and points come from the server. Deletion follows the same rules as the app. Account, credentials, connected-app administration and device synchronization are not exposed.",
	})
	for _, def := range mcpTools() {
		mcp.AddTool(server, &mcp.Tool{
			Name: def.name, Description: def.description, InputSchema: def.schema(),
			Annotations: &mcp.ToolAnnotations{ReadOnlyHint: def.readOnly(), DestructiveHint: mcpBool(!def.readOnly() && (def.method != http.MethodPost || def.name == "delete_tasks" || def.name == "bulk_sessions")), OpenWorldHint: mcpBool(def.name == "parse_capture")},
		}, func(ctx context.Context, req *mcp.CallToolRequest, args map[string]any) (*mcp.CallToolResult, any, error) {
			// The SDK validates first. Decode again with exact JSON numbers so
			// custom integers are not rounded through float64 by map inference.
			decoder := json.NewDecoder(bytes.NewReader(req.Params.Arguments))
			decoder.UseNumber()
			if len(req.Params.Arguments) > 0 {
				if err := decoder.Decode(&args); err != nil {
					return nil, nil, err
				}
			}
			return s.callMCPTool(ctx, def, args)
		})
	}
	handler := mcp.NewStreamableHTTPHandler(func(r *http.Request) *mcp.Server { return server }, &mcp.StreamableHTTPOptions{
		Stateless: true, JSONResponse: true, MaxRequestBodyBytes: int64(base64.StdEncoding.EncodedLen(db.MaxImageBytes)) + 64<<10, PropagateRequestCancellation: true,
		// authenticateMCP applies the same protection, with support for the
		// app's explicitly configured trusted reverse proxy.
		DisableLocalhostProtection: true,
	})
	s.mux.Handle("/mcp", handler)
	s.mux.HandleFunc("GET /api/mcp/tokens", s.listMCPTokens)
	s.mux.HandleFunc("POST /api/mcp/tokens", s.createMCPToken)
	s.mux.HandleFunc("DELETE /api/mcp/tokens/{id}", s.revokeMCPToken)
}

func mcpBool(v bool) *bool { return &v }

func (s *Server) authenticateMCP(w http.ResponseWriter, r *http.Request) (*http.Request, bool) {
	if !s.TrustProxy {
		if addr, ok := r.Context().Value(http.LocalAddrContextKey).(net.Addr); ok && addr != nil && mcpLoopback(addr.String()) && !mcpLoopback(r.Host) {
			writeError(w, http.StatusForbidden, "forbidden", "invalid Host header for a loopback listener")
			return r, false
		}
	}
	// Check Origin on every method, including GET; never permit another
	// website to probe the authenticated MCP endpoint.
	if origin := r.Header.Get("Origin"); origin != "" {
		u, err := url.Parse(origin)
		if err != nil || u.Host != r.Host || (u.Scheme != "http" && u.Scheme != "https") {
			writeError(w, http.StatusForbidden, "forbidden", "cross-origin request refused")
			return r, false
		}
	}
	parts := strings.Fields(r.Header.Get("Authorization"))
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		w.Header().Set("WWW-Authenticate", `Bearer realm="Reskon MCP"`)
		writeError(w, http.StatusUnauthorized, "unauthenticated", "an MCP bearer token is required")
		return r, false
	}
	u, tokenName, err := s.Auth.MCPTokenOwner(r.Context(), parts[1])
	if err != nil {
		if !errors.Is(err, auth.ErrNoMCPToken) {
			respond(w, nil, err)
			return r, false
		}
		w.Header().Set("WWW-Authenticate", `Bearer realm="Reskon MCP", error="invalid_token"`)
		writeError(w, http.StatusUnauthorized, "unauthenticated", "invalid or revoked MCP token")
		return r, false
	}
	d, err := s.Auth.DBFor(r.Context(), u.ID)
	if err != nil {
		respond(w, nil, err)
		return r, false
	}
	ctx := db.WithDB(context.WithValue(r.Context(), userKey{}, u), d)
	return r.WithContext(withChangeSource(ctx, "mcp:"+tokenName)), true
}

func (s *Server) listMCPTokens(w http.ResponseWriter, r *http.Request) {
	tokens, err := s.Auth.ListMCPTokens(r.Context(), userOf(r.Context()).ID)
	respond(w, tokens, err)
}

func (s *Server) createMCPToken(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Name string `json:"name"`
	}
	if err := decodeBody(r, &body); err != nil {
		respond(w, nil, err)
		return
	}
	token, secret, err := s.Auth.CreateMCPToken(r.Context(), userOf(r.Context()).ID, body.Name)
	if err != nil {
		respond(w, nil, err)
		return
	}
	// Only this response contains the secret. Never cache credential replies.
	w.Header().Set("Cache-Control", "no-store")
	respond(w, struct {
		ID         int64   `json:"id"`
		Name       string  `json:"name"`
		Prefix     string  `json:"prefix"`
		CreatedAt  string  `json:"created_at"`
		LastUsedAt *string `json:"last_used_at"`
		Token      string  `json:"token"`
	}{token.ID, token.Name, token.Prefix, token.CreatedAt, token.LastUsedAt, secret}, nil)
}

func (s *Server) revokeMCPToken(w http.ResponseWriter, r *http.Request) {
	id, err := pathID(r)
	if err == nil {
		err = s.Auth.RevokeMCPToken(r.Context(), userOf(r.Context()).ID, id)
	}
	respond(w, map[string]bool{"ok": true}, err)
}

// callMCPTool dispatches a fixed, catalogued route through the existing
// handlers with the authenticated context. No host, path, method or user
// can be supplied by a caller. Validation, transactions and concurrency
// rules are exactly the same as in the app.
func (s *Server) callMCPTool(ctx context.Context, def mcpTool, args map[string]any) (*mcp.CallToolResult, any, error) {
	if userOf(ctx) == nil || dbOf(ctx) == nil {
		return nil, nil, fmt.Errorf("authentication context missing")
	}
	if def.name == "get_preferences" {
		settings, err := dbOf(ctx).Settings(ctx)
		if err != nil {
			return nil, nil, fmt.Errorf("could not read preferences")
		}
		out := map[string]json.RawMessage{}
		for _, key := range mcpPreferenceKeys {
			if value, ok := settings[key]; ok {
				out[key] = value
			}
		}
		return nil, map[string]any{"result": out}, nil
	}
	path := def.path
	if def.name == "update_preference" {
		key, _ := args["key"].(string)
		allowed := false
		for _, k := range mcpPreferenceKeys {
			if key == k {
				allowed = true
				break
			}
		}
		if !allowed {
			return nil, nil, fmt.Errorf("preference is not available through MCP")
		}
		path = "/api/settings/" + key
	}
	for _, key := range []string{"id", "date"} {
		if strings.Contains(path, "{"+key+"}") {
			path = strings.ReplaceAll(path, "{"+key+"}", url.PathEscape(mcpScalar(args[key])))
		}
	}
	q := url.Values{}
	for _, key := range strings.Fields(def.query) {
		if val, ok := args[key]; ok {
			if key == "filters" {
				for name, values := range val.(map[string]any) {
					for _, v := range values.([]any) {
						q.Add("filters["+name+"]", mcpScalar(v))
					}
				}
			} else {
				q.Set(key, mcpScalar(val))
			}
		}
	}
	var body []byte
	if def.body != nil {
		body, _ = json.Marshal(args["fields"])
	}
	if def.name == "update_preference" {
		body, _ = json.Marshal(args["value"])
	}
	if def.name == "upload_image" {
		var err error
		body, err = base64.StdEncoding.DecodeString(args["data"].(string))
		if err != nil {
			return nil, nil, fmt.Errorf("data must be base64 encoded image bytes")
		}
	}
	// Each call gets its own history note: the token's name, and the tool.
	if n := changeNoteOf(ctx); n != nil {
		ctx = context.WithValue(ctx, changeKey{}, &changeNote{source: n.source, summary: def.name + ": " + pathSummary(path)})
	}
	r, err := http.NewRequestWithContext(ctx, def.method, path+"?"+q.Encode(), bytes.NewReader(body))
	if err != nil {
		return nil, nil, err
	}
	r.Header.Set("Content-Type", "application/json")
	r = withUnchanged(r)
	w := httptest.NewRecorder()
	s.mux.ServeHTTP(w, r)
	s.announce(r, w.Code)
	s.recordChange(r, w.Code)
	if def.name == "get_image" && w.Code == http.StatusOK {
		return &mcp.CallToolResult{Content: []mcp.Content{&mcp.ImageContent{Data: w.Body.Bytes(), MIMEType: w.Header().Get("Content-Type")}}}, nil, nil
	}
	if !json.Valid(w.Body.Bytes()) {
		return nil, nil, fmt.Errorf("server returned an invalid response")
	}
	data := json.RawMessage(w.Body.Bytes())
	// HTTP errors stay tool errors, retaining conflict/current so an app
	// can reread and retry instead of silently overwriting newer changes.
	if w.Code >= 300 {
		return &mcp.CallToolResult{IsError: true, Content: []mcp.Content{&mcp.TextContent{Text: w.Body.String()}}, StructuredContent: map[string]any{"status": w.Code, "result": data}}, nil, nil
	}
	return nil, map[string]any{"result": data}, nil
}

func mcpLoopback(address string) bool {
	host, _, err := net.SplitHostPort(address)
	if err != nil {
		host = strings.Trim(address, "[]")
	}
	return strings.EqualFold(host, "localhost") || net.ParseIP(host).IsLoopback()
}

func mcpScalar(value any) string {
	if number, ok := value.(json.Number); ok {
		text := number.String()
		// Never let arbitrary JSON exponents allocate huge big.Int values.
		if len(text) > 64 {
			return text
		}
		if i := strings.IndexAny(text, "eE"); i >= 0 {
			exponent, err := strconv.Atoi(text[i+1:])
			if err != nil || exponent < -64 || exponent > 64 {
				return text
			}
		}
		if rational, ok := new(big.Rat).SetString(number.String()); ok && rational.IsInt() {
			return rational.Num().String()
		}
	}
	return fmt.Sprint(value)
}
