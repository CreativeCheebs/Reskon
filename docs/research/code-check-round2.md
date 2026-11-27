# Code check, round 2 (2026-11-27)

Read-only check of the current code for the owner's new topics. Line numbers may drift (another agent is editing).

## Short answers
1. **Widgets:** bar, line, cumulative, split_bar, share_bar, combo, number, list, table, bands, pie, small_multiples (+ board, states, page, journal sources). 11 live metrics. Points/hours/sessions/tasks can be filtered by area or split one series per area. No "one widget per area" template.
2. **Areas:** tasks, sessions and planner lines hang off an area. Per-area per-day points/hours already possible (group=day, split=area). Points stored at log time, so history is reliable.
3. **Epics:** progress is a snapshot only (done/count, estimate, logged). No history, no burn-up. Epics are excluded from task metrics. The status-transition log could feed a burn-up later.
4. **Planned vs unplanned:** the Day Planner knows (day_item, session.day_item_id, unplannedLogged per day) but no metric reads it, so it cannot be charted yet.
5. **Pace / on track:** pace chip = remaining estimate / days left. It says "what rate finishes in time", not "on track / N days behind". No baseline.
6. **Reminders:** none. No push, email, browser notifications, Android notifications or alarms. Snooze wake, stalled and overdue are visual only.
7. **Calendar:** none. GET /api/days exists (planned/available minutes per day) but nothing in web or phone calls it. No iCal/CalDAV.
8. **Android:** no home-screen widget. Tabs: Planner, Board, Sessions, Inbox, More; many sub-screens incl. dashboards and states.

## Detail (file refs)
- Viz registry web/src/dashboard/viz/registry.tsx:34-52; server allowlist internal/db/metrics.go:146; sources internal/db/dashboards.go:174.
- Metrics: metrics_sessions.go:20/30/40/49, metrics_tasks.go:17/25/33/40, metrics_states.go:16, metrics_plan.go:16/23 (drift hidden, :30-37). Area filter metrics_sessions.go:132-137, metrics_tasks.go:16. Plan metrics have no area dimension.
- Area table 001_init.sql:56-64.
- Epic totals internal/db/epics.go:77-126; derive.go:264-309. No epic history table.
- day_item 023_day_planner.sql:11-17,30; dayitems_unplanned.go:9-43.
- Pace derive.go:122-148; chip web/src/task/TimeBar.tsx:71-115; stalled derive.go:297.
- Notifications: web/src/theme/feedback.tsx (in-app toasts only); AndroidManifest.xml asks only INTERNET, CAMERA.
- /api/days internal/api/dayplanner.go:16,74-80; MCP list_day_summaries mcp_catalog.go:149.
- Android routes MainActivity.kt:222-263; manifest :14-37.
