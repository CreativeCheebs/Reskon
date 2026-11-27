# Debate 02 — the ordinary busy user / skeptic

Builds on [skeptic-cuts.md](../skeptic-cuts.md) (not repeated: its CUT table, Never list and
Phase 1/2 stand). Sources: `[adhd-NN]` = `sources/adhd`, `[apps-NN]` = `sources/apps`.
Test for every item: would someone open it on day 1, and still on day 28, with no setup?

## New point the first skeptic missed: every output depends on input

Charts, "on track", per-area points and planned-vs-unplanned only exist if the person
**keeps logging time**. That is the real week-4 killer, not missing features. Apps are dropped
for setup burden and shame, not for lack of charts [adhd-21, adhd-23, adhd-29, apps-21]. So:
(a) every new view must look calm and complete when the data is thin (a bad week, a gap);
(b) the best "input" lever is the one-tap timer from the Morning screen, not new report pages;
(c) never show an empty or half-empty chart as if the person failed.

Also honest: "90%" is not measurable and not credible. Sleep, medication and mood are outside
any task app [adhd-14, adhd-11]. Say "less friction on bad days" and mean it.

---

## 1. Calendar: two-way sync vs separate calendar app vs dashboard widget

- **Position:** Dashboard widget only (internal). No two-way sync, no calendar app. Outside
  events later as read-only import, and only if the widget proves daily use.
- **Why:** Reskon cannot see a dentist appointment, so the plan can be over-full
  [adhd-07 event cues, adhd-04]. But two-way sync is where competitors bleed: slow refresh,
  one calendar only, deleted-on-one-side errors, auto-reshuffling complaints [apps-02, 04, 05, 06].
  The cheap win the apps research itself names: read-only import that subtracts from Available
  [apps-INDEX, answer 1]. A separate calendar app is a second place to look, which defeats
  "one home base" [adhd-27].
- **Smallest version:** A month grid widget fed by the existing per-day summary (`GET /api/days`).
  Each day shows planned minutes against free minutes, and a dot if the day is over.
  Example: "Tue 4: 3h planned, 1h free". Phase 2: paste one iCal link; events show as grey
  lines in the Day Planner and reduce Available, with "last refreshed 09:12" beside it
  [apps-03, 04].
- **Cost:** widget S; read-only iCal M (recurrence and time zones are the hidden cost; limit to one link).
- **Risk:** a stale feed the user trusts. Mitigate with the "last refreshed" label and never
  writing back. Two-way sync stays a "never" until read-only has been used daily for a month.

## 2. Tracking whether life is progressing; epics show no progress over time

- **Position:** Support, as facts about effort over time, never a score or "% of life".
- **Why:** Near milestones and visible progress sustain long goals [adhd-18]; people need proof
  that effort happened [adhd-12, adhd-15]. Competitors that do this use counts, a scope line and
  a target date, not forecasts [apps-07, 08]. "% of life" needs targets, which the app bans.
- **Smallest version:** On an epic/task panel, one small bar chart "hours per week on this" (the
  hours metric already filters by task) plus plain lines:
  "First worked on 3 Mar · last worked on 21 Nov (6 days ago) · 14 h over 9 sessions".
  No new table. One wrinkle: epics are excluded from task metrics and the sum must include
  subtasks, so the server needs one "this task and its subtasks" filter.
- **Cost:** S to M (one filter, one small chart; the lines are already derivable).
- **Risk:** "6 days ago" can read as a nag. Neutral wording, same size as the other facts, no colour.

## 3. Per-area dashboard (points/day per area, admin planned vs unplanned, career hours, side projects)

- **Position:** One small "This week by area" widget on Home and Morning; planned-vs-unplanned only
  in Phase 2; no new per-area pages.
- **Why:** Buildable today from the registry (points and hours, split by area) but nobody opens
  report pages by default; the first skeptic already rated a separate Areas dashboard the weakest
  Phase 1 item. Time-tracker and Notion life dashboards need hand upkeep [apps-12, 13]. What
  survives week 4 is a computed per-area tile: hours this week, open count [apps-10].
- **Smallest version:** Replace the existing 7-day bars on Home with one widget, one row per area,
  hours and points side by side plus open count:
  "Career 11h · 130 pts · 7 open / Admin 2h · 18 pts · 12 open / Side project 4h · 40 pts · 3 open".
  No ordering by points, no arrows. Admin planned vs unplanned (two stacked bars, never a ratio)
  needs one new metric reading the day plan by area.
- **Cost:** area widget S (config); planned-vs-unplanned M (new metric, Go + tests + phone).
- **Risk:** points gaming and ranking by eye. Always hours beside points; a short week must not look like failure.

## 3b. The long-wanted project: started? on track? how many days?

- **Position:** Support the three facts. "On track" only against the person's own due date or estimate.
- **Why:** Prepared-but-never-started is the common stall [adhd-25, adhd-09]. "Started?" is the key
  question and the app already knows it (started age). Health labels and grades are banned and
  unwelcome [apps-07, 23].
- **Smallest version:** A saved view "Wanted, not started" (open, zero hours logged); on the card:
  "Not started — added 41 days ago". Once started: "Started 3 Mar · 22 sessions · 31h of your 40h estimate".
  With a due date: "Due 15 Dec: 9h left, about 1h 20m a day" (this chip already exists).
  No due date means no "on track" wording at all.
