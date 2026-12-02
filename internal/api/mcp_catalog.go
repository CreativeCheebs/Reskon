package api

import (
	"net/http"
	"strings"
)

type mcpTool struct {
	name, description, method, path, query string
	body                                   map[string]any
}

// Deliberately enumerated: never expose arbitrary settings, provider
// addresses or saved secrets, including keys added by a future version.
var mcpPreferenceKeys = []string{"time_zone", "week_start", "theme", "appearance", "terms", "task_dates", "task_completeness", "default_priority", "snooze", "planner_available", "phone_card_actions", "show_day_screen", "dashboard_toolbar", "subtype_weights", "drift_energy_types", "custom_themes", "card_actions", "epic_columns", "drift_low_hours"}

func (d mcpTool) readOnly() bool { return d.method == http.MethodGet || d.name == "parse_capture" }

func (d mcpTool) schema() map[string]any {
	props := map[string]any{}
	required := []string{}
	if strings.Contains(d.path, "{id}") {
		props["id"] = map[string]any{"type": "integer", "minimum": 1}
		required = append(required, "id")
	}
	if strings.Contains(d.path, "{date}") {
		props["date"] = map[string]any{"type": "string", "pattern": `^\d{4}-\d{2}-\d{2}$`, "description": "Local date, YYYY-MM-DD"}
		required = append(required, "date")
	}
	for _, key := range strings.Fields(d.query) {
		kind := "string"
		switch key {
		case "view", "epic", "parent", "task_id", "exclude", "limit", "widget", "reassign_to":
			kind = "integer"
		case "clear", "has_task", "has_difficulty", "has_subtypes", "cumulative", "share":
			kind = "boolean"
		}
		props[key] = map[string]any{"type": kind}
		if key == "filters" {
			props[key] = map[string]any{"type": "object", "additionalProperties": map[string]any{"type": "array", "items": map[string]any{"type": []string{"string", "number"}}}}
		}
	}
	if d.body != nil {
		props["fields"] = d.body
		required = append(required, "fields")
	}
	if d.name == "upload_image" {
		props["data"] = map[string]any{"type": "string", "description": "Base64 encoded PNG, JPEG, GIF or WebP image bytes"}
		required = append(required, "data")
	}
	if d.name == "update_preference" {
		props["key"] = map[string]any{"type": "string", "enum": mcpPreferenceKeys}
		props["value"] = map[string]any{"description": "The preference's JSON value, using the same format as Settings"}
		required = append(required, "key", "value")
	}
	schema := map[string]any{"type": "object", "properties": props, "required": required, "additionalProperties": false}
	if d.name == "get_cycle_time" {
		schema["required"] = []string{"view"}
	}
	if d.name == "list_day_summaries" {
		schema["required"] = []string{"from", "to"}
	}
	if d.name == "query_metric" {
		schema["anyOf"] = []any{map[string]any{"required": []string{"metric"}}, map[string]any{"required": []string{"widget"}}}
	}
	return schema
}

// The compact notation here describes JSON types, not new validation
// rules. The existing handlers and database remain the source of truth.
// A trailing ? allows null (clear the value); a trailing ! requires it.
func mcpFields(spec string) map[string]any {
	props := map[string]any{}
	required := []string{}
	for _, item := range strings.Fields(spec) {
		name, code, _ := strings.Cut(item, ":")
		if strings.HasSuffix(code, "!") {
			required = append(required, name)
			code = strings.TrimSuffix(code, "!")
		}
		nullable := strings.HasSuffix(code, "?")
		code = strings.TrimSuffix(code, "?")
		kind := map[string]string{"s": "string", "i": "integer", "n": "number", "b": "boolean", "o": "object", "a": "array", "ss": "array", "ii": "array"}[code]
		p := map[string]any{}
		if kind != "" {
			if nullable {
				p["type"] = []string{kind, "null"}
			} else {
				p["type"] = kind
			}
		}
		if kind == "array" {
			p["items"] = map[string]any{}
			if code == "ss" {
				p["items"] = map[string]any{"type": "string"}
			}
			if code == "ii" {
				p["items"] = map[string]any{"type": "integer"}
			}
		}
		props[name] = p
	}
	return map[string]any{"type": "object", "properties": props, "required": required, "additionalProperties": false}
}

