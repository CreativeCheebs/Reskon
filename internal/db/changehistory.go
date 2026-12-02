package db

import "context"

// Change history (SPEC.md 12, 15.2): one row per write request, written by
// the HTTP layer. It is this device's own record and is never synced.

// ChangeEntry is one recorded request.
type ChangeEntry struct {
	ID      int64  `json:"id"`
	At      string `json:"at"`
	Source  string `json:"source"`
	Method  string `json:"method"`
	Path    string `json:"path"`
	Status  int    `json:"status"`
	Summary string `json:"summary"`
}

// ChangePage is one page of the history, newest first.
type ChangePage struct {
	Items   []ChangeEntry `json:"items"`
	Total   int           `json:"total"`   // rows matching the filter
	Sources []string      `json:"sources"` // every source in the history, for the filter
}

// How much history is kept: the newest changeKeep rows, none older than
// changeDays days. Trimming runs every changeTrimEvery inserts.
const (
	changeKeep      = 20000
	changeDays      = 180
	changeTrimEvery = 100
)

// RecordChange adds one entry; At is filled in when empty.
func (d *DB) RecordChange(ctx context.Context, e ChangeEntry) error {
	if e.At == "" {
		e.At = FormatTime(timeNow())
	}
	res, err := d.ExecContext(ctx, `INSERT INTO change_history (at, source, method, path, status, summary) VALUES (?, ?, ?, ?, ?, ?)`,
		e.At, e.Source, e.Method, e.Path, e.Status, e.Summary)
	if err != nil {
		return err
	}
	id, err := res.LastInsertId()
	if err != nil || id%changeTrimEvery != 0 {
		return err
	}
	_, err = d.ExecContext(ctx, `DELETE FROM change_history WHERE id <= ? OR at < ?`,
		id-changeKeep, FormatTime(timeNow().AddDate(0, 0, -changeDays)))
	return err
}

// ChangeHistory is a page of entries, newest first; source "" means all.
func (d *DB) ChangeHistory(ctx context.Context, source string, offset, limit int) (*ChangePage, error) {
	if limit < 1 || limit > 200 {
		limit = 50
	}
	if offset < 0 {
		offset = 0
	}
	where, args := "", []any{}
	if source != "" {
		where, args = " WHERE source = ?", append(args, source)
	}
	page := &ChangePage{Items: []ChangeEntry{}, Sources: []string{}}
	if err := d.QueryRowContext(ctx, `SELECT COUNT(*) FROM change_history`+where, args...).Scan(&page.Total); err != nil {
		return nil, err
	}
	rows, err := d.QueryContext(ctx, `SELECT id, at, source, method, path, status, summary FROM change_history`+where+
		` ORDER BY id DESC LIMIT ? OFFSET ?`, append(args, limit, offset)...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var e ChangeEntry
		if err := rows.Scan(&e.ID, &e.At, &e.Source, &e.Method, &e.Path, &e.Status, &e.Summary); err != nil {
			return nil, err
		}
		page.Items = append(page.Items, e)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	src, err := d.QueryContext(ctx, `SELECT DISTINCT source FROM change_history ORDER BY source`)
	if err != nil {
		return nil, err
	}
	defer src.Close()
	for src.Next() {
		var s string
		if err := src.Scan(&s); err != nil {
			return nil, err
		}
		page.Sources = append(page.Sources, s)
	}
	return page, src.Err()
}
