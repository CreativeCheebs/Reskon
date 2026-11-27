# Reskon current-state audit — ADHD coverage (Role 3)

Sources read in full: `SPEC.md`, `docs/decisions.md`, `docs/next-phase.md`, `AGENTS.md`.
Code inspected: `web/src/dashboard/` (+ `viz/registry.tsx`), `web/src/day/`,
`internal/db/metrics*.go`, `dashboards.go`, `day*.go`, `states.go`, session/day code,
and a repo-wide search for `calendar`, `remind*`, `notificat*`, `alert_after`, `stalled`.
No web research in this role. Line refs are to SPEC unless named otherwise.

ADHD pains used as lenses: time blindness, working memory, executive dysfunction
(starting / deciding / sequencing), confidence / invisible effort, hyperfocus,
admin pile-up.

---

## 1. What already covers ADHD well

### Time blindness — externalised time, everywhere derived, never stored
- Derived on read in `internal/db/derive.go` (SPEC 4.5): created age, started age,
  first/last started, completed, time-in-status. Cards show time-in-status and due
  chips; a status can set `alert_after_days` → stalled red edge (4.3, `derive.go:297`).
- Due-date pace worked out server-side: "≈ 2h 15m/day by Tue" / "3h to do today"
  chip on the card, overdue chip in amber (4.6). Estimate vs logged progress bar
  that goes honestly past 100% in red (4.7).
- Day Planner (`dayplan.go`, `dayitems*.go`, SPEC 8.3): per-day planned minutes
  set by hand, logged that day, all-time logged/estimate, weekday `planner_available`
  minutes, free time = available − reserved − unplanned logged, `over` flag.
  Timers are wall-clock rows (`timer` table) that survive app close/restart, stop
  into a reviewable session draft, never silently lost.
- Sessions have optional start time; day totals per energy type from server (6.4);
  journal/copy-as-Markdown renders times in the user's time zone (6.4, 10.1).
- Cycle time and time-in-status metrics from the append-only transition log
  (4.4, 10.3) — "how long things actually take" is answerable.

### Working memory — capture first, decide later
- Quick capture is explicitly "the most important screen" (7.1): one line,
  Ctrl/⌘+K, AI parses to task/session, nothing saved until confirmed, capture
  *never writes* and never fails when the LLM is down (5 s fallback to plain form).
  Suggestions from past capture lines + open task titles from two letters.
- Inbox (7.2): Ctrl/⌘+I drops a bare line; Process opens capture with it; the line
  leaves only when the result is saved.
- Externalised queues instead of head-holding: Snoozed / Blocked / Incomplete
  buttons appear only when non-empty (4.12, 4.13, 5.3); subtasks as checklist on
  parent (4.10); snooze menu shows hours+points already waking that day
  (`GET /api/snooze/forecast`, 4.12) — future load is visible before adding to it.
