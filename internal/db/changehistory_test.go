package db

import (
	"context"
	"testing"
	"time"
)

// The history trims itself: rows older than 180 days go when it next trims
// (every 100th insert).
func TestChangeHistoryTrimsOldRows(t *testing.T) {
	d := openTest(t)
	ctx := context.Background()
	fakeClock(t, time.Date(2026, 12, 2, 10, 0, 0, 0, time.UTC))
	old := ChangeEntry{At: "2026-05-01T00:00:00.000000000Z", Source: "web", Method: "POST", Path: "/api/tasks", Status: 200}
	if err := d.RecordChange(ctx, old); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < changeTrimEvery-2; i++ {
		if err := d.RecordChange(ctx, ChangeEntry{Source: "web", Method: "PATCH", Path: "/api/tasks/1", Status: 200}); err != nil {
			t.Fatal(err)
		}
	}
	if page, _ := d.ChangeHistory(ctx, "", 0, 1); page.Total != changeTrimEvery-1 {
		t.Fatalf("before trimming: %d rows", page.Total)
	}
	if err := d.RecordChange(ctx, ChangeEntry{Source: "mcp:Helper", Method: "DELETE", Path: "/api/tasks/1", Status: 404}); err != nil {
		t.Fatal(err)
	}
	page, err := d.ChangeHistory(ctx, "", 0, 500)
	if err != nil {
		t.Fatal(err)
	}
	if page.Total != changeTrimEvery-1 || page.Items[len(page.Items)-1].At == old.At {
		t.Errorf("after trimming: %d rows, oldest %s", page.Total, page.Items[len(page.Items)-1].At)
	}
	if page.Items[0].Source != "mcp:Helper" || page.Items[0].Status != 404 || page.Items[0].At != "2026-12-02T10:00:00.000000000Z" {
		t.Errorf("newest: %+v", page.Items[0])
	}
}
