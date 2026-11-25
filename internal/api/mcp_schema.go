package api

// mcpBodySchema adds operation-specific requirements without forcing
// fields needed on create to be repeated in partial updates.
func mcpBodySchema(name string, schema map[string]any) {
	required := map[string][]string{
		"create_task":    {"title"},
		"create_session": {"hours", "logged_for"},
		"create_area":    {"name", "key_prefix"},
		"create_tag":     {"name"}, "update_tag": {"name"},
		"create_status":          {"name", "category_id"},
		"create_status_category": {"name", "behaviour"},
		"create_priority":        {"name"},
		"create_energy_type":     {"name"},
		"create_subtype":         {"name", "energy_type_id"},
		"create_custom_field":    {"entity", "key", "label", "type"},
		"create_view":            {"name", "layout"},
		"create_state":           {"name", "kind", "started_on"},
		"create_dashboard":       {"name"},
		"create_widget":          {"dashboard_id", "query"},
	}
	if fields, ok := required[name]; ok {
		schema["required"] = fields
	}
	props := schema["properties"].(map[string]any)
	if energies, ok := props["energies"].(map[string]any); ok {
		energies["items"] = mcpFields("energy_type_id:i! share:n! difficulty:i?")
		energies["maxItems"] = 4
	}
	if name == "save_dashboard_layout" {
		props["items"].(map[string]any)["items"] = mcpFields("id:i! x:i! y:i! w:i! h:i!")
	}
	if name == "bulk_sessions" {
		fields := mcpFields("task_id:i? area_id:i? kind:s energy_type_id:i difficulty:i? logged_for:s recalculate:b")
		mcpBodySchema("update_session", fields)
		props["set"] = fields
	}
	switch name {
	case "create_task":
		schema["anyOf"] = []any{map[string]any{"required": []string{"area_id"}}, map[string]any{"required": []string{"parent_id"}}}
	case "add_day_item":
		schema["anyOf"] = []any{map[string]any{"required": []string{"task_id"}}, map[string]any{"required": []string{"title"}}}
	case "start_timer":
		schema["anyOf"] = []any{map[string]any{"required": []string{"task_id"}}, map[string]any{"required": []string{"day_item_id"}}}
	case "create_widget":
		schema["anyOf"] = []any{map[string]any{"required": []string{"viz"}}, map[string]any{"required": []string{"source"}, "properties": map[string]any{"source": map[string]any{"enum": []string{"app_page", "view", "journal", "states"}}}}}
	case "create_custom_field":
		schema["if"] = map[string]any{"properties": map[string]any{"type": map[string]any{"const": "select"}}}
		schema["then"] = map[string]any{"required": []string{"options"}, "properties": map[string]any{"options": map[string]any{"type": "array", "minItems": 1}}}
	}
}
