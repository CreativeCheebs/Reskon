package db

import (
	"encoding/json"
)

// A chart widget's options (the widget's stored "options" object). Only the
// options this version knows are checked; any other key is kept and left
// alone, so a widget made by a newer Reskon survives a round trip through
// this one (and the phone, which ignores options it does not know).
//
//	color          one colour for a chart with no split: a palette name or #rrggbb
//	series_colors  {series key: #rrggbb}, a colour picked per series
//	show_values    true: write each value on its bar or line point
//	show_average   true: draw the average (from the metric answer) as a dashed line
//	layout         app tables only: "cards" draws 2-3 columns of cards, "table" (or absent) the table
//	table_columns  app tables only: column keys to show, in order; absent or empty means all
//	accent         a #rrggbb tint for the title dot and count pills
//	chrome         "boxed" (or absent) or "flat" (no background, border or shadow)

// paletteColorNames are the palette keys the web app's optionColor accepts
// (web/src/theme/palette.ts PALETTE_KEYS).
var paletteColorNames = map[string]bool{
	"bg": true, "panel": true, "panelDim": true, "overlay": true, "hover": true, "selected": true,
	"border": true, "borderStrong": true, "fg": true, "muted": true, "subtle": true,
	"accent": true, "success": true, "warn": true, "danger": true, "epic": true, "shadow": true,
	"difficulty1": true, "difficulty2": true, "difficulty3": true, "difficulty4": true, "difficulty5": true,
}

func checkChartOptions(raw json.RawMessage) error {
	var o map[string]json.RawMessage
	if err := json.Unmarshal(raw, &o); err != nil {
		return invalid("options must be a JSON object")
	}
	if v, ok := o["color"]; ok && !isNull(v) {
		var s string
		if json.Unmarshal(v, &s) != nil || len(s) > 40 || !(hexColor.MatchString(s) || paletteColorNames[s]) {
			return invalid("options.color must be a colour name or #rrggbb")
		}
	}
	if v, ok := o["series_colors"]; ok && !isNull(v) {
		var m map[string]string
		if json.Unmarshal(v, &m) != nil {
			return invalid("options.series_colors must map each series to a #rrggbb colour")
		}
		for k, c := range m {
			if len(k) > 100 || !hexColor.MatchString(c) {
				return invalid("options.series_colors must map each series to a #rrggbb colour")
			}
		}
	}
	for _, k := range []string{"show_values", "show_average"} {
		if v, ok := o[k]; ok && !isNull(v) {
			var b bool
			if json.Unmarshal(v, &b) != nil {
				return invalid("options.%s must be true or false", k)
			}
		}
	}
	if v, ok := o["layout"]; ok && !isNull(v) {
		var s string
		if json.Unmarshal(v, &s) != nil || (s != "cards" && s != "table") {
			return invalid("options.layout must be \"cards\" or \"table\"")
		}
	}
	if v, ok := o["accent"]; ok && !isNull(v) {
		var s string
		if json.Unmarshal(v, &s) != nil || !hexColor.MatchString(s) {
			return invalid("options.accent must be a #rrggbb colour")
		}
	}
	if v, ok := o["chrome"]; ok && !isNull(v) {
		var s string
		if json.Unmarshal(v, &s) != nil || (s != "boxed" && s != "flat") {
			return invalid("options.chrome must be \"boxed\" or \"flat\"")
		}
	}
	if v, ok := o["table_columns"]; ok && !isNull(v) {
		var cols []string
		if json.Unmarshal(v, &cols) != nil {
			return invalid("options.table_columns must be a list of column keys")
		}
		for _, c := range cols {
			if c == "" || len(c) > 100 {
				return invalid("options.table_columns must be a list of column keys")
			}
		}
	}
	return nil
}
