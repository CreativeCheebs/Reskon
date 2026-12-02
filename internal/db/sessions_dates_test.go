package db

import (
	"context"
	"errors"
	"fmt"
	"testing"
	"time"
)

// inUTC fixes the clock at 2 Dec 2026, 10:00 UTC, for a person in UTC.
func inUTC(t *testing.T) (*DB, context.Context) {
	t.Helper()
	d := openTest(t)
	ctx := context.Background()
	fakeClock(t, time.Date(2026, 12, 2, 10, 0, 0, 0, time.UTC))
	if err := d.PutSetting(ctx, "time_zone", []byte(`"UTC"`)); err != nil {
		t.Fatal(err)
	}
	return d, ctx
}

func wantFutureRefusal(t *testing.T, err error, day, today string) {
	t.Helper()
	var inv *InvalidError
	want := fmt.Sprintf("This session is dated %s, after today (%s in your time zone). Time can only be logged for today or earlier.", day, today)
	if !errors.As(err, &inv) || inv.Msg != want {
		t.Errorf("got %v, want the refusal %q", err, want)
	}
}

func TestCreateRefusesASessionDatedAfterToday(t *testing.T) {
	d, ctx := inUTC(t)
	if _, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-12-02","energy_type_id":1}`)); err != nil {
		t.Errorf("today: %v", err)
	}
	if _, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-11-02","energy_type_id":1}`)); err != nil {
		t.Errorf("a month ago: %v", err)
	}
	_, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-12-04","energy_type_id":1}`))
	wantFutureRefusal(t, err, "2026-12-04", "2026-12-02")
	if n := count(t, d, "session"); n != 2 {
		t.Errorf("%d sessions, want 2", n)
	}
}

// "Today" is the person's own: at 20:00 UTC it is already 3 Dec in Kiritimati (UTC+14).
func TestTodayFollowsThePersonsTimeZone(t *testing.T) {
	d, ctx := inUTC(t)
	fakeClock(t, time.Date(2026, 12, 2, 20, 0, 0, 0, time.UTC))
	if err := d.PutSetting(ctx, "time_zone", []byte(`"Pacific/Kiritimati"`)); err != nil {
		t.Fatal(err)
	}
	if _, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-12-03","energy_type_id":1}`)); err != nil {
		t.Errorf("3 Dec in Kiritimati: %v", err)
	}
	_, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-12-04","energy_type_id":1}`))
	wantFutureRefusal(t, err, "2026-12-04", "2026-12-03")
}

// A wrongly dated old session (from an import, or saved before the rule)
// can still be edited and deleted; only moving a date into the future is refused.
func TestEditChecksOnlyANewDate(t *testing.T) {
	d, ctx := inUTC(t)
	s, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-12-01","energy_type_id":1}`))
	if err != nil {
		t.Fatal(err)
	}
	_, err = d.PatchSession(ctx, s.ID, fields(t, `{"logged_for":"2026-12-03"}`))
	wantFutureRefusal(t, err, "2026-12-03", "2026-12-02")

	if _, err := d.ExecContext(ctx, `UPDATE session SET logged_for = '2026-12-09' WHERE id = ?`, s.ID); err != nil {
		t.Fatal(err)
	}
	// The web sends the date back with every edit.
	if got, err := d.PatchSession(ctx, s.ID, fields(t, `{"logged_for":"2026-12-09","note":"wrong date"}`)); err != nil || *got.Note != "wrong date" {
		t.Errorf("editing the note of a future-dated session: %+v %v", got, err)
	}
	if got, err := d.PatchSession(ctx, s.ID, fields(t, `{"logged_for":"2026-11-30"}`)); err != nil || got.LoggedFor != "2026-11-30" {
		t.Errorf("moving it back to the past: %+v %v", got, err)
	}
	if _, err := d.ExecContext(ctx, `UPDATE session SET logged_for = '2026-12-09' WHERE id = ?`, s.ID); err != nil {
		t.Fatal(err)
	}
	if err := d.DeleteSession(ctx, s.ID); err != nil {
		t.Errorf("deleting a future-dated session: %v", err)
	}
}

func TestBulkRefusesADateAfterToday(t *testing.T) {
	d, ctx := inUTC(t)
	s, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2026-12-01","energy_type_id":1}`))
	if err != nil {
		t.Fatal(err)
	}
	_, err = d.BulkSessions(ctx, []int64{s.ID}, fields(t, `{"logged_for":"2026-12-05"}`), false, nil)
	wantFutureRefusal(t, err, "2026-12-05", "2026-12-02")
	if got, _ := d.GetSession(ctx, s.ID); got.LoggedFor != "2026-12-01" {
		t.Errorf("date changed to %s", got.LoggedFor)
	}
	if _, err := d.BulkSessions(ctx, []int64{s.ID}, fields(t, `{"logged_for":"2026-12-02"}`), false, nil); err != nil {
		t.Errorf("moving to today: %v", err)
	}
}

// A timer for a future day is not started (its time could never be saved),
// and a timer's draft moved to a future date is refused without retiring the timer.
// With no time zone set, "today" is the server's, and the message says so.
func TestFutureRefusalSaysWhenTheZoneIsNotSet(t *testing.T) {
	d := openTest(t)
	ctx := context.Background()
	fakeClock(t, time.Date(2026, 12, 2, 12, 0, 0, 0, time.UTC))
	today := d.Now(ctx).Format(dateFmt)
	_, err := d.CreateSession(ctx, fields(t, `{"hours":1,"logged_for":"2027-01-05","energy_type_id":1}`))
	var inv *InvalidError
	want := "This session is dated 2027-01-05, after today (" + today + ", server time — your time zone has not been set). Time can only be logged for today or earlier."
	if !errors.As(err, &inv) || inv.Msg != want {
		t.Errorf("got %v, want %q", err, want)
	}
}

func TestTimersAndFutureDates(t *testing.T) {
	d, ctx := inUTC(t)
	a := mustArea(t, d, "Home", "HM")
	tk := mustTask(t, d, a.ID, "Write")
	_, err := d.StartTimer(ctx, fields(t, fmt.Sprintf(`{"day":"2026-12-03","task_id":%d}`, tk.ID)))
	wantFutureRefusal(t, err, "2026-12-03", "2026-12-02")

	tm := startOn(t, d, fmt.Sprintf(`{"day":"2026-12-02","task_id":%d}`, tk.ID))
	if _, err := d.StopTimer(ctx, tm.ID); err != nil {
		t.Fatal(err)
	}
	_, err = d.CreateSession(ctx, fields(t, fmt.Sprintf(`{"task_id":%d,"hours":0.5,"logged_for":"2026-12-03","timer_id":%d}`, tk.ID, tm.ID)))
	wantFutureRefusal(t, err, "2026-12-03", "2026-12-02")
	if list, _ := d.ListTimers(ctx); len(list.Timers) != 1 || !list.Timers[0].Stopped {
		t.Errorf("the timer was retired by a refused save: %+v", list.Timers)
	}
	if _, err := d.CreateSession(ctx, fields(t, fmt.Sprintf(`{"task_id":%d,"hours":0.5,"logged_for":"2026-12-02","timer_id":%d}`, tk.ID, tm.ID))); err != nil {
		t.Errorf("saving the draft for today: %v", err)
	}
}
