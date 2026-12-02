package db

import (
	"context"
	"database/sql"
)

// Bring forward (owner decision): only when the user asks, never by itself.
// The candidates are unfinished tasks (status not done or cancelled) planned
// on any earlier day and not already on the chosen day. Bringing one forward
// copies it onto the day; the earlier day keeps its line, so history is kept.

// BringForwardCandidate is one task that could be brought onto a day.
type BringForwardCandidate struct {
	TaskID    int64    `json:"task_id"`
	Title     string   `json:"title"`
	AreaID    int64    `json:"area_id"`
	EstimateH *float64 `json:"estimate_h"`
	LoggedH   float64  `json:"logged_h"` // all time
	FromDay   string   `json:"from_day"` // the latest earlier day it was planned on
	Days      int      `json:"days"`     // how many earlier days it was planned on
}

func (d *DB) BringForwardCandidates(ctx context.Context, day string) ([]BringForwardCandidate, error) {
	if !validDate(day) {
		return nil, invalid("date must be YYYY-MM-DD")
	}
	out := []BringForwardCandidate{}
	err := scanInto(ctx, d, `SELECT t.id, t.title, t.area_id, t.estimate_h,
		COALESCE((SELECT SUM(hours) FROM session WHERE deleted_at IS NULL AND task_id = t.id), 0),
		MAX(i.day), COUNT(DISTINCT i.day)
		FROM day_item i
		JOIN task t ON t.id = i.task_id AND t.deleted_at IS NULL
		JOIN status st ON st.id = t.status_id
		JOIN status_category c ON c.id = st.category_id
		WHERE i.deleted_at IS NULL AND i.day < ? AND c.behaviour NOT IN ('done', 'cancelled')
		  AND NOT EXISTS (SELECT 1 FROM day_item x WHERE x.deleted_at IS NULL AND x.task_id = t.id AND x.day = ?)
		GROUP BY t.id ORDER BY MAX(i.day) DESC, t.id`, func(r *sql.Rows) error {
		var c BringForwardCandidate
		if err := r.Scan(&c.TaskID, &c.Title, &c.AreaID, &c.EstimateH, &c.LoggedH, &c.FromDay, &c.Days); err != nil {
			return err
		}
		out = append(out, c)
		return nil
	}, day, day)
	return out, err
}

