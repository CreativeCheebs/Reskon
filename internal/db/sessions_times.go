package db

import (
	"context"
	"database/sql"
	"encoding/json"
	"time"
)

// A session's end time follows its start (SPEC.md 6.1). An edit compares
// what it sends with the stored row, as instants, never as text: the web,
// the phone and imports write the same moment in different ways.
//
//   - The start moves and the end is left out or sent unchanged: the end
//     moves by the same amount, so the session keeps its length.
//   - The start is cleared: the end is cleared too (unless a new end is sent).
//   - A start is set where there was none, with an end stored: the end moves
//     by the days the date moved (or to the new start's day), and is
//     cleared if it would still be before the start.
//   - The date changes and the start does not (left out or sent unchanged):
//     the start and the end move by the same number of days, in the
//     person's time zone, so they stay on the session's day.
//
// followStart rewrites f's started_at and ended_at to say so. It reports
// whether it changed anything.
func followStart(cur *Session, f Fields, loc *time.Location) bool {
	oldStart, oldEnd := storedTime(cur.StartedAt), storedTime(cur.EndedAt)
	endKept := true // the end is left out or sent as it is stored
	if raw, ok := f["ended_at"]; ok {
		endKept = sameTime(sentTime(raw), oldEnd)
	}
	raw, startSent := f["started_at"]
	newStart := sentTime(raw)
	startMoved := startSent && !sameTime(newStart, oldStart)

	switch {
	case startMoved && newStart == nil:
		if endKept && oldEnd != nil {
			f["ended_at"] = json.RawMessage("null")
			return true
		}
	case startMoved && oldStart != nil:
		if endKept && oldEnd != nil {
			f["ended_at"], _ = json.Marshal(FormatTime(oldEnd.Add(newStart.Sub(*oldStart))))
			return true
		}
	case startMoved && oldEnd != nil && endKept:
		// A start set where there was none: the end moves by the days the
		// date moved (else by the days from the end's day to the new start's),
		// and is cleared if it would still end before the start.
		days := 0
		if day, ok, _ := f.stringField("logged_for"); ok && day != cur.LoggedFor && validDate(cur.LoggedFor) {
			days = daysBetween(cur.LoggedFor, day)
		} else {
			days = daysBetween(oldEnd.In(loc).Format(dateFmt), newStart.In(loc).Format(dateFmt))
		}
		end := oldEnd.In(loc).AddDate(0, 0, days)
		if end.Before(*newStart) {
			f["ended_at"] = json.RawMessage("null")
		} else {
			f["ended_at"], _ = json.Marshal(FormatTime(end))
		}
		return true
	case !startMoved:
		day, ok, _ := f.stringField("logged_for")
		if !ok || day == cur.LoggedFor || !validDate(cur.LoggedFor) || (oldStart == nil && oldEnd == nil) {
			return false
		}
		days := daysBetween(cur.LoggedFor, day) // metrics_run.go; both dates are checked valid
		if days == 0 {
			return false
		}
		changed := false
		if oldStart != nil {
			f["started_at"], _ = json.Marshal(FormatTime(oldStart.In(loc).AddDate(0, 0, days)))
			changed = true
		}
		if endKept && oldEnd != nil {
			f["ended_at"], _ = json.Marshal(FormatTime(oldEnd.In(loc).AddDate(0, 0, days)))
			changed = true
		}
		return changed
	}
	return false
}

// storedTime reads a stored timestamp; nil when there is none or it can't be read.
func storedTime(s *string) *time.Time {
	if s == nil || *s == "" {
		return nil
	}
	t, err := ParseTime(*s)
	if err != nil {
		return nil
	}
	return &t
}

// sentTime reads a timestamp from a patch; null, "" and junk are nil.
func sentTime(raw json.RawMessage) *time.Time {
	var s string
	if raw == nil || isNull(raw) || json.Unmarshal(raw, &s) != nil {
		return nil
	}
	return storedTime(&s)
}

func sameTime(a, b *time.Time) bool {
	if a == nil || b == nil {
		return a == nil && b == nil
	}
	return a.Equal(*b)
}

// timedSessions reads the sessions (of the id list in) that have a start or
// an end, with only what followStart needs: id, date, start and end.
func timedSessions(ctx context.Context, tx *sql.Tx, in string, args []any) ([]*Session, error) {
	rows, err := tx.QueryContext(ctx, `SELECT id, logged_for, started_at, ended_at FROM session
		WHERE (started_at IS NOT NULL OR ended_at IS NOT NULL) AND `+in, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []*Session
	for rows.Next() {
		var s Session
		if err := rows.Scan(&s.ID, &s.LoggedFor, &s.StartedAt, &s.EndedAt); err != nil {
			return nil, err
		}
		out = append(out, &s)
	}
	return out, rows.Err()
}
