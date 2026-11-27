# Debate 06: designer rebuttal

Read: 01-adhd-advocate.md, 02-skeptic.md. Cites [adhd-NN], [apps-NN]. Same hard rules as before.

## 1. Where I change my mind

1. **Five blocks, not eight plus.** The skeptic's budget (five blocks, fixed height) is right, and the advocate's four shows the same instinct. My first draft had eight blocks and eight area tiles. That is a dashboard, not a glance. I now ship five.
2. **Calm when data is thin.** The skeptic's new point is the strongest in the debate: every chart depends on the person logging time, and an empty chart reads as failure [adhd-21,23,29; apps-21]. I had no empty state. The revised layout has one for every block (section 3).
3. **I had a number wrong.** My Garden example said "needs 3.8h a week". With 40h estimated, 11h logged and 65 days left, it is 29h left, which is about 3h a week or 27 minutes a day. The page now says "27m a day", which is what the existing pace chip already computes. It also removes a new calculation.
4. **Drop my separate blocks that duplicate others.** The day ribbon becomes a thin strip inside Today. "Needs a look" folds into the top strip as counts. Planned-vs-unplanned leaves the landing screen and lives only on the Area page, Phase 2. The skeptic is right that it needs a new metric and is not a morning question.
5. **Rows, not tiles, for areas.** Both others want a line per area. Rows read faster and compress to fewer than 8 without looking empty.
6. **No "Keep this plan" button.** The advocate keeps it from the old morning plan. The Day Planner has no confirm step, so it would be a button that does nothing. Dropped.
7. **Take the advocate's three cheap shame-free lines.** "Yesterday: ... includes rest" and "Welcome back" go in the top strip. "Left off at" is stored as the session note (no new field) and shown on the Now strip. All three are S cost.
8. **Calendar order.** Both want the widget first and the feed later. I agree on order: widget in Phase 1, feed in Phase 2.

## 2. Where I still disagree

1. **The calendar widget alone is nearly useless.** The skeptic wants the feed only after a month of widget use. But a widget showing "3h planned, 1h free" cannot know about the 10:00 dentist, so it is the same blind plan in a grid. The event-cue evidence [adhd-07] and the apps summary's own "cheapest win" [apps INDEX, answer 1] both say the value is the feed subtracting from Available. Compromise: ship the widget first as the skeptic says, but the owner (the one real user, self-hosted) turns the feed on in week 2, not after a month. The kill rule still applies. One iCal link only, read-only, "refreshed at" shown [apps-03,04].
2. **Per-area pages.** The skeptic called an Areas dashboard the weakest Phase 1 item and wants one widget. I agree there is no new sidebar entry and nothing seeded. But clicking an area row must go somewhere, or the row is a dead end. So the Area page exists, reached only by that click, Phase 2, built from existing metrics. It costs no navigation and no seeded dashboard. This also answers the CEO's explicit ask 3.
3. **A chart for projects, not only text.** The skeptic wants facts on the task panel and a weekly-hours bar, no burn-up. For one reason I keep a small chart: a project that grows in scope looks like "no progress" if only counts show [apps-08]. Compromise: Phase 1 is the skeptic's text facts plus weekly hours. The burn-up with the scope line comes later, on the epic panel only, never on the landing screen.
4. **Advocate's timer warning wording.** "Planned block ends in 10 min. Bookmark where you are?" is fine, but it must not be a pop-up that needs an answer. A line on the Now strip only; on Android one notification, capped at 2 repeats [apps-18]. I side with the skeptic on "no server-side reminders, ever".
5. **Per-area bars only when there is data.** The skeptic says no empty charts; I agree, but I still want the 14-day bars whenever 3 or more days have data. Time shown outside the head is the single best-supported help [adhd-05,06; adhd INDEX insight 1], and a row of bars is how an area stays visible [adhd-08].

## 3. REVISED layout: Today / Life at a glance (1440 x 900, no scroll)

Frame unchanged: viewport 1440 x 900, header 48, rail 56, content about 1384 x 852, 12 columns, 12 rows (about 62px), 12px gutters. 14px text, 12px small, nothing below 12px. A list shows N items then "+N more"; no scrollbar anywhere. No red, amber or green anywhere.

### Normal day (sample Fri 27 Nov)

**Block 1. Top strip: cols 1-12, row 1 (two lines, 62px)**
- Line 1: `Fri 27 Nov` · chips `Poor sleep, day 2` `Sore back, day 1` · right side: capture field (`Capture a line, Ctrl+K`) and pill `Inbox 3`.
- Line 2 (12px, plain): `Yesterday: 6h 15m, 78 pts, 4 tasks closed, includes 1h 30m walking and 45m admin · Waking today: 2 snoozed · Blocker cleared: buy soil · 3 tasks in Doing 9+ days`
- Click: a chip opens that state; "Waking today" and the other facts open their existing lists.

**Block 2. Today: cols 1-5, rows 2-9 (8 rows, about 540px)**
- Header: `Today` left. Right: `Free 3h 05m`, and under it `At this plan you finish about 17:40`. If over: `1h 20m over, finishes about 19:10`.
- Up to 5 lines, 44px each, each with check, icon, title, `logged / planned`, play:
  1. `Standup` 15m / 15m (grey "Calendar" tag)
  2. `Career: review pull request 482` 25m / 1h
  3. `Admin: renew car insurance` 0 / 30m
  4. `Garden app: sketch bed layout` 0 / 45m, tag `first step`
  5. `Health: 20 min walk` 0 / 20m
