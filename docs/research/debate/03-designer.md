# Position paper 03: the product designer (competing apps)

Cites: [apps-NN] = docs/research/sources/apps, [adhd-NN] = docs/research/sources/adhd.
Hard rules respected: no streaks, grades, scores or levels. Energy types are never subtracted or divided. "On track" only against the person's OWN due date or estimate, written as facts, never a colour grade. Planned and unplanned sit side by side, never as a percent of each other. Capture never fails. Web is desktop only (~1440 wide). Phone ideas go to the Android app.

## 0. Ground rules I am designing under

1. **One in, one out.** The skeptic is right that Home gets longer, not calmer, if we add widgets [skeptic-cuts]. So the new screen REPLACES the seeded Home (SPEC 10.4) and absorbs the morning "Keep this plan" role. It is one fixed-size page, not a scrolling grid.
2. **Show what exists first.** About two thirds of every block below is already computed (per-area hours and points, planner minutes, `unplanned_logged_min`, epic done counts, snooze forecast, buffs) [code-check-round2]. New work is mostly arranging, plus four small pieces: projected finish time, a planned-vs-unplanned metric with an area split, an epic history series, and a read-only calendar feed.
3. **One pattern per need, not one per app.** Patterns that survived: calendar feed in, not two-way [apps-03,04,06]; projected clock finish [apps-14]; one done/left bar per area [apps-10]; burn-up with a scope line [apps-08]; a "what changed" line [apps-07]; timeline plus widget [apps-15]; capped reminders and one digest [apps-18,19].
4. **Wording is kind and factual.** "Last session 19 days ago", not "overdue" or "behind" [adhd-03,11,14]. No red/amber/green on this screen. Only the person's own area colours.

## 1. The six asks, with a position on each

