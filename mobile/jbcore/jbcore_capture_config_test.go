package jbcore

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"jitterbug/internal/capture"
)

func TestPhoneCaptureUsesSavedProviderAndReasoning(t *testing.T) {
	dir := t.TempDir()
	t.Cleanup(Stop)
	if err := Start(dir, "UTC", "me", "a-long-password", ""); err != nil {
		t.Fatal(err)
	}
	put := func(key, value string) {
		t.Helper()
		body, _ := json.Marshal(value)
		if _, err := Call("PUT", "/api/settings/"+key, string(body)); err != nil {
			t.Fatal(err)
		}
	}
	put("llm_provider", "fireworks")
	put("llm_endpoint", "http://old.example/v1")
	put("llm_model", "accounts/fireworks/models/gpt-oss-120b")
	put("llm_reasoning_effort", "low")
	out, err := Call("GET", "/api/capture/config", "")
	if err != nil {
		t.Fatal(err)
	}
	var cfg struct {
		Provider        string `json:"provider"`
		Endpoint        string `json:"endpoint"`
		ReasoningEffort string `json:"reasoning_effort"`
	}
	if err := json.Unmarshal([]byte(out), &cfg); err != nil {
		t.Fatal(err)
	}
	if cfg.Provider != "fireworks" || cfg.Endpoint != capture.FireworksEndpoint || cfg.ReasoningEffort != "low" {
		t.Fatalf("phone capture configuration: %s", out)
	}

	// Changing back to a custom provider keeps the existing endpoint usable,
	// and the saved reasoning choice reaches the model request itself.
	requests := make(chan map[string]any, 1)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var received map[string]any
		if err := json.NewDecoder(r.Body).Decode(&received); err != nil {
			t.Error(err)
		}
		requests <- received
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"choices":[{"message":{"content":"{\"title\":\"Report\",\"intent\":\"task\"}"}}]}`))
	}))
	defer srv.Close()
	put("llm_provider", "custom")
	put("llm_endpoint", srv.URL+"/v1")
	for _, effort := range []string{"low", "default"} {
		put("llm_reasoning_effort", effort)
		if _, err := Call("POST", "/api/capture", `{"text":"Write report"}`); err != nil {
			t.Fatal(err)
		}
		var received map[string]any
		select {
		case received = <-requests:
		case <-time.After(time.Second):
			t.Fatal("capture did not call the custom model")
		}
		got, exists := received["reasoning_effort"]
		if effort == "default" && exists {
			t.Fatalf("provider default sent reasoning_effort: %v", got)
		}
		if effort == "low" && got != "low" {
			t.Fatalf("saved low reasoning was not sent: %v", received)
		}
	}
}