- **Day ribbon**, 16px high strip under the lines, 07:00 to 23:00: filled = logged, outline = planned still to do, grey = calendar, thin "now" line. Numbers under it: `Logged 2h 10m   Planned 4h 05m   Calendar 45m`.
- **Now strip** (64px): timer running: `Garden app: sketch bed layout  00:23:10  [Pause] [Stop]  planned 45m`, and under it `Left off: picked soil type, need bed size`. No timer: the next unticked line and one `Start` button.
- Footer: `Bring forward 2` · `Open Day Planner`.

**Block 3. Areas this week: cols 6-12, rows 2-7 (6 rows)**
One row per area (max 6, then "+2 more"), 48px, in the person's own sidebar order, never ranked. Columns: dot and name · today (hours) · 14-day bars (hours per day, 120px wide, today outlined) · `this week` hours, points, open count.
- `Career      1h 15m   ▂▅▇▅▃ ...   9h 40m · 118 pts · 7 open`
- `Admin       0h       ▁▂▁▃ ...    2h 10m · 22 pts · 12 open`
- `Garden app  0h       ▁ ▁ ...     0h · last session 19 days ago · 3 open`
- `Health      20m      ▂ ▂ ▂ ...   2h 10m · 24 pts · 2 open`
- `Learning    45m ...  `, `Rest  1h 10m ...`
- Click a row: opens that area's Area page (Phase 2; until then, the board filtered to it). Footer: `Planned and unplanned by area` link (Phase 2).
- Hours always beside points. No arrows, no week-on-week comparison.

**Block 4. Long-wanted projects: cols 6-12, rows 8-12 (5 rows)**
Max 2 cards (epics ticked "Show on Today"), then "+1 more". Each card about 150px: title, area dot, a 220 x 56 mini chart of weekly hours (burn-up replaces it in a later phase), two lines of facts.
- `Garden app (Garden) · Started 14 Oct, day 44` — `3 of 9 tasks done, 11h logged of 40h. Due 31 Jan, 65 days left: about 27m a day to finish. Last 4 weeks: about 1h 35m a week.`
- `Tax archive (Admin) · Not started. Added 62 days ago.` — `Smallest first step: Scan 2024 receipts (30m)  [Plan it today]`
Neutral grey text, same size as other facts, no sorting by "most behind".

**Block 5. Week ahead: cols 1-5, rows 10-12 (3 rows)**
Seven small columns Mon to Sun: day number, a bar of planned time against that weekday's available time (tick mark), one dot per calendar event. Today outlined. `Thu 9h of 8h (1h over)`; `Sat day off`. Footer: `Calendar refreshed 09:12 [Refresh]` once the feed is on. Click: a day opens its planner.

### Empty / thin-data state (sample: Tue 2 Dec, no session for 5 days, nothing planned)

- **Block 1:** line 1 unchanged. Line 2: `Welcome back. Last time (Thu 27 Nov): 3h 10m on Career, 2 tasks closed. One small next thing: Reply to landlord.` No count of missed days.
- **Block 2:** `Today` · `Nothing planned. Free 6h.` Under it: `Bring forward 2` and `Add a line`. The Now strip shows `Reply to landlord (15m)  [Start]`. No ribbon until there is at least one line or session.
- **Block 3:** rows whose area has fewer than 3 days of data show text instead of bars: `Career   last session 5 days ago · 3 sessions this month`. An area with nothing in 30 days shows one quiet line `Last session 40 days ago`. No empty charts, no zero bars.
- **Block 4:** with no epic ticked: one line `Tick "Show on Today" on an epic to follow it here.` With one: the same card, just with `Last session 19 days ago` as one more fact.
- **Block 5:** still works from weekday available times. If none are set: one line `Set the hours you have each weekday in Settings.` shown once.
- **Brand-new account (no areas):** only Block 1 with the big capture field, plus one line `Capture something. It takes five seconds.` Other blocks are hidden, not shown empty.

### Cuts versus my first draft
Eight area tiles, the Needs-a-look block, the planned/unplanned pair and the Day-ribbon block are gone as separate blocks. Ribbon is folded in, "needs a look" is a line in Block 1, planned-vs-unplanned is Area-page only.

## 4. FINAL top 5, ranked
1. **Today / Life at a glance** (blocks 1, 2, 3 first), default landing, replacing Home and merging the Day screen into it. Includes projected finish time and the Now strip with "Left off".
2. **Areas rows plus plain project facts** (block 3 and 4, and the same facts on the task panel): hours beside points, "first worked on / last worked on / hours", own-due-date pace in plain words.
3. **Shame-free re-entry lines**: Yesterday with rest counted, Welcome back, and all thin-data states. Cheap, and it keeps the app open in week 4 [adhd-21,22,23].
4. **Week ahead widget, then a read-only calendar feed** (feed on for the owner in week 2, one link, refreshed-at label).
5. **Project history chart** (weekly hours now, burn-up with scope line later), plus Area page and planned-vs-unplanned in Phase 2. Reminders stay as the narrow set: Morning screen is the digest, timer over-run line, one optional Android notification, capped.
