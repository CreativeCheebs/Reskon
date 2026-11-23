package capture

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"
)

type modelTransport func(*http.Request) (*http.Response, error)

func (f modelTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestFireworksModelsFiltersAndDescribesModels(t *testing.T) {
	client := &http.Client{Transport: modelTransport(func(r *http.Request) (*http.Response, error) {
		if r.URL.String() != FireworksEndpoint+"/models" || r.Header.Get("Authorization") != "Bearer secret" || r.Method != "GET" {
			t.Fatalf("wrong request: %s %s", r.Method, r.URL)
		}
		if _, ok := r.Context().Deadline(); !ok {
			t.Fatal("missing timeout")
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"data":[{"id":"accounts/fireworks/models/gpt-oss-120b","supports_chat":true},{"id":"embedding","supports_chat":false},{"id":"new-chat","supports_chat":true},{"id":"new-chat","supports_chat":true}]}`))}, nil
	})}
	models, err := FireworksModels(context.Background(), client, "secret")
	if err != nil || len(models) != 2 {
		t.Fatalf("models=%+v err=%v", models, err)
	}
	if strings.Join(models[0].ReasoningEfforts, ",") != "low,medium,high" || len(models[1].ReasoningEfforts) != 0 {
		t.Fatalf("incorrect capabilities: %+v", models)
	}
}

func TestFireworksModelsSafeFailuresAndNoRedirects(t *testing.T) {
	for _, tc := range []struct {
		code int
		body string
	}{
		{302, "provider-secret"}, {401, "provider-secret"}, {200, `{}`}, {200, strings.Repeat("x", (1<<20)+1)},
	} {
		calls := 0
		client := &http.Client{Transport: modelTransport(func(r *http.Request) (*http.Response, error) {
			calls++
			return &http.Response{StatusCode: tc.code, Header: http.Header{"Location": []string{"https://elsewhere.example"}}, Body: io.NopCloser(strings.NewReader(tc.body))}, nil
		})}
		_, err := FireworksModels(context.Background(), client, "secret")
		if err == nil || strings.Contains(err.Error(), "provider-secret") || calls != 1 {
			t.Fatalf("code=%d calls=%d err=%v", tc.code, calls, err)
		}
	}
}

func TestFireworksReasoningKnownAndUnknown(t *testing.T) {
	for _, tc := range []struct{ id, want string }{
		{"accounts/fireworks/routers/kimi-k3-fast", "none,low,high,max"},
		{"accounts/fireworks/models/gpt-oss-120b", "low,medium,high"},
		{"accounts/fireworks/models/muse-spark-open", "low,medium,high,xhigh"},
		{"new-unknown-model", ""},
	} {
		if got := strings.Join(FireworksReasoningEfforts(tc.id), ","); got != tc.want {
			t.Errorf("%s=%s want %s", tc.id, got, tc.want)
		}
	}
}

func TestSelectedModelAndReasoningReachInference(t *testing.T) {
	for _, effort := range []string{"", "none", "high"} {
		client := &http.Client{Transport: modelTransport(func(r *http.Request) (*http.Response, error) {
			var body map[string]any
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				t.Fatal(err)
			}
			if body["model"] != "chosen-model" {
				t.Fatalf("wrong model: %v", body["model"])
			}
			got, present := body["reasoning_effort"]
			if (effort == "" && present) || (effort != "" && got != effort) {
				t.Fatalf("effort %q became %v", effort, got)
			}
			return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"choices":[{"message":{"content":"{\"title\":\"Example\"}"}}]}`))}, nil
		})}
		_, err := (OpenAI{Client: client}).Complete(context.Background(), Config{Endpoint: FireworksEndpoint, Model: "chosen-model", ReasoningEffort: effort}, "Example", Lookups{})
		if err != nil {
			t.Fatal(err)
		}
	}
}