- **Cost:** S (derived data exists; needs the view and a card line).
- **Risk:** "Not started — 41 days" is shame if red or sorted to the top. Neutral grey, one list.

## 4. Reminders beyond buffs/debuffs

- **Position:** No server-side reminders, ever. At most one opt-in Android morning notification (Phase 2), local to the phone.
- **Why:** Repeated identical pings get tuned out; swipe-away notifications; capped nagging is the
  best case [adhd-20, adhd-22, apps-18, 19]. Cues should come from events such as opening the app
  or a planned switch [adhd-07]. Reskon is built so that nothing runs on a timer; a scheduler plus
  per-user delivery plus quiet hours is operations work for one developer. The Android manifest
  asks only for internet and camera today.
- **Smallest version:** Phase 1: nothing new; the Morning screen IS the reminder:
  "Waking today: 2 snoozed. Timer running: Admin, 1h10 (planned 1h)."
  Phase 2: one Android local notification at a time the user picks: "Today: 3 planned, 2 snoozed
  tasks wake." One per day, no repeats, no snooze menu.
- **Cost:** Phase 1 S (part of Morning); Phase 2 M (permission, alarm surviving reboot, battery rules).
- **Risk:** a muted notification gives false safety. Keep it one line, and show plainly on screen when it is off.

## 5. No-scroll "wake up and see where life is going" view

- **Position:** Strong yes. The single item most likely to still be used on day 28.
- **Why:** One home screen with 1-3 things is the most repeated ask [adhd-27, adhd-28, adhd-10].
  The calm morning ritual exists only as data with no screen: the planner replaced it and the Day
  screen is off by default (audit). Competitors do this as a timeline or Today list plus widget
  [apps-15, 16, 17].
- **Smallest version:** A fixed screen, no grid editing, no scroll: states in force line, today's
  planned lines (max 5) with "done by 15:40", timer if running, "yesterday: 5h, 62 pts" in one
  line, and the per-area week row from item 3 as a single line. Make it the default landing page,
  ahead of Home. If it must scroll on a normal laptop, something goes.
- **Cost:** M (one screen, server clock-finish arithmetic; phone Today gets the same strip).
- **Risk:** scope creep: every other item wants to live here. Budget: five blocks, fixed height.

## 6. The CEO's "90% of ADHD issues solved"

- **Position:** Retire the number; promise "fewer bad days" and three habits the app supports
  (open it, capture, start a timer).
- **Why:** Not measurable; the evidence is clinician and personal accounts, with no controlled
  studies of calendars, timers or alarms for adults [adhd-INDEX, gaps]. A target the app cannot
  meet becomes the owner's own shame item. Reskon already covers the software-shaped pain; the
  gap is mostly showing it (audit).
- **Smallest version:** A private owner checklist, not a metric: "In week 4, do I still open
  Morning? Did I capture something? Did I start one timer?" Judge by use, not a percent.
- **Cost:** S (docs). **Risk:** chasing a number drives feature creep; guard with "one in, one out".

---

## Up to 5 things to CUT or SIMPLIFY in the current app

1. **Finish retiring the ceilings morning plan and evening readout.** Data and API still run but
   no screen reaches them and the phone hides them (audit). Dead code costs tests forever. Fold
   "ceiling crossed" into Morning as one line, or delete the unreachable pieces. (Simplify, S.)
2. **Day screen off by default.** A new user never meets the best feature. Merge it into the
   Morning landing and drop the Settings > Screens switch for it. (Simplify, S.)
3. **Four seeded dashboards (Home, Today, This month, The year).** Mostly the same bars at
   different ranges. Seed Home and Morning only; the rest stay creatable. (Cut seed, S.)
4. **Hidden half-built features: Stuck view, Drift metric, Stuck work widget, Day label.** Code that
   must still compile, migrate and be tested. Ship the stalled list inside Morning or the weekly
   review, or delete it; the owner decides in one sitting. (Cut or ship, S.)
5. **Chart zoo (12 chart types, 11 metrics).** Pie, share bar, cumulative and small multiples are
   rarely what a tired person needs; each costs Go + web + tests + phone core. Keep number, bar,
   line, split bar, list, board, journal; tuck the rest under "More chart types" and stop adding. (Simplify, M.)

## TOP 5, ranked (what I would back)

1. **Morning screen (no scroll), default landing** — item 5. Highest value, zero setup, and it replaces cuts 1 and 2.
2. **Neutral project facts on the task panel** — items 2 and 3b: first worked on, last worked on, hours, own-due-date chip, weekly hours bar. Mostly existing data.
3. **"This week by area" row on Home and Morning** — item 3. Hours beside points, no ranking. Seeded, deletable.
4. **Internal calendar widget** — item 1: planned vs free minutes per day. Read-only iCal only after four weeks of use.
5. **The cuts** — merge Day into Morning, seed fewer dashboards, ship or delete the hidden features. Less is a feature, and it pays for 1 to 4.

Kill rule (from the first skeptic, unchanged): if an item is not opened weekly after a month of
real use, delete it rather than add prompts to rescue it.