### Ask 1. Calendar: two-way, separate app, or widget?
**Position: neither of the first two. Do a read-only calendar FEED plus a week-strip widget.**
- Settings > Calendar: paste one or more iCal URLs (Google's "secret address", Outlook, Apple). Reskon never writes back. This is the TickTick-subscribe pattern [apps-03], without Marvin's 30-minute timer, one-device rule and "Not found" errors [apps-04], and without Sunsama's cross-calendar blocking complaints [apps-02].
- Events appear as GREY, non-editable lines in the day's plan, tagged "Calendar", with a time. Their duration comes off Available time, so "3h free" already accounts for the 10:00 dentist. Events marked "free" in the feed are skipped by default [apps-04].
- No background job: the server fetches when the Today screen opens and caches for 15 minutes. The block shows "Calendar refreshed 09:12 [Refresh]" because a slow feed looks like a bug [apps-03,04]. This keeps the skeptic's line: no scheduler, no OAuth, no second source of truth [skeptic-cuts].
- Reskon never reschedules anything on its own [apps-05].
- The week strip (block D) is the "calendar widget on the dashboard". It reuses `GET /api/days` (planned, logged, available per day), which nothing calls yet.
- Revisit two-way only if the feed is used daily for a month.

### Ask 2. Life progress over time (epics are a snapshot today)
**Position: an epic burn-up chart (section 4) plus a 14-day strip on every area tile.** Burn-up beats burn-down because the scope line shows when a project quietly grew [apps-08]. All of it is derived on read from the transition log and task creation dates; no new stored numbers. Near milestones and a visible fill-up help delayed reward [adhd-18], so each project also offers its next small step, not only a far finish line.
Not offered: a "life score", a percent complete for a person, or goals the app grades.

### Ask 3. Per-area dashboard
**Position: one Area page (section 3), opened by clicking an area tile. Not a hand-built dashboard per area.** Nobody does this well out of the box; time trackers group by project and Notion templates are hand maintained [apps-12,13]. A fixed page computed per area wins. It covers: daily points per area; admin planned vs unplanned (two bars side by side); career hours and points per day; side-project hours; and the project card "started? on track? how many days?" in plain facts.

### Ask 4. Reminders beyond buffs and debuffs
**Position: three narrow things, all opt-in, no notification centre.**
1. **The screen is the digest.** On Android, ONE optional notification at a time the person picks: "Today: 4 lines, 5h planned, 3h free. 2 snoozed tasks wake today." One per day [apps-19, adhd-20].
2. **Timer over-run, capped.** A running timer 10 minutes past its planned time shows a banner (web) and one notification (Android), repeating at most twice. Due shows capped nagging helps some ADHD users and annoys others, so the cap is the safeguard [apps-18].
3. **A fact line, not a ping.** With the app open and nothing logged for 3 hours of the day, the top strip says "No session logged since 09:40". Cues from context beat clock pings [adhd-07].
Not offered: overdue-count notifications, location reminders, streak nudges, repeat-until-done [apps-23, adhd-22]. Android alarms are scheduled by the phone from its own synced planner data, so the server needs no scheduler.

### Ask 5. A no-scroll "wake up and see where life is going" view
**Position: yes, it is the headline. Layout in section 2.** Fixed at 1440x900, nothing scrolls, nothing is edited in place. It answers four questions in order: what is true about me today (buffs), what is my day (plan, free time, finish time), where is my life going (areas, projects), what needs a look (waiting items). One home base [adhd-27,28].

### Ask 6. "90%"
**Position: drop the number; promise something testable.** No report measures it and ADHD varies by person and day [skeptic-cuts]. The testable promise: "On a bad morning I open ONE screen and, within 10 seconds, know what to do next, what is waiting, and whether the day fits." Coverage in words:

| Pain | What the screen does | Honest gap |
|---|---|---|
| Time blindness | Finish time, day ribbon, week strip, free time | Needs planned minutes set by the person |
| Working memory | Capture box, "needs a look" shelf, waking snoozes | Capture still needs the app opened |
| Starting | "Now" strip, smallest first step | Cannot make someone start |
| Invisible effort | Area tiles, 14-day bars, journal link | Points can be gamed; hours always sit beside them |
| Long goals | Project cards with burn-up and facts | Needs a due date and estimate to say much |
| Hyperfocus | Timer over-run cue, finish time recalculating | A banner is easy to dismiss |

## 2. LAYOUT SPEC: "Today / Life at a glance" (1440 x 900, no scroll)

**Frame.** Viewport 1440 x 900. App header 48px; left rail 56px. Content area about 1384 x 852 inside 12px padding. **Grid: 12 columns, 12 rows, 12px gutters.** Column about 100px wide; row about 62px (12 x 62 + 11 x 10 = 854). Blocks are given as columns / rows. Text 14px body, 12px small, key numbers 20 to 28px. Nothing overflows: lists show N items then a "+3 more" link, never a scrollbar.

Sample day: **Friday 27 Nov**. States in force: "Poor sleep, day 2" and "Sore back, day 1".

### A. Status strip: cols 1-12, row 1
Left to right: date `Fri 27 Nov`; buffs chips (existing widget) `Poor sleep, day 2` `Sore back, day 1`; fact line `No session logged since 09:40`; at the right the Capture field (placeholder "Capture a line, Ctrl+K") and a pill `Inbox 3`.
Click: a chip opens that state; Inbox opens the inbox; the field opens quick capture.

### B. Today's plan: cols 1-4, rows 2-8 (7 rows, about 480px)
Header: `Today` left; right `Free 3h 05m`, and under it in 12px `At this plan you finish about 17:40`. This is the Llama Life finish time [apps-14], worked out by the server from planned minutes left. If over: `1h 20m over, finishes about 19:10` in plain text (the existing warning colour only for "over").
Lines (max 5, then "+2 more"), each 44px: check box, icon, title, "logged today / planned", play button.
1. [x] event icon, `Standup` 15m / 15m, grey "Calendar" tag
2. [ ] `Career: review pull request 482` 25m / 1h, play
3. [ ] `Admin: renew car insurance` 0 / 30m
4. [ ] `Garden app: sketch bed layout` 0 / 45m, small tag "first step"
5. [ ] `Health: 20 min walk` 0 / 20m
Under the lines, the **Now strip** (64px). With a timer running: `Garden app: sketch bed layout   00:23:10   [Pause] [Stop]   planned 45m`. With none: the next unticked line and one big `Start`. A one-task view [adhd-09,10].
Footer: `Bring forward 2` (existing Bring forward) and `Open Day Planner`.
Click: a line opens the task panel; the check ticks it for the day.

### C. Day ribbon: cols 1-4, rows 9-10 (about 130px)
One horizontal bar, 07:00 to 23:00. Filled blocks = logged sessions in area colours. Outlined empty blocks = planned minutes still to do, after the "now" marker, in plan order. Grey blocks = calendar events. A thin "now" line at 11:20. Under the bar, three plain numbers: `Logged 2h 10m   Planned 4h 05m   Calendar 45m` (never as a percent). Time made visible, literally [adhd-05,06,27].
Click: opens today in the Day Planner.

### D. Week strip (the calendar widget): cols 1-4, rows 11-12
Seven small columns Mon to Sun. Each has the day number, a bar of planned minutes with a tick mark for that weekday's Available (same unit), and one dot per calendar event. Today is outlined. Sample: Mon 6h of 8h, Tue 7h of 8h, Wed 3h of 8h, Thu 9h of 8h (label "1h over"), Fri today, Sat 0 of 0 (day off), Sun 0.
Click: a day opens its planner. Footer: `Calendar refreshed 09:12  [Refresh]`.

### E. Area tiles: cols 5-12, rows 2-7. A 4 x 2 grid, 8 slots, each 2 cols x 3 rows (about 205 x 185px)
Order is the person's own sidebar order, never ranked. Each tile: row 1 coloured dot, area name, right side `today 1h 15m`; row 2 big `31 pts` with `1h 15m` beside it (points always next to hours); row 3 a 14-day bar strip of hours (today outlined, no axis, hover shows date, hours, points); row 4 one fact line in 12px.
1. **Career**: `1h 15m  31 pts`; "This week 9h 40m. Last week 11h 5m." (two numbers, no arrow)
2. **Admin**: `0h  0 pts`; "Planned 4h this week, unplanned 1h 30m." (side by side)
3. **Garden app**: `0h  0 pts`; "Last session 19 days ago. 3 of 9 tasks done."
4. **Health**: `0h 20m planned`; "This week: 3 walks, 2h 10m."
5. **Home**: `0h`; "2 tasks waiting for you to start."
6. **Learning**: `45m  12 pts`; "Book: 4 of 12 chapters done."
7. **Social**: `0h`; "Last session 6 days ago."
8. **Rest**: `1h 10m  9 pts`; "This week 7h 30m."
An area quiet for 14 days still shows, with "Last session 40 days ago" (out of sight is out of mind [adhd-08]).
Click: opens that Area page (section 3). No colour means good or bad.

### F. Long-wanted projects: cols 5-8, rows 8-12 (about 330px)
Up to 3 stacked project cards of about 100px. A project is any epic ticked "Show on Today" (default off; no naming rules). Each card: title with area dot and `Started 14 Oct, day 44`; a 220 x 56 mini burn-up (section 4 scaled down); two fact lines.
1. **Garden app**: "Started 14 Oct (first session). Day 44. 3 of 9 tasks done, 11h logged of 40h. Due 31 Jan, 65 days left. Last 4 weeks: 1.6h a week. Finishing by 31 Jan needs 3.8h a week."
2. **Tax archive** (Admin): "Not started. Created 62 days ago, 0 sessions. Smallest first step: `Scan 2024 receipts` (30m). [Plan it today]"
3. **Learn Rust** (Learning): "Started 3 Sep, day 85. 6 of 12 chapters done. No due date set."
Wording rule: always two facts, what is needed and what has happened. The app never writes "behind" or "on track". With no due date or estimate it says so and asks for nothing.
Click: a card opens the epic chart page (section 4).

### G. Needs a look: cols 9-12, rows 8-10
A short list, max 5 rows, each one fact with one action:
- `2 snoozed tasks wake today` [See]
- `Blocker cleared: Garden app: buy soil` [Open]
- `3 tasks in Doing for 9+ days` [See] (existing stalled signal)
- `1 task missing an estimate` [Fix] (existing Complete-details list)
- `Inbox: 3 lines` [Process]
Rows vanish when empty. If nothing waits: "Nothing waiting." on one line.

### H. Planned and unplanned this week: cols 9-12, rows 11-12
Two horizontal bars side by side on the same hour scale: `Planned and logged 14h 30m` and `Logged, not planned 6h 10m`. Under them one example line: `Admin: planned 4h, unplanned 1h 30m` and a "by area" link. Never a percent, never "adherence". Needs the new metric (section 6).

### Deliberately NOT on it
No journal, ceilings, month totals, ranking of areas, goals or weather. Journal and Sessions stay one click away in the rail.

## 3. LAYOUT SPEC: Area page (opened from a tile), 1440 x 900, no scroll
Same frame and grid. Example: **Admin**.
- **Header: cols 1-12, row 1.** `Admin` with colour dot, range switch `7 days | 14 days | 30 days` (default 14), `Back to Today`.
- **Points per day: cols 1-6, rows 2-5.** Bars, x = last 14 days, y = points, area colour. Hover shows hours beside points. Footnote: "Hours: 7h 40m" (existing `points` and `session_hours`, group = day, filter = area).
- **Hours per day: cols 7-12, rows 2-5.** Same x axis. For Career this is "career hours and points daily"; for the Garden area it is "side-project hours".
- **Planned and unplanned: cols 1-6, rows 6-9.** Two stacked bars per day: bottom "logged against a plan line", top "logged, no line". The stack is additive, so no ratio; a side legend gives the two week totals as numbers. Needs the area-aware plan metric.
- **Projects in this area: cols 7-12, rows 6-9.** Project cards as in F, up to 3, full facts.
- **Open work: cols 1-8, rows 10-12.** 5 open tasks ordered by time in status, each with status, age, estimate ("In Doing 9 days"). `+12 more` opens the board filtered to this area.
- **Recent sessions: cols 9-12, rows 10-12.** Last 4 sessions: day, hours, note.
Not on it: comparison with other areas, any score.

## 4. LAYOUT SPEC: Epic over time chart (page opened from a project card)
Chart cols 1-9, rows 2-9. Facts panel cols 10-12.
- **X axis:** dates, from the epic's first child created to the due date plus a 10% margin (or 14 days past today if no due date). Weekly ticks ("14 Oct", "21 Oct").
- **Y axis:** count of tasks (toggle `Tasks | Hours estimated`). One axis only.
- **Line 1, Scope (grey, stepped):** total child tasks over time. It steps up when children are added; growth is visible without judgement [apps-08].
- **Line 2, Done (solid, area colour, stepped):** children in a done-behaviour status, from the append-only transition log.
- **Marker "Today"** vertical line. **Marker "Due 31 Jan"** vertical line, only if a due date exists.
- **Dotted line A, "Steady pace to due date":** from today's done count to the full scope at the due date.
- **Dotted line B, "At last 4 weeks' pace":** continues Done at the recent rate, labelled with its finish date ("12 Mar"). Drawn only with 2+ done tasks in the last 4 weeks.
- **Dots** on Done steps; hover: "9 Nov: Pick framework done. 2 of 8."
- **Strip under the chart (same x axis, 70px):** weekly logged hours as small bars, so effort shows even in a week where nothing closed [adhd-12,14,29].
- **Facts panel, plain text, no colour:** `Started 14 Oct (first session)`, `Day 44`, `Due 31 Jan, 65 days left`, `3 of 9 tasks done; scope grew from 7 to 9`, `11h logged, 40h estimated`, `Last 4 weeks: 1.6h a week`, `Needed to finish by due: 3.8h a week`, `Last session 19 days ago`, and a button `Plan first step: Sketch bed layout (45m)`.
- A "not started" project shows the axis, the due marker, no Done line, and the one fact `Not started. 0 sessions.` with the same button.
Server: the series is derived on read in `internal/db` and served as a metric, so the client never calculates. Known limit: deleted children cannot show in past scope.

## 5. LAYOUT SPEC: Android home-screen widget, 4 x 2 (about 320 x 140 dp)
Reads the phone's own core, so it works offline.
- **Top-left (cols 1-3, row 1):** label `NOW`, then the running line `Garden app: sketch bed layout`. With no timer: the next unticked line.
- **Row 2, left:** `00:23` timer text and a `Pause` button; with no timer, `Start`.
- **Top-right (col 4, row 1):** round `+` Capture (opens quick capture; nothing saved until confirmed).
- **Right (col 4, row 2):** `Inbox 3`.
- **Bottom strip (full width, 16dp):** `Free 3h 05m · finish about 17:40`.
- **Buff dots:** one small dot per state in force, in the corner, no text.
Tap the body: opens the Planner tab. Pause/Start act directly. This copies what Structured users say keeps them on track [apps-15] and avoids the complaints: widgets that never load, planned lines that vanish, overlapping timer text [apps-15]. Needs a real-phone refresh test. Not gated or hidden.

## 6. What it needs (honest cost, so the skeptic can check me)

| Piece | Reuses | New work |
|---|---|---|
| Today screen | Dashboard grid, buffs, plan data, snooze forecast | A fixed no-scroll page type with a height budget |
| Area tile widget | `session_hours`, `points`, `tasks_open` with area filter | One widget type |
| Projected finish time | Planner minutes | Server arithmetic in `dayplan.go` |
| Planned/unplanned with area | `unplanned_logged_min`, `day_item` | One `register(...)`, area dimension |
| Epic over-time series | Transition log, task created_at | One metric, one chart renderer |
| Project "first step" | Child tasks, estimates | Pick the smallest open child |
| Calendar feed | `GET /api/days` | iCal fetch, 15-minute cache, one settings field |
| Android widget | Phone core | AppWidget, Phase 2 |

Phone note: a web-only screen leaves the phone as it is today. That is acceptable only if the widget and Planner tab cover the phone side [skeptic-cuts].

## 7. My own ideas (5)
1. **Projected finish time** [apps-14]: one line on the plan; the cheapest fix for time blindness here.
2. **Day ribbon** (block C): the day's real shape [adhd-05,06].
3. **Now strip with a smallest first step** for any not-started project [adhd-09,25].
4. **"Since you last looked" line** in the top strip: "Since Wed: 2 tasks done, 3h 40m logged, Garden app untouched." Facts only, from transitions and sessions [apps-07]. Click opens the journal.
5. **Needs-a-look shelf** (block G): waiting, blocked and prepared-never-started items kept in sight [adhd-08,25].

## 8. Ranked priorities
1. Today / Life at a glance, replacing Home (blocks A, B, C, E, G).
2. Area tiles plus Area page, including the planned/unplanned metric.
3. Projected finish time and the Now strip.
4. Project card and epic burn-up with plain facts.
5. Read-only calendar feed plus week strip.
Then: capped reminders, the Android widget.

## 9. Risks I flag to the panel
- **Points gaming** (skeptic): every tile shows hours beside points; no ranking of areas.
- **Shame from project facts** (ADHD): a per-project "hide facts" switch; neutral wording; "Last session 19 days ago" is never red.
- **Clutter:** 8 tiles, 3 projects and 5 plan lines is the ceiling; the rest is "+N more". If a block does not fit, drop it; never shrink text below 12px.
