package api

import (
	"net/http"
	"strings"

	"jitterbug/internal/capture"
	"jitterbug/internal/db"
)

// Model discovery is read-only. A draft key is used for this request alone;
// the saved key is never returned to the browser or sent to another provider.
func (s *Server) captureModels(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Provider string `json:"provider"`
		APIKey   string `json:"api_key"`
	}
	if err := decodeBody(r, &body); err != nil {
		respond(w, nil, err)
		return
	}
	if body.Provider != "fireworks" {
		respond(w, nil, &db.InvalidError{Msg: "model listing is available for Fireworks AI"})
		return
	}
	key := strings.TrimSpace(body.APIKey)
	if key == "" && s.Capture != nil && s.Capture.Config != nil {
		cfg := s.Capture.Config(r.Context())
		if capture.ProviderForEndpoint(cfg.Endpoint) == "fireworks" {
			key = cfg.APIKey
		}
	}
	if key == "" {
		respond(w, nil, &db.InvalidError{Msg: "enter a Fireworks AI API key to load models"})
		return
	}
	models, err := capture.FireworksModels(r.Context(), s.CaptureClient, key)
	if err != nil {
		writeError(w, http.StatusBadGateway, "could not load models", err.Error())
		return
	}
	respond(w, map[string]any{"models": models}, nil)
}
