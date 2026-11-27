package db

import (
	"bytes"
	"context"
	"encoding/json"
	"strings"
)

// Settings that are a plain yes or no, by key. A missing key means no.
//
//	show_day_screen: the Day screen has a place in the web sidebar and in the
//	phone's tabs. One setting on the account, so the web and the phone agree.
var boolSettings = map[string]bool{"show_day_screen": true}

// checkBoolSetting accepts only the JSON values true and false. (A JSON null
// would decode into a bool without complaint, so it is compared as text.)
func checkBoolSetting(key string, value json.RawMessage) error {
	if v := string(bytes.TrimSpace(value)); v != "true" && v != "false" {
		return invalid("%s must be true or false", key)
	}
	return nil
}

// dayEndsAtDefault is the end of the Today ribbon when the person has not
// set their own time. It is a stop point for the plan, never a goal.
const dayEndsAtDefault = "22:30"

// validDayEnds reports whether s is a "HH:MM" clock time.
func validDayEnds(s string) bool {
	if len(s) != 5 || s[2] != ':' {
		return false
	}
	for i, c := range s {
		if i == 2 {
			continue
		}
		if c < '0' || c > '9' {
			return false
		}
	}
	hour := (s[0]-'0')*10 + (s[1] - '0')
	min := (s[3]-'0')*10 + (s[4] - '0')
	return hour <= 23 && min <= 59
}

// checkDayEndsAt accepts only a "HH:MM" clock time.
func checkDayEndsAt(value json.RawMessage) error {
	var s string
	if json.Unmarshal(value, &s) != nil || !validDayEnds(s) {
		return invalid("day_ends_at must be a clock time such as \"22:30\"")
	}
	return nil
}

// DayEndsAt reads the person's "day ends at" time, or the default when
// nothing valid is stored.
func (d *DB) DayEndsAt(ctx context.Context) (string, error) {
	var s string
	if ok, err := d.Setting(ctx, "day_ends_at", &s); err != nil {
		return "", err
	} else if !ok {
		return dayEndsAtDefault, nil
	}
	if !validDayEnds(s) {
		return dayEndsAtDefault, nil
	}
	return s, nil
}

// enumSettings are settings that hold one of a few words.
//
//	dashboard_toolbar: where the dashboard's toolbar sits, "top" (the
//	default when missing) or "left".
var enumSettings = map[string][]string{
	"dashboard_toolbar":    {"top", "left"},
	"llm_provider":         {"", "custom", "fireworks"},
	"llm_reasoning_effort": {"", "default", "none", "low", "medium", "high", "xhigh", "max", "adaptive"},
}

// checkEnumSetting accepts only a JSON string that is one of the words.
func checkEnumSetting(key string, value json.RawMessage) error {
	var v *string
	if json.Unmarshal(value, &v) != nil || v == nil || !contains(enumSettings[key], *v) {
		return invalid("%s must be one of %s", key, strings.Join(enumSettings[key], ", "))
	}
	return nil
}
