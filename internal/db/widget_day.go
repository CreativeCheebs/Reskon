package db

import (
	"bytes"
	"encoding/json"
)

// Today widgets (source "day"): the day planner for today, fully editable on
// the dashboard. The query only says which day, e.g. {"date": "today"}; the
// widget never carries a filter. The client reads the day the way the Day
// screen does (GET /api/day/:date) and writes through the same day-item,
// timer and session calls, so the card and the Day screen always agree. The
// widget draws itself (viz "day_plan"), like a board or journal: no metric
// can be drawn as one.

// SourceDay is the source of a Today widget.
const SourceDay = "day"

// VizDayPlan is the viz of every Today widget. It is not one of
// WidgetVizzes or AppDataVizzes, so no metric or app data can be drawn as a
// day plan.
const VizDayPlan = "day_plan"

// DayQuery is a Today widget's query. It is always today: fixing a widget
// to a past day would show a stale plan under a "Today" title.
type DayQuery struct {
	Date string `json:"date,omitempty"`
}

// ParseDayQuery reads a Today widget's query. Only "date" is allowed, so a
// metric query cannot pass for one, and only "today" (or no date) is a date.
func ParseDayQuery(raw json.RawMessage) (DayQuery, error) {
	var q DayQuery
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&q); err != nil {
		return q, invalid(`a day widget's query is {"date": "today"}`)
	}
	if q.Date != "" && q.Date != "today" {
		return q, invalid(`a day widget's date is "today"`)
	}
	return q, nil
}
