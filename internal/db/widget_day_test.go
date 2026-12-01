package db

import (
	"context"
	"testing"
)

// A day widget saves only {"date": "today"} (or a date), its viz is always
// "day_plan", and it keeps its source.
func TestDayWidget(t *testing.T) {
	d := openTest(t)
	ctx := context.Background()
	all, _ := d.ListDashboards(ctx)
	dash := itoa(all[0].ID)
	f := func(s string) Fields { return fields(t, s) }

	w, err := d.CreateWidget(ctx, f(`{"dashboard_id":`+dash+`,"source":"day","title":"Today","query":{"date":"today"},"w":8,"h":7}`))
	if err != nil {
		t.Fatal(err)
	}
	if w.Source != SourceDay || w.Viz != VizDayPlan || string(w.Query) != `{"date":"today"}` {
		t.Fatalf("saved %+v", w)
	}
	// No date means today.
	w2, err := d.CreateWidget(ctx, f(`{"dashboard_id":`+dash+`,"source":"day","query":{},"w":8,"h":7}`))
	if err != nil {
		t.Fatal(err)
	}
	if w2.Source != SourceDay || w2.Viz != VizDayPlan {
		t.Fatalf("saved %+v", w2)
	}
	for _, bad := range []string{
		`{"dashboard_id":` + dash + `,"source":"day","query":{"date":"yesterday"}}`,
		`{"dashboard_id":` + dash + `,"source":"day","query":{"date":"2026-11-30"}}`,
		`{"dashboard_id":` + dash + `,"source":"day","query":{"date":"2026-13-40"}}`,
		`{"dashboard_id":` + dash + `,"source":"day","query":{"view_id":1}}`,
		`{"dashboard_id":` + dash + `,"source":"day","query":{"metric":"points"}}`,
		`{"dashboard_id":` + dash + `,"source":"day","viz":"bar","query":{"date":"today"}}`,
		// Neither a metric nor a view may be drawn as a day plan.
		`{"dashboard_id":` + dash + `,"viz":"day_plan","query":{"metric":"points"}}`,
		`{"dashboard_id":` + dash + `,"viz":"day_plan","query":{"view_id":1}}`,
	} {
		if _, err := d.CreateWidget(ctx, f(bad)); err == nil {
			t.Errorf("accepted %s", bad)
		}
	}
	// A patch is checked against the widget's own source.
	if _, err := d.PatchWidget(ctx, w.ID, f(`{"title":"My day","x":2,"y":1}`)); err != nil {
		t.Errorf("rename and move: %v", err)
	}
	if _, err := d.PatchWidget(ctx, w.ID, f(`{"source":"day","viz":"day_plan","query":{"date":"today"}}`)); err != nil {
		t.Errorf("same source again: %v", err)
	}
	for _, bad := range []string{
		`{"source":"metric","viz":"number","query":{"metric":"points","range":"today"}}`,
		`{"query":{"metric":"points","range":"today"}}`,
		`{"query":{"date":"yesterday"}}`,
		`{"viz":"number"}`,
	} {
		if _, err := d.PatchWidget(ctx, w.ID, f(bad)); err == nil {
			t.Errorf("patched with %s", bad)
		}
	}
	if _, err := d.WidgetQuery(ctx, w.ID); err == nil {
		t.Error("a day widget ran as a metric")
	}
}
