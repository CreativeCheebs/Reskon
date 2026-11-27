# Skeptic cuts — ordinary busy user vs the ADHD wish list

Role 4. Challenges: [adhd-symptoms-and-helps.md](adhd-symptoms-and-helps.md) (Role 2),
[competitor-teardown.md](competitor-teardown.md) (Role 1),
[reskon-current-audit.md](reskon-current-audit.md) (Role 3).
Question behind every item: *would a busy person open, configure and keep using this
in week 4 — and can one solo developer maintain it?* If either answer is no, cut it.

## Top finding

**The "~90% of ADHD pain" claim should be dropped.** No report measures it, ADHD
varies by person and by day, and sleep, medication and work pressure are outside any
task app. What is true and enough: Reskon already covers most *software-shaped* pain
(Role 3: timers, capture, planner, points, journal, stalled/blocked queues). The
remaining gap is mostly **surfacing what exists**, not building new systems. Every
new system below was judged against that. The honest promise is "less friction on
the bad days", not a percentage.

## Where the three reports overreach

- **Role 1 cherry-picks competitor marketing.** "Steal" lists take each rival's best
  screenshot and ignore that their users complain about the same apps (ClickUp
  overwhelming, Marvin "configuring feels productive"). Stealing 1 idea from each of
  9 apps is still 9 ideas — that is exactly how ClickUp got bloated.
- **Role 2's evidence is thinner than its confidence.** By its own note, RSD and
  body-doubling rest on peer/clinical writing and one small Reddit-mention study
  (64 mentions ≠ it works). Cheap, reversible trials only — nothing structural.
- **Role 3 proves the opposite of a build list.** Almost every "missing" item is
  data already computed and unused (`GET /api/days`, `unplanned_logged_min`,
  metric registry). That argues for *seeding and showing*, not new machinery.
- **All three undercount the phone.** A web-only morning view, widget or timer
  visual that the phone shows as "needs a newer version" is half a feature with
  full support cost. Phase 1 items must work with the phone as it is, or be
  explicitly web-first with that stated.

## Attack by theme

### Feature bloat
Each competitor "steal" sounds small; together they are a second product. Test:
does it reuse an existing table, metric or screen? If it needs a new table, a new
background job, or a new settings page, it is not Phase 1.

### Dashboard overload / scroll
Reskon already seeds 4 dashboards (Home, Today, This month, The year) on a
scrollable 12-column grid. Adding an Areas dashboard, a calendar widget, a proof-
of-effort widget and journal widgets makes Home longer, not calmer — the opposite
of the no-scroll morning idea. **Rule: one in, one out.** New seeded content must
replace or merge, and the morning view is a fixed-height screen, not a dashboard
with more widgets. If the user must scroll or edit a grid to get the benefit, the
busy user gets nothing.

### Reminders becoming noise
Reskon has no notification mechanism at all (Role 3) — snooze/state/day rollover
are date maths on read. Building push means a scheduler, per-user delivery,
phone OS permissions, quiet hours and a "remind me later" meta-system, forever.
Busy users mute noisy apps; a muted reminder system is worse than none because
the false promise remains. Every proposed nudge (30/15/10 warnings, timer
over-run, snooze-wake, stalled) is a *separate* noise decision — three warnings
per timer is three chances to be ignored.

### Calendar sync cost
Two-way sync is the single most expensive item on the list: OAuth per provider,
token storage per user, recurrence/time-zone/conflict rules, a background job in
an app designed to have none, and a second source of truth for time. It fails
silently in the worst way (a moved appointment the user trusts). The deferred
note in `SPEC.md` §17 / next-phase was right. A calendar *product* inside Reskon
(editable events) is worse: it competes with the calendar the user already has.

### Points gaming
Per-area points/day, proof-of-effort totals and "this week vs usual" all invite
optimising the number: logging easy high-rate work, splitting sessions, avoiding
low-point admin — which breaks "everything counts" from inside. Mitigation is
not a points police (audits, caps, anti-cheat are bloat and shame). It is
presentation: always show hours and session count beside points, never rank
areas, never a single score, never week-on-week arrows as judgement.

### Maintenance burden (solo developer)
Every metric, widget source and screen needs Go + web + tests, and dashboard
sources also touch the phone core. OAuth tokens, schedulers and notification
delivery are *operations* (they break at 2am), not features. The backlog in
`docs/next-phase.md` (HTTPS, CI, sync gaps) already outranks new surfaces.

## CUT — proposed, not worth it even in Phase 2 as described

