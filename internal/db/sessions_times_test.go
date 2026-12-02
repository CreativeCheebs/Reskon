package db

import (
	"context"
	"errors"
	"fmt"
	"testing"
)

// timedSession logs a session with a start and an end, in a database whose
// person lives in UTC (so the expected stamps read plainly).
func timedSession(t *testing.T, day, start, end string) (*DB, *Session) {
	t.Helper()
	d := openTest(t)
	ctx := context.Background()
	if err := d.PutSetting(ctx, "time_zone", []byte(`"UTC"`)); err != nil {
		t.Fatal(err)
	}
	s, err := d.CreateSession(ctx, fields(t, fmt.Sprintf(
		`{"hours":3.5,"logged_for":%q,"started_at":%q,"ended_at":%q,"energy_type_id":1}`, day, start, end)))
	if err != nil {
		t.Fatal(err)
	}
	return d, s
}

func wantTimes(t *testing.T, s *Session, day, start, end string) {
	t.Helper()
	str := func(p *string) string {
		if p == nil {
			return "<none>"
		}
		return *p
	}
	if s.LoggedFor != day || !sameTime(storedTime(s.StartedAt), storedTime(&start)) || !sameTime(storedTime(s.EndedAt), storedTime(&end)) {
		t.Errorf("got %s %s..%s, want %s %s..%s", s.LoggedFor, str(s.StartedAt), str(s.EndedAt), day, start, end)
	}
}

// Session 1079: the web form moved the date (and with it the start) two
// days back but sent no end, so the end stayed on the old day.
func TestEditMovingTheStartMovesTheEnd(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	got, err := d.PatchSession(context.Background(), s.ID, fields(t,
		`{"logged_for":"2026-11-30","started_at":"2026-11-30T09:30:00.000Z","note":"moved"}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-11-30", "2026-11-30T09:30:00Z", "2026-11-30T13:00:00Z")
}

// Sending the stored end back unchanged (in another spelling) still lets it follow.
func TestEditWithTheOldEndSentBackStillMovesIt(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	got, err := d.PatchSession(context.Background(), s.ID, fields(t,
		`{"started_at":"2026-12-02T10:00:00Z","ended_at":"2026-12-02T13:00:00.000+00:00"}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-12-02", "2026-12-02T10:00:00Z", "2026-12-02T13:30:00Z")
}

// A new end sent with the new start is kept as sent.
func TestEditWithANewEndKeepsIt(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	got, err := d.PatchSession(context.Background(), s.ID, fields(t,
		`{"started_at":"2026-12-02T10:00:00Z","ended_at":"2026-12-02T11:00:00Z"}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-12-02", "2026-12-02T10:00:00Z", "2026-12-02T11:00:00Z")
}

// The phone, when only the day changes, sends the old start and end as they
// were: both move to the new day.
func TestEditChangingOnlyTheDateMovesStartAndEnd(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	got, err := d.PatchSession(context.Background(), s.ID, fields(t,
		`{"logged_for":"2026-11-30","started_at":"2026-12-02T09:30:00Z","ended_at":"2026-12-02T13:00:00Z"}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-11-30", "2026-11-30T09:30:00Z", "2026-11-30T13:00:00Z")

	// The same with neither sent.
	got, err = d.PatchSession(context.Background(), s.ID, fields(t, `{"logged_for":"2026-11-29"}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-11-29", "2026-11-29T09:30:00Z", "2026-11-29T13:00:00Z")
}

// An end with no start (an import, say): setting a start moves the end by
// the days the date moved, or clears it if it would still be before the start.
func TestEditSettingAStartWhereThereWasNone(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	ctx := context.Background()
	if _, err := d.ExecContext(ctx, `UPDATE session SET started_at = NULL WHERE id = ?`, s.ID); err != nil {
		t.Fatal(err)
	}
	got, err := d.PatchSession(ctx, s.ID, fields(t, `{"logged_for":"2026-11-30","started_at":"2026-11-30T10:00:00Z"}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-11-30", "2026-11-30T10:00:00Z", "2026-11-30T13:00:00Z")

	// Same date, the start sent on another day than the end: the end follows to the start's day.
	if _, err := d.ExecContext(ctx, `UPDATE session SET started_at = NULL WHERE id = ?`, s.ID); err != nil {
		t.Fatal(err)
	}
	got, err = d.PatchSession(ctx, s.ID, fields(t, `{"started_at":"2026-11-28T09:00:00Z"}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-11-30", "2026-11-28T09:00:00Z", "2026-11-28T13:00:00Z")

	// A start after where the end would land: the end is cleared.
	if _, err := d.ExecContext(ctx, `UPDATE session SET started_at = NULL WHERE id = ?`, s.ID); err != nil {
		t.Fatal(err)
	}
	got, err = d.PatchSession(ctx, s.ID, fields(t, `{"started_at":"2026-11-28T15:00:00Z"}`))
	if err != nil {
		t.Fatal(err)
	}
	if got.EndedAt != nil || got.StartedAt == nil {
		t.Errorf("start %v, end %v: want the end cleared", got.StartedAt, got.EndedAt)
	}
}

func TestEditClearingTheStartClearsTheEnd(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	got, err := d.PatchSession(context.Background(), s.ID, fields(t, `{"started_at":null}`))
	if err != nil {
		t.Fatal(err)
	}
	if got.StartedAt != nil || got.EndedAt != nil {
		t.Errorf("start %v, end %v: want both cleared", got.StartedAt, got.EndedAt)
	}
}

// An edit that leaves the times alone leaves them alone.
func TestEditLeavingTheStartLeavesTheEnd(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	got, err := d.PatchSession(context.Background(), s.ID, fields(t,
		`{"logged_for":"2026-12-02","started_at":"2026-12-02T09:30:00.000Z","hours":2}`))
	if err != nil {
		t.Fatal(err)
	}
	wantTimes(t, got, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
}

// The end before the start is refused, judged on the values after the edit.
func TestEditRefusesAnEndBeforeTheStart(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	var inv *InvalidError
	_, err := d.PatchSession(context.Background(), s.ID, fields(t, `{"ended_at":"2026-12-02T09:00:00Z"}`))
	if !errors.As(err, &inv) {
		t.Errorf("an end before the stored start: %v, want refused", err)
	}
	_, err = d.PatchSession(context.Background(), s.ID, fields(t,
		`{"started_at":"2026-12-02T14:00:00Z","ended_at":"2026-12-02T13:30:00Z"}`))
	if !errors.As(err, &inv) {
		t.Errorf("a new end before the new start: %v, want refused", err)
	}
}

// Moving sessions to another date in bulk moves their times too.
func TestBulkDateMoveMovesTimes(t *testing.T) {
	d, s := timedSession(t, "2026-12-02", "2026-12-02T09:30:00Z", "2026-12-02T13:00:00Z")
	ctx := context.Background()
	plain, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-12-01","energy_type_id":1}`))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := d.BulkSessions(ctx, []int64{s.ID, plain.ID}, fields(t, `{"logged_for":"2026-11-28"}`), false, nil); err != nil {
		t.Fatal(err)
	}
	got, _ := d.GetSession(ctx, s.ID)
	wantTimes(t, got, "2026-11-28", "2026-11-28T09:30:00Z", "2026-11-28T13:00:00Z")
	if p, _ := d.GetSession(ctx, plain.ID); p.LoggedFor != "2026-11-28" || p.StartedAt != nil || p.EndedAt != nil {
		t.Errorf("a session without times: %+v", p)
	}
}