func mcpTools() []mcpTool {
	task := "title:s description:s? area_id:i priority_id:i? energy_type_id:i? difficulty:i? estimate_h:n? due_at:s? start_date:s? end_date:s? type:s epic_id:i? parent_id:i? custom:o tags:ss"
	session := "task_id:i? title:s? label:s? area_id:i? kind:s energy_type_id:i hours:n difficulty:i? started_at:s? ended_at:s? day_item_id:i? logged_for:s note:s? custom:o subtypes:ii energies:a tags:ss"
	tools := []mcpTool{}
	add := func(name, description, method, path, query, body string) {
		var schema map[string]any
		if body != "" {
			schema = mcpFields(body)
			mcpBodySchema(name, schema)
		}
		tools = append(tools, mcpTool{name, description, method, path, query, schema})
	}
	add("list_tasks", "List tasks, epics or subtasks. Saved view filters resolve on the server; q searches within a view. To search all tasks by title use find_similar_tasks. brief=1 returns short records.", "GET", "/api/tasks", "view q epic parent type brief", "")
	add("get_task", "Get complete task details, derived progress, dependencies, history summaries and custom fields.", "GET", "/api/tasks/{id}", "", "")
	add("create_task", "Create a task, epic or subtask. title is required; area_id may be inherited from parent_id. Optional status_id sets its initial status; today and snooze_until are local dates. tags is names; custom preserves unknown keys.", "POST", "/api/tasks", "", task+" status_id:i today:s snooze_until:s?")
	add("update_task", "Edit task fields with its latest updated_at. A stale edit returns the current task. Status changes must use move_task.", "PATCH", "/api/tasks/{id}", "", task+" updated_at:s!")
	add("delete_task", "Delete a task using the app's deletion rules; subtasks=delete also deletes its subtasks, otherwise they become ordinary tasks.", "DELETE", "/api/tasks/{id}", "subtasks", "")
	add("move_task", "Move task to status_id and append status history atomically. before_id/after_id place it in the board column. today is the local date.", "POST", "/api/tasks/{id}/move", "", "status_id:i! before_id:i? after_id:i? today:s")
	add("move_tasks", "Move several tasks to one status, all or none.", "POST", "/api/tasks/move", "", "task_ids:ii! status_id:i! today:s")
	add("delete_tasks", "Delete selected tasks, all or none. subtasks=delete also deletes their subtasks.", "POST", "/api/tasks/delete", "", "task_ids:ii! subtasks:s")
	add("snooze_task", "Hide an open task for days from today, or until_unblocked; days=0 wakes it.", "POST", "/api/tasks/{id}/snooze", "", "days:i until_unblocked:b today:s")
	add("get_snooze_forecast", "Get server totals for snoozed tasks returning on comma-separated dates, optionally excluding a task.", "GET", "/api/snooze/forecast", "dates exclude", "")
	add("get_task_transitions", "Read append-only status transitions and cycle segments.", "GET", "/api/tasks/{id}/transitions", "", "")
	add("get_cycle_time", "Read cycle time for every task in a saved view.", "GET", "/api/cycle-time", "view", "")
	add("add_task_dependency", "Record that blocker_id must finish before blocked_id.", "POST", "/api/task-links", "", "blocker_id:i! blocked_id:i!")
	add("remove_task_dependency", "Remove dependency by link id.", "DELETE", "/api/task-links/{id}", "", "")
	add("continue_task", "Create the task after this one. copy lists fields to retain; epic chooses same/new/pick/none; separate starts an independent chain.", "POST", "/api/tasks/{id}/continue", "", "title:s! copy:ss epic:s epic_title:s epic_id:i? separate:b today:s")
	add("next_task_round", "Create the next round or version of a task, optionally snoozed until a local date.", "POST", "/api/tasks/{id}/next-round", "", "kind:s snooze_until:s? today:s")
	add("set_task_round_kind", "Set kind=round or version for the entire task series.", "POST", "/api/tasks/{id}/round-kind", "", "kind:s!")
	add("find_similar_tasks", "Search for similar task titles or duplicate tasks; returns up to 20 matches. q is the search text.", "GET", "/api/tasks/similar", "q exclude limit", "")
	add("list_sessions", "List time logs with optional date, task, tag, area and energy type filters. area, tag and energy_type are comma-separated ids.", "GET", "/api/sessions", "from to task_id energy_type area tag kind q has_task has_difficulty has_subtypes", "")
	add("create_session", "Log a task session or event. hours and logged_for are required. logged_for must be today or earlier in the person's time zone (get_preferences gives time_zone); a later date is refused. Moving started_at moves ended_at with it. Points are calculated by the server; energies is up to four {energy_type_id,share,difficulty} parts whose shares total 1; subtypes is ranked subtype ids; tags are names. timer_id saves a stopped timer's draft.", "POST", "/api/sessions", "", session+" timer_id:i")
	add("update_session", "Edit time log; a new logged_for must be today or earlier in the person's time zone (a later date is refused); a new date or start moves started_at and ended_at with it. Changes to hours, energy parts, intensity or task recalculate points at today's rates. recalculate=true explicitly refreshes points.", "PATCH", "/api/sessions/{id}", "", session+" recalculate:b updated_at:s")
	add("delete_session", "Delete a time log using the app's deletion rules.", "DELETE", "/api/sessions/{id}", "", "")
	add("bulk_sessions", "Edit selected session ids with set (a logged_for after today, in the person's time zone, is refused), delete them with delete=true, or add tag names with add_tags. All or none.", "POST", "/api/sessions/bulk", "", "ids:ii! set:o delete:b add_tags:ss")
	add("get_day", "Read a day's plan, items, sessions, server-calculated totals, suggestions, states and timers.", "GET", "/api/day/{date}", "", "")
	add("update_day", "Edit a day plan. focus is area names; ceilings maps energy type id to hours; ceiling_feedback maps ids to about_right/too_high/too_low or null.", "PATCH", "/api/day/{date}", "", "focus:ss ceilings:o note:s? available_min:i? ceiling_feedback:o")
	add("add_day_item", "Plan a task using task_id, or an event using title. planned_min reserves minutes; area_id is only for events.", "POST", "/api/day/{date}/items", "", "task_id:i title:s? area_id:i? planned_min:i? position:n")
	add("update_day_item", "Edit a planner line; day moves it to another local date, done marks only this day's line done.", "PATCH", "/api/day-items/{id}", "", "title:s? area_id:i? planned_min:i? position:n day:s done:b")
	add("delete_day_item", "Remove a planner line; its task and time logs are kept.", "DELETE", "/api/day-items/{id}", "", "")
	add("order_day_items", "Save a day's item ids in display order.", "PUT", "/api/day/{date}/order", "", "ids:ii!")
	add("list_bring_forward_candidates", "List unfinished tasks from earlier plans that can be brought to this date.", "GET", "/api/day/{date}/bring-forward", "", "")
	add("bring_forward_tasks", "Add selected task_ids from earlier plans to this date.", "POST", "/api/day/{date}/bring-forward", "", "task_ids:ii!")
	add("list_day_summaries", "Read planned and available minutes by date, up to 100 days.", "GET", "/api/days", "from to", "")
	add("list_timers", "Read running, paused and stopped timers, including any unsaved draft.", "GET", "/api/timers", "", "")
	add("start_timer", "Start a task or planner-line timer on local day (today or earlier; a later day is refused). Refuses while another timer runs.", "POST", "/api/timers", "", "day:s! task_id:i day_item_id:i")
	for _, action := range []string{"pause", "resume", "stop"} {
		add(action+"_timer", action+" a timer. Stop retains a draft; save it with create_session using timer_id, or discard it.", "POST", "/api/timers/{id}/"+action, "", "")
	}
	add("discard_timer", "Discard a timer and any unsaved draft without logging time.", "DELETE", "/api/timers/{id}", "", "")
	add("list_inbox", "List unprocessed inbox notes.", "GET", "/api/inbox", "", "")
	add("add_inbox_note", "Save an inbox note for later processing.", "POST", "/api/inbox", "", "text:s!")
	add("triage_inbox_note", "Mark inbox note processed after saving the resulting task or session.", "POST", "/api/inbox/{id}/triage", "", "")
	add("discard_inbox_note", "Delete an inbox note.", "DELETE", "/api/inbox/{id}", "", "")
	add("parse_capture", "Parse a quick capture line into a proposed task or session form; never writes, and works without an LLM.", "POST", "/api/capture", "", "text:s!")
	add("suggest_capture", "Read matching past capture lines and task titles.", "GET", "/api/capture/suggest", "q", "")
	add("get_journal", "Read day summaries and Markdown with server-calculated totals, optionally using a journal widget's saved range.", "GET", "/api/journal", "from to widget", "")
	add("list_metrics", "List registered measures, supported groups, filters and chart choices.", "GET", "/api/metrics/catalog", "", "")
	add("query_metric", "Run a registered metric or saved widget query. filters maps filter names to lists of names or ids. No SQL is accepted; totals and running sums come from the server.", "GET", "/api/metrics", "widget metric group range from to split reduce cumulative share filters", "")
	add("list_state_shapes", "Read available severity decay shapes.", "GET", "/api/states/shapes", "", "")
	add("save_dashboard_layout", "Save all dashboard widget positions as items of {id,x,y,w,h}.", "PATCH", "/api/dashboards/{id}/layout", "", "items:a!")
	add("upload_image", "Store an image for task or session descriptions; returns its private image reference.", "POST", "/api/images", "", "")
	add("get_image", "Read one of this person's stored images.", "GET", "/api/images/{id}", "", "")
	add("get_preferences", "Read safe personal preferences (appearance, dates, planning and scoring). Provider configuration and credentials are never returned.", "GET", "/api/settings", "", "")
	add("update_preference", "Save one safe personal preference using its JSON value. Only the explicitly listed keys are accepted.", "PUT", "/api/settings", "", "")
	for _, c := range []struct{ name, singular, fields, query string }{
		{"areas", "area", "name:s key_prefix:s default_energy_type_id:i? color:s? position:i", ""},
		{"tags", "tag", "name:s", ""},
		{"statuses", "status", "name:s category_id:i color:s? on_board:b alert_after_days:i? position:i", ""},
		{"status-categories", "status_category", "name:s behaviour:s", ""},
		{"priorities", "priority", "name:s color:s? weight:n position:i", ""},
		{"energy-types", "energy_type", "name:s color:s? position:i points_per_hour:n", ""},
		{"subtypes", "subtype", "name:s energy_type_id:i position:i", ""},
		{"custom-fields", "custom_field", "entity:s key:s label:s type:s options:ss? position:i", ""},
		{"views", "view", "name:s layout:s filter:o card_config:o board_state:o position:i icon:o color:s? background:o", ""},
		{"states", "state", "name:s kind:s severity:n started_on:s duration_days:i? decay:s cleared_on:s? note:s?", "on"},
		{"dashboards", "dashboard", "name:s position:i", ""},
		{"widgets", "widget", "dashboard_id:i title:s? source:s viz:s query:o options:o x:i y:i w:i h:i position:i", ""},
	} {
		path := "/api/" + c.name
		if c.name != "widgets" {
			add("list_"+strings.ReplaceAll(c.name, "-", "_"), "List this person's "+strings.ReplaceAll(c.name, "-", " ")+". Dashboards include their widgets.", "GET", path, c.query, "")
		}
		add("create_"+c.singular, "Create a "+strings.ReplaceAll(c.singular, "_", " ")+" using the app's validation rules.", "POST", path, "", c.fields)
		updateDescription := "Edit a " + strings.ReplaceAll(c.singular, "_", " ") + "."
		if c.name == "custom-fields" {
			updateDescription += " Entity, key and type are immutable."
		}
		add("update_"+c.singular, updateDescription, "PATCH", path+"/{id}", "", c.fields)
		query, description := "", "Delete a "+strings.ReplaceAll(c.singular, "_", " ")+" using the app's deletion rules."
		switch c.name {
		case "areas", "statuses", "energy-types", "subtypes":
			query = "reassign_to"
			description += " If in use, reassign_to chooses a replacement."
		case "priorities":
			query = "reassign_to clear"
			description += " If in use, choose reassign_to or clear=true."
		case "status-categories":
			description += " Refused while statuses use it."
		}
		add("delete_"+c.singular, description, "DELETE", path+"/{id}", query, "")
	}
	return tools
}
