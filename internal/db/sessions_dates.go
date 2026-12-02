package db

import "context"

// Time can only be logged for today or earlier (SPEC.md 6.1): a session
// dated after today, in the person's own time zone, is refused. This covers
// the app, MCP and the phone's own core. Sync and the Jira import do not
// come through here: they copy what was already saved elsewhere.

// todayIs is the person's date now, YYYY-MM-DD, and whether it is in a time
// zone they set (zoned) or in the server's own (no time zone set yet).
type todayIs struct {
	day   string
	zoned bool
}

// today is the person's date now.
func (d *DB) today(ctx context.Context) todayIs {
	var name string
	ok, err := d.Setting(ctx, "time_zone", &name)
	return todayIs{day: d.Now(ctx).Format(dateFmt), zoned: ok && err == nil && name != "" && d.Location(ctx).String() == name}
}

// notAfterToday refuses a session date later than today.
func notAfterToday(day string, today todayIs) error {
	if day <= today.day { // both YYYY-MM-DD, so they compare as text
		return nil
	}
	where := " in your time zone"
	if !today.zoned {
		where = ", server time — your time zone has not been set"
	}
	return invalid("This session is dated %s, after today (%s%s). Time can only be logged for today or earlier.", day, today.day, where)
}
