package db

import (
	"context"
	"encoding/json"
	"testing"
)

func TestCaptureSettingChoices(t *testing.T) {
	d := openTest(t)
	for key, valid := range map[string][]string{"llm_provider": {"", "custom", "fireworks"}, "llm_reasoning_effort": {"", "default", "none", "low", "medium", "high", "xhigh", "max", "adaptive"}} {
		for _, value := range valid {
			b, _ := json.Marshal(value)
			if err := d.PutSetting(context.Background(), key, b); err != nil {
				t.Fatalf("%s=%s: %v", key, value, err)
			}
		}
		for _, value := range []string{`null`, `123`, `"invalid"`, `{}`} {
			if err := d.PutSetting(context.Background(), key, json.RawMessage(value)); err == nil {
				t.Errorf("accepted %s=%s", key, value)
			}
		}
	}
}
