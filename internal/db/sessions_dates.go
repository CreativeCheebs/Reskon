package db

import "context"

// Time can only be logged for today or earlier (SPEC.md 6.1): a session
// dated after today, in the person's own time zone, is refused. This covers
// the app, MCP and the phone's own core. Sync and the Jira import do not
// come through here: they copy what was already saved elsewhere.

// today is the person's date now, YYYY-MM-DD.
func (d *DB) today(ctx context.Context) string {
	return d.Now(ctx).Format(dateFmt)
}

// notAfterToday refuses a session date later than today.
func notAfterToday(day, today string) error {
	if day > today { // both YYYY-MM-DD, so they compare as text
		return invalid("This session is dated %s, after today (%s in your time zone). Time can only be logged for today or earlier.", day, today)
	}
	return nil
}