- "What's next?" on finishing a task: Continue (different next task, chain shown
  in panel) vs Next round (same task again, #n, can start snoozed) (4.17).
  Rounds explicitly *never repeat by themselves on a schedule* — user-initiated.
- Buffs/debuffs chips on top of every non-dashboard screen (9): "poor sleep, day 2"
  is seen, not remembered. Live updates + new-day reload (14) mean an open tab is
  never silently stale.

### Executive dysfunction — fewer decisions, friction removed
- Server resolves view filters (`GET /api/tasks?view=:id`); user sends a view id,
  never a query (AGENTS.md). Views are saved looks, not re-built filters (5.1).
- Board: WIP column limits (soft colour, hard "Move anyway?"), grouping/swimlanes,
  sorting incl. time-in-status, keyboard drag (Space/arrow/Enter), bulk move (5.3–5.4).
- Day Planner: plan carried in by hand only — Bring forward is *on request only,
  nothing is ever carried over by itself* (8.3), candidates are unfinished earlier
  tasks; Available tasks panel grouped by status beside the plan; drag to plan.
- Defaults that decide for you: area default energy type (4.2, 6.2), Default
  priority setting (4.8), task-dates auto-fill rules (4.6), plan carried forward
  with one-tap "Keep this plan" in the (now-superseded) morning plan (8.1).
- Dependencies: blocked tasks leave the board into a Blocked list rather than
  silently sitting there (4.11); Complete-details setting turns "missing estimate/
  due/level" into an Incomplete list (4.13).

### Confidence / invisible effort — everything counts, no judgement
- Founding rules (1): every energy type earns points, types never subtracted/
  divided (`TestNoMetricNetsEnergyTypes`), **no targets, streaks or grades**;
  a warning only over a limit the user set themselves.
- Points stored at log time (6.3), so history is stable evidence of effort;
  Home dashboard (10.4): hours/points yesterday (numbers), 7-day points+hours bars,
  open-tasks board — "what I did" next to "what I need to do" on first screen.
- Journal widget + Copy as Markdown (10.1, 6.4): a day reads back as a journal
  from session notes, with hours/points heading — invisible effort made legible.
- Epic roll-up on read (4.9): done count, summed estimates, logged hours incl.
  subtasks; task panel lists earlier rounds with done date, hours, points (4.17)
  — listed side by side, never totalled against each other.
- Evening readout (8.2) asks "were ceilings about right?" (Too low / About right /
  Too high), with a gentle 80%→100% ease-back after "Too high" — calibration,
  not failure. States *never change any number* (9): they explain a bad week
  instead of the week looking like personal failure.

### Hyperfocus — soft guardrails, user-owned limits
- Ceilings per energy type (8.1/8.2 data still live): over-ceiling is the only
  warning; a type with no ceiling never warns. Metrics `days_over_plan` and
  `ceiling_vs_actual` (metrics_plan.go) keep it visible historically.
- Planner free-time/over calculation (8.3) makes an over-full day visible at
  planning time, including unplanned logged time.
- States give context for a hyperfocus crash (severity decay shapes, "ended, not
  cleared" until cleared — a 7-day cold on day 12 does not quietly disappear, 9).

### Admin pile-up — aging is visible, bulk actions exist
- Table view defaults to time-in-status, longest first — literally an "aging"
  list (5.4). Stalled flagging, Incomplete list, blocked/snoozed queues.
- Sessions screen: server filters, bulk edit (type/area/level/date/task/tags/
  delete, all-or-nothing), day totals ignoring filters (6.4).
- Tags (4.15), duplicate search incl. semantic model (11), global search `/`.

---

## 2. What the dashboard already can do (no new code needed to assemble)

### Metric registry — one `register(...)` per measure (`internal/db/metrics*.go`)
11 live metrics (+ `drift`, registered `Unfinished: true`, hidden from catalog):

| Metric (name) | Groups | Splits | Filters | Notes for ADHD use |
| --- | --- | --- | --- | --- |
| `session_hours` | day/week/month/area/subtype/energy_type/session | area/subtype/energy_type | area, energy_type, subtype, kind, task_id, tag | per-area hours/day is a group-by away |
| `points` | day/week/month/area/energy_type/subtype | area/subtype/energy_type | same session filters | per-area points/day: group=day, split=area |
| `points_and_hours` | day/week/month/area/energy_type | — (combo only) | same | bars+line, two scales, never divided |
| `session_count` | day/week/month/subtype | area/subtype/kind | same | effort frequency, not just hours |
| `tasks_closed` | day/week/month/area | area | area, energy_type, status, task_id | completions by day/area |
| `tasks_open` | status/area | area/status | task filters | current load per area; range ignored |
| `time_in_status` | task/status | — | task filters | pile-up detector; snoozed excluded, epics excluded |
| `cycle_time` | task/status | status | task filters | where time actually goes |
| `state_days` | day/kind/name | kind | kind | buff/debuff bands over time |
| `days_over_plan` | day | — | energy_type | hyperfocus/overload history |
| `ceiling_vs_actual` | day/energy_type | — | energy_type | only vs *energy-type* ceilings, not area |

Ranges: today, yesterday, 7/30/90 days, this month, year, all, custom dates
(≤3,660 days). Totals, running totals, shares and the per-series average dashed
line are all server-computed (10.2a, 10.3). Shares are part-of-sum only.

### Chart types (`web/src/dashboard/viz/registry.tsx`, SPEC 10.2)
`bar`, `line`, `cumulative`, `split_bar` (stacked), `share_bar` (100%/day),
`combo` (points bars + hours line), `number`, `list`, `table`, `bands` (state
spans), `pie`, `small_multiples` (one chart per energy type, own scale, never
summed), plus source-specific `board`, `journal`, `states`, `checklist`, `page`.

### Widget sources (SPEC 10.1, migration 019)
Five sources, no per-widget special code: metric query, saved view as small
board (open to-do/in-progress columns only, ≤20 cards/col, card actions work,
no drag), journal (range, ≤62 days), buffs/debuffs in force, connected-app data
and app pages (plugins). A dashboard-wide Day/Dates override re-ranges every
ranged widget and labels it "showing …"; board/board-like widgets ignore it.
Seeded dashboards: **Home** (states strip + board + yesterday numbers + 7-day
bars), **Today**, **This month**, **The year** (10.4) — all editable/deletable.
Layout is a 12-column grid, edit-mode switch, per-widget period/colour/value-
labels/average settings saved server-side.

**Consequence:** a per-area dashboard (points/day, hours/day split by area,
open tasks by area, tasks closed by area) is *configurable today* from the
registry — it is just not seeded, named, or explained anywhere. It cannot show
planned-vs-unplanned per area, because no metric reads `day_item` planned
minutes by area (see gaps).

---

## 3. Missing or buried — against the user's candidate ideas

### Calendar sync vs separate calendar — **nothing exists**
- Search verdict: no external calendar integration at all. No CalDAV/Google/ICS
  import, export, subscribe, or two-way sync; no OAuth; nothing in SPEC 17's
  planned list except "Day Planner: time-of-day blocks and calendar integration
  — Later" (17) and next-phase.md Day Planner leftovers: "Time-of-day blocks and
  calendar integration (deferred by the owner)".
- What exists is internal only: `GET /api/days?from=&to=` (≤100 days) returns
  per-day items/done/planned/logged/reserved/available/free/over
  (`internal/db/dayavail.go` `DaySummaries`) — built for a planner calendar view
  that **no screen uses yet** (next-phase.md: "The calendar view with planned
  counts per day (`GET /api/days` exists; no screen uses it yet)").
- Day Planner lines have planned *minutes per day* but no time-of-day (8.3);
  sessions have optional start time but no end-time block except timer drafts.
  So today Reskon can neither see outside commitments (a classic time-blindness
  trap: planning a full day over a dentist appointment) nor be seen by the
  user's real calendar.

### Calendar widget — **missing (but the data endpoint exists)**
No month/week-grid widget source exists; widget sources are the five above.
`DaySummaries` could feed one with no new server maths. The dashboard Day/Dates
override (10.1) is a range picker, not a calendar view of planned vs done days.

### Life-progress tracking beyond epics — **partial, scattered**
- Epics give done-count / estimate sum / logged hours (4.9) and subtask
  progress (4.10), rounds give per-series history (4.17) — all inside the task
  panel, none chartable: task metrics deliberately *exclude epics* (10.3,
  metrics_tasks.go comment) and there is no "epic progress over time" measure.
- No area-level life progress: no seeded per-area dashboard, no "this area this
  month vs last", no milestone/goal concept (by design: no targets, SPEC 1.3).
  The nearest honest proxy available today is `tasks_closed` + `session_hours`/
  `points` grouped/split by area over custom dates — assemble-it-yourself.
- Journal is the reflective record but is not seeded on Home (decisions: "Home
  has no journal; the owner adds one if wanted").

### Per-area dashboard (points/day, career/side-project/admin, planned vs unplanned)
- Points/day and hours/day **by area: possible today** (`points`/`session_hours`
  group=day, split=area, or group=area over a range) — but not seeded, and there
  is no per-area *default* dashboard created with an area (creating an area makes
  a board *view*, 4.2, not a dashboard).
- Career vs side-project vs admin is just areas + energy types; both dimensions
  exist as filters/splits, never combined in one seeded view.
- **Planned vs unplanned: day-level only, not per-area, not a metric.**
  `dayitems_unplanned.go` computes `unplanned_logged_min` for a single day's
  free-time maths; ceilings are per *energy type* (8.1), and
  `ceiling_vs_actual`/`days_over_plan` group by energy type only. There is no
  way to chart "admin planned vs admin actually happened this week".

### Reminders beyond buffs/debuffs — **essentially none**
- No notifications of any kind: no push, email, OS notification, scheduled job,
  or reminder field. Search finds only in-app, on-open signals: stalled
  (`alert_after_days`), overdue chip, snooze waking *by date arithmetic when a
  screen loads* (4.12: "Waking is worked out from the date, so nothing runs on
  a timer"), Incomplete/Blocked queues, states chips.
- Nothing reaches the user when the app is closed — a due-today task, a task
  waking from snooze, a running timer, or a state ending produces no signal.
  On the phone there is likewise no notification/background reminder (sync loop
  is not even lifecycle-aware, next-phase.md §4).
- Buffs/debuffs are passive context, explicitly: "A state never changes any
  number" (9) and states never prompt an action.

### No-scroll morning view — **not delivered; the morning view was replaced**
- SPEC 8.1's morning plan (Focus, Ceilings, In force, one-tap Keep) is
  superseded in the screens by the Day Planner (8.3): "The planner replaces the
  Ceilings morning plan in the screens. The ceilings data and their API are
  unchanged." The evening readout/ceiling feedback likewise no longer shows on
  the phone (8.3, ceilings data kept). So the calm three-block morning ritual
  exists only as data + API (`day.go`/`dayplan.go`), not as a screen.
- The Day screen is **off by default** (Settings › Screens switch, 8) — a new
  user never sees any morning view until they find the switch. When on, the
  Planner is a two-pane working screen (Available tasks panel scrolls per group,
  `AvailablePanel.tsx`), not a fixed no-scroll summary: it asks the user to
  build today's list from all open tasks every day (executive load), with
  Bring-forward buried below the list.
- Home dashboard is the closest no-scroll candidate (states + open board +
  yesterday + 7-day) but it is a scrollable grid, is a dashboard (no states bar
  by design, hence the widget), and does not show today's plan/free time.

### Buried or hidden that ADHD users would want surfaced
- **Stuck view + Stuck work widget + Drift: hidden until designed** (5.7, 17;
  code and saved settings kept, `drift` metric `Unfinished`). The anti-pile-up
  and "day 7 of a 2-day break" features are exactly the ones switched off.
- **Day label (rest/normal/heavy day): planned, waiting on data** (17).
- **Cycle time** is a separate screen/metric, not on any seeded dashboard.
- **Ceilings evening readout** (8.2) — data/API live, screens replaced by the
  planner on web and removed on phone; the "were ceilings about right?" learning
  loop is currently unreachable in the UI.
- **Complete-details / Incomplete** only works if the user first configures
  which fields count (4.13); default-off.
- **`GET /api/days` calendar data** with free/over per day — computed, unused.
- Day Planner phone gaps (decisions, Open questions): no planner calendar view,
  reorder is Move up/down not drag, ceilings/readout hidden.
- Sessions screen performance/UX leftovers (next-phase §5): one `/day/:d` call
  per day shown, "in total" still summed in browser — minor, but the Sessions
  screen is the confidence record and it is the slowest to load at range.

### Deliberate absences to respect (not gaps to "fix" by copying competitors)
- No streaks, targets, grades, or red-means-bad alerting (SPEC 1.3; Grafana
  rejected in decisions partly *because* it is built for alerts/thresholds).
- No net/balance/productivity-rate metric, ever (`TestNoMetricNetsEnergyTypes`).
- States never modify numbers; reminders-by-design do not exist because nothing
  runs on a timer — snooze, states and day rollover are all date-derived on read.
  Any reminder feature must be added as a new mechanism, not found in the code.
- Rounds never auto-repeat; plan never auto-carries. Automation that moves
  tasks by itself would contradict recorded owner decisions (4.17, 8.3).

---

## 4. One-line verdict per candidate idea (audit only)

| Candidate | State in Reskon today |
| --- | --- |
| Calendar sync (external) | Absent; explicitly deferred (SPEC 17). Only an internal per-day summary API exists. |
| Separate in-app calendar | Absent as a screen; `GET /api/days` data (planned/logged/free per day) already computed and unused. |
| Calendar widget | Absent; would be a new widget source, data-ready. |
| Life-progress beyond epics | Epic/round progress exists in panels only; no chartable epic or area progress metric; nothing seeded. |
| Per-area dashboard | Buildable today from metric registry (split/group by area); not seeded; planned-vs-unplanned per area impossible (no such metric). |
| Reminders beyond states | None — no notification mechanism at all; only on-open stalled/overdue/queue signals. |
| No-scroll morning view | Not present: morning ceilings screen replaced by the (scrolling, off-by-default) Day Planner; Home dashboard is nearest substitute. |

*End of Role 3 audit.*
