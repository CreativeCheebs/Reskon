package capture

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"sort"
	"strings"
)

const FireworksEndpoint = "https://api.fireworks.ai/inference/v1"

func ProviderForEndpoint(endpoint string) string {
	if strings.TrimRight(endpoint, "/") == FireworksEndpoint {
		return "fireworks"
	}
	return "custom"
}

type Model struct {
	ID               string   `json:"id"`
	Name             string   `json:"name"`
	ReasoningEfforts []string `json:"reasoning_efforts"`
}

// FireworksReasoningEfforts lists the distinct controls documented by Fireworks,
// not levels that merely alias another level. Unknown models keep provider defaults.
// Source: https://docs.fireworks.ai/api-reference/post-chatcompletions#body-reasoning-effort
// The inference /models response does not describe reasoning support.
func FireworksReasoningEfforts(id string) []string {
	name := strings.TrimPrefix(strings.TrimPrefix(id, "accounts/fireworks/models/"), "accounts/fireworks/routers/")
	switch name {
	case "gpt-oss-120b", "gpt-oss-20b", "minimax-m2", "minimax-m2p1", "minimax-m2p5", "minimax-m2p7":
		return []string{"low", "medium", "high"}
	case "deepseek-v4-flash", "deepseek-v4-pro", "spot-deepseek-v4-flash", "deepseek-v4p1-flash", "deepseek-v4p1-flash-spot", "deepseek-v4p1-flash-1017", "deepseek-v4p1-flash-1017-spot", "deepseek-v4p1-flash-1017-ultrafast", "kimi-k3", "kimi-k3-fast", "kimi-k3-spot":
		return []string{"none", "low", "high", "max"}
	case "glm-5p2", "glm-5p2-fast":
		return []string{"none", "high", "max"}
	case "glm-4p5", "glm-4p5-air", "glm-4p6", "glm-4p7", "glm-5p1", "deepseek-v3p1", "deepseek-v3p2":
		return []string{"none", "high"}
	case "qwen3p8-max":
		return []string{"none", "low", "medium", "high"}
	case "qwen3-235b-a22b", "qwen3-30b-a3b", "qwen3-32b":
		return []string{"none", "low", "medium", "high"}
	case "muse-spark-open":
		return []string{"low", "medium", "high", "xhigh"}
	default:
		return []string{}
	}
}

// FireworksModels contacts only the built-in provider address. Even when a
// transport is injected for testing, redirects cannot carry the key elsewhere.
func FireworksModels(ctx context.Context, client *http.Client, key string) ([]Model, error) {
	ctx, cancel := context.WithTimeout(ctx, Timeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, FireworksEndpoint+"/models", nil)
	if err != nil {
		return nil, err
	}
	if key != "" {
		req.Header.Set("Authorization", "Bearer "+key)
	}
	c := http.Client{}
	if client != nil {
		c = *client
	}
	c.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	res, err := c.Do(req)
	if err != nil {
		return nil, fmt.Errorf("could not reach Fireworks AI; try loading models again")
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("Fireworks AI could not list models (HTTP %d); check the API key and try again", res.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, (1<<20)+1))
	if err != nil || len(data) > 1<<20 {
		return nil, fmt.Errorf("Fireworks AI returned an unreadable model list")
	}
	var result struct {
		Data []struct {
			ID           string `json:"id"`
			SupportsChat bool   `json:"supports_chat"`
		} `json:"data"`
	}
	if json.Unmarshal(data, &result) != nil || result.Data == nil {
		return nil, fmt.Errorf("Fireworks AI returned an invalid model list")
	}
	models := []Model{}
	seen := map[string]bool{}
	for _, m := range result.Data {
		if !m.SupportsChat || m.ID == "" || len(m.ID) > 512 || seen[m.ID] {
			continue
		}
		seen[m.ID] = true
		name := strings.TrimPrefix(strings.TrimPrefix(m.ID, "accounts/fireworks/models/"), "accounts/fireworks/routers/")
		models = append(models, Model{ID: m.ID, Name: name, ReasoningEfforts: FireworksReasoningEfforts(m.ID)})
	}
	sort.Slice(models, func(i, j int) bool { return models[i].Name < models[j].Name })
	return models, nil
}