// BringForward adds the tasks to the day, in the order given, after what is
// already there. A task already on the day is skipped; a task that is not a
// candidate (never planned earlier, or finished) is refused. This copies:
// the earlier days keep their lines, so history is kept.
//
// MoveForward moves the tasks instead: the earlier days lose their lines and
// the day gains one line per task. Sessions are untouched either way (they are
// keyed by task and logged-for date, not by plan line), so logged hours stay
// in Sessions. A move carries the latest earlier line's own title and planned
// minutes with it; a copy starts with empty planned minutes for the new day.
func (d *DB) BringForward(ctx context.Context, day string, taskIDs []int64) (*Day, error) {
	cands, err := d.BringForwardCandidates(ctx, day)
	if err != nil {
		return nil, err
	}
	ok := map[int64]bool{}
	for _, c := range cands {
		ok[c.TaskID] = true
	}
	for _, id := range taskIDs {
		if _, onDay := plannedItemOn(ctx, d, day, id); onDay {
			continue
		}
		if !ok[id] {
			return nil, invalid("task %d cannot be brought forward: it was not planned on an earlier day, or it is finished", id)
		}
	}
	// All the lines go in together, or none do.
	tx, err := d.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	now := Now()
	for _, id := range taskIDs {
		if _, onDay := plannedItemOn(ctx, tx, day, id); onDay {
			continue
		}
		pos, err := nextPosition(ctx, tx, day)
		if err != nil {
			return nil, err
		}
		// The line's own name comes along if the most recent earlier line had one;
		// planned minutes start empty (a new day, a new plan).
		var title sql.NullString
		err = tx.QueryRowContext(ctx, `SELECT NULLIF(title, '') FROM day_item WHERE task_id = ? AND day < ? AND deleted_at IS NULL
			ORDER BY day DESC, id DESC LIMIT 1`, id, day).Scan(&title)
		if err != nil && err != sql.ErrNoRows {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO day_item (day, kind, task_id, title, position, created_at, updated_at) VALUES (?, 'task', ?, ?, ?, ?, ?)`,
			day, id, title, pos, now, now); err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return d.GetDay(ctx, day)
}

// MoveForward moves unfinished tasks planned on earlier days onto the day.
// Like BringForward it only runs when asked, skips tasks already on the day,
// and refuses tasks that are not candidates (re-checked inside the move's own
// transaction). Unlike BringForward it removes every line before the target
// for each moved task and adds one line on the target carrying the latest
// earlier line's own title and planned minutes. A line on a later day stays
// where it is; the moved line starts unticked however the earlier one was.
// Sessions are not touched.
func (d *DB) MoveForward(ctx context.Context, day string, taskIDs []int64) (*Day, error) {
	cands, err := d.BringForwardCandidates(ctx, day)
	if err != nil {
		return nil, err
	}
	ok := map[int64]bool{}
	for _, c := range cands {
		ok[c.TaskID] = true
	}
	toMove := make([]int64, 0, len(taskIDs))
	for _, id := range taskIDs {
		if _, onDay := plannedItemOn(ctx, d, day, id); onDay {
			continue
		}
		if !ok[id] {
			return nil, invalid("task %d cannot be moved forward: it was not planned on an earlier day, or it is finished", id)
		}
		toMove = append(toMove, id)
	}
	// All the lines move together, or none do.
	tx, err := d.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()
	now := Now()
	for _, id := range toMove {
		if _, onDay := plannedItemOn(ctx, tx, day, id); onDay {
			continue
		}
		// Re-checked inside the move's own transaction, so a task finished,
		// deleted or unplanned after the first check is refused, not moved.
		var behaviour sql.NullString
		err = tx.QueryRowContext(ctx, `SELECT c.behaviour FROM task t
			JOIN status st ON st.id = t.status_id
			JOIN status_category c ON c.id = st.category_id
			WHERE t.id = ? AND t.deleted_at IS NULL`, id).Scan(&behaviour)
		if err != nil || !behaviour.Valid || behaviour.String == "done" || behaviour.String == "cancelled" {
			if err != nil && err != sql.ErrNoRows {
				return nil, err
			}
			return nil, invalid("task %d cannot be moved forward: it was not planned on an earlier day, or it is finished", id)
		}
		var earlier int
		if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM day_item WHERE task_id = ? AND day < ? AND deleted_at IS NULL`, id, day).Scan(&earlier); err != nil {
			return nil, err
		}
		if earlier == 0 {
			return nil, invalid("task %d cannot be moved forward: it was not planned on an earlier day, or it is finished", id)
		}
		pos, err := nextPosition(ctx, tx, day)
		if err != nil {
			return nil, err
		}
		// The latest earlier line's own title and planned minutes move with it.
		var title sql.NullString
		var plannedMin sql.NullInt64
		err = tx.QueryRowContext(ctx, `SELECT title, planned_min FROM day_item WHERE task_id = ? AND day < ? AND deleted_at IS NULL
			ORDER BY day DESC, id DESC LIMIT 1`, id, day).Scan(&title, &plannedMin)
		if err != nil && err != sql.ErrNoRows {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, `UPDATE day_item SET deleted_at = ?, updated_at = ? WHERE task_id = ? AND day < ? AND deleted_at IS NULL`,
			now, now, id, day); err != nil {
			return nil, err
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO day_item (day, kind, task_id, title, planned_min, position, created_at, updated_at) VALUES (?, 'task', ?, ?, ?, ?, ?, ?)`,
			day, id, title, plannedMin, pos, now, now); err != nil {
			return nil, err
		}
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return d.GetDay(ctx, day)
}