| Idea (source) | Why cut |
| --- | --- |
| Shrinking disk/bar timer visual (R2) | Novelty visual; a plain progress bar + clock finish time gives the same signal. New visual on web *and* phone for decoration. |
| 30/15/10 stepped warnings (R2/R1) | Triple interruption per timer; noise training. At most one soft wrap-up warning, Phase 2, user-set. |
| Guessed-vs-actual calibration ("you guessed X, took Y") (R2) | Extra estimate entry on every task to feed it; estimates are already optional and pace chips exist. Shame risk when read as "you were wrong again". |
| New `First step` field (R2) | New schema + every form/panel/phone. Subtasks/checklist first item already does this; use that on cards. |
| "Start for 5 minutes" as a mode (R2/R1) | It is the existing timer with a shorter promise. A label on the timer button at most; no end-state flow, no bookmark machinery (bookmark = edit the first subtask). |
| Body-double timer/link (R2) | Weakest evidence (mention counts), and a labelled timer is just a timer. Link-out from docs if wanted; no feature. |
| Procrastination Wizard / "why stuck?" flow (R1 Marvin) | Branching questionnaire to maintain; the useful 20% is three buttons that exist: split (subtask), snooze, start timer. No wizard. |
| Deterministic NL capture parser (R1 Todoist) | Second parser to keep in agreement with the LLM one; capture already never fails. Only revisit if measured capture latency, not competitor envy, demands it. |
| AI/chat weekly review (R1 Nirvana) | Chat UI + model cost to walk a checklist the server can already list. A plain checklist screen is the whole value. |
| Per-area *pages*, one dashboard per area (owner idea, widened) | N dashboards to maintain and ignore. One seeded Areas dashboard or nothing. |
| Epic-over-time / "% of life" progress (R1/R2) | Needs targets to mean anything; targets/grades are banned by SPEC §1. Facts (closed, hours, sessions by area) only. |
| Habit tracking in core (R1 TickTick) | Already decided: plugin, not core (`docs/plugins.md`). |

## Phase 1 — max 5, all surfacing, no new subsystem

1. **No-scroll Morning view.** Fixed viewport, no grid editing: states in force →
   Keep-this-plan → today's ≤5 planner lines with *clock finish time* ("done by
   15:40", server-computed from planned minutes) → yesterday in one line → at most
   3 suggested (bring-forward/stalled combined, not three lists). Reuses Day
   Planner + `day.go` data. This *replaces* hunting through the off-by-default
   Day screen; do not also seed new Home widgets for the same job.
2. **Calendar widget (internal only).** One dashboard widget source on the existing
   `GET /api/days`: month grid, planned/logged/free/over per day. No schema, no
   external accounts. This is the whole "calendar" answer for now.
3. **One seeded "Areas" dashboard — config, not code.** Tiles from the registry as
   it stands: points + hours (7 days, split by area), open and closed by area.
   Hours/sessions shown beside points (anti-gaming rule above). No planned-vs-
   unplanned yet, no ranking, no per-area pages. If users never open it, deleting
   a seeded dashboard is free — that is why it goes first.
4. **Focus / Now strip.** One current planner line (or in-progress task) + its
   first subtask + timer + clock finish, rest hidden. A view on existing data —
   no First-step field, no new mode. Web-first is acceptable only if stated;
   phone Today gets the same strip before any Phase 2 starts.
5. **Guided weekly review checklist.** One screen listing what already exists:
   stalled, snoozed-waking, blocked, incomplete, inbox count — one item at a
   time, actions are the existing split/snooze/move buttons. No AI, no chat,
   no scheduling of the review itself (a snoozed task can remind; see Never).

Kill criterion for all five: if it is not opened/used weekly after a month of
real use, remove the seed/screen rather than adding prompts to rescue it.

## Phase 2 — only on evidence Phase 1 is used

- **Read-only iCal import** (grey event lines beside the Day Planner, no
  write-back, no task creation from events) — only if the calendar widget is
  opened daily for ~4 weeks. Still no OAuth; a pasted/subscription URL the user
  controls, refreshed on read like everything else in Reskon.
- **Planned-vs-unplanned per area** — one `register(...)` metric over `day_item`
  + the Areas tile gains two stacked bars (never a ratio or adherence %).
  Only if the Areas dashboard is actually opened weekly.
- **One soft timer wrap-up warning** at a user-set minute (not 30/15/10 steps),
  and live clock-finish recalc — only if Morning/Focus are daily screens.
- **Snooze-wake + stalled inside Morning** (already in Phase 1 as suggestions;
  Phase 2 may add *one* daily digest line, still in-app only).
- **Deterministic capture pre-parser** — only with measured capture latency
  data showing the LLM path is the bottleneck.

## Never

- Two-way calendar sync, an editable Reskon calendar, time-of-day block
  scheduling as a product (SPEC §17 deferral stands).
- Push/email/OS notification engine, location reminders, a notification
  centre, reminder-snoozing meta-system. In-app, on-open signals only.
- Streaks, Karma/levels, goals/targets, "% of life complete", adherence %,
  productivity/work÷rest scores, area rankings, red missed days. (SPEC §1;
  `TestNoMetricNetsEnergyTypes`.)
- Money pledges, leaderboards, body-double video/chat, social comparison.
- 100-toggle strategy libraries, priority autopilots/Eisenhower automation,
  anything that moves or repeats tasks by itself (rounds and bring-forward
  stay user-initiated, per existing decisions).
- Points anti-gaming machinery (caps, audits, flags). Presentation rules
  (hours beside points, no ranks) are the entire defence.
- A second breakdown system beside subtasks, a second inbox, or required
  fields on capture.

## The ordinary busy user test, applied

Morning view passes: zero setup, useful on day 1, calm on a bad day.
Areas dashboard is the weakest Phase 1 item — it asks the user to *look at
reports*; it survives only because seeding it costs almost nothing and deleting
it costs nothing. Calendar sync, wizards and strategy toggles all fail the same
way: a setup weekend, brief pride, then abandonment — with the maintenance bill
left behind. Build for week 4, not for the demo.
