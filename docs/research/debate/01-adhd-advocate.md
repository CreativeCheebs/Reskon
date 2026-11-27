# ADHD advocate: position paper

Role: ADHD advocate on the 3-person panel. Plain English. Cost: S = days, M = 1-2 weeks, L = a month or more.
Source numbers: [adhd-NN] = docs/research/sources/adhd/NN-*, [app-NN] = sources/apps/NN-*. Round-1 notes are cited by name.
Rules kept: no streaks, grades, scores or targets-as-scores; no netting of energy types; "on track" only against the person's own date or estimate and stated as fact; planned and unplanned side by side; capture never fails; maths on the server; web is desktop-only.

## The one idea behind all my answers

ADHD is mostly a problem of what is out of sight and not felt: time, intentions, effort already made. Reskon's best chance is to be the person's outside memory: one calm screen that says "here is where you are, here is what you did, here is what is next". Nearly all the data already exists [code-check-round2]. The work is to show it well, and to show it as facts that never judge.

---

## Ask 1. Calendar: two-way sync vs separate app vs dashboard widget

**Position:** A read-only calendar feed (a web link) that shows appointments inside the Day Planner and removes their minutes from "Available". No two-way sync, no calendar product. A month widget on the dashboard comes first, because it is cheaper.

**Why:** Time blindness means the person must see appointments next to their own plan, or they double-book [adhd-04, adhd-05, adhd-27]. Event cues beat clock cues [adhd-07]. Two-way sync breaks in ugly ways: slow refresh, deleted on one side, one calendar only [app-01, app-02, app-04, app-06]. A read-only feed that cuts free time is the cheap win (apps INDEX, pattern 1). Show "last refreshed" so a slow feed does not look like a bug [app-03].

**On screen:**
- Day Planner top line: `Today · 3 appointments (10:00 Dentist, 13:00 Call, 16:30 School pickup) · Available: 3h 15m after plan`
- Month widget: each day shows `plan 4h 30m · free 1h 10m`, and `over by 40m` in plain words when the plan is bigger than the day.
- Footer: `Calendar feed refreshed 8 min ago`.

**Cost:** widget S (the day-summaries call exists and nothing uses it). Read-only feed M (fetch, parse, one link per user, no write-back).

---

## Ask 2. Are things in life progressing? Epics show no progress over time

**Position:** Yes, build it, as a plain history line per epic: "done so far, by week". No target line and no verdict.

**Why:** Long goals need near milestones and visible progress [adhd-18, adhd-21, adhd-29]. A person who feels "I did nothing" needs evidence that grows. Epics only show a snapshot today, and the status log could feed a history [code-check-round2 item 3]. Jira's burn-up (done vs total, with a scope line) and ClickUp's rollups are the pattern [app-08, app-09]. Never a health label: Linear's on-track/at-risk/off-track is exactly what we may not copy [app-07, skeptic-cuts].

**On screen:** under an epic: `Garden app: 9 of 20 tasks done · a month ago 4 of 18 · 2 tasks added since`. A small step chart beneath: done count by week, plus a second line for the total, so growth in scope is visible and not mistaken for failure.

**Cost:** M. Needs "done by date" rebuilt from the transition log, on the server.

---

## Ask 3. Per-area dashboard

**Position:** One seeded "Areas" dashboard, not a page per area. Each area is a row of facts. Planned and unplanned are two bars side by side. Hours always sit beside points.

**Why:** Admin and boring work are invisible, so the person feels they did nothing [adhd-12, adhd-15; adhd-symptoms-and-helps section 4]. Points per day per area already works (group by day, split by area) [code-check-round2 item 2]. Planned vs unplanned data exists but no metric reads it, and plan metrics have no area dimension today [code-check item 4]. Hours beside points is the honest answer to the skeptic's gaming worry.

**On screen (one row per area, same layout each time):**
- `Career · today 3h 20m · 41 pts · last 7 days: 14h 10m, 160 pts`
- `Admin · today 1h 05m (planned 40m · unplanned 25m) · last 7 days: 4h`
- `Side projects · today 0h · last 7 days: 6h 30m over 3 days`
- `Garden app (long-wanted project): started 41 days ago · 12h logged · 9 of 20 tasks done · due Mar 1 → needs 1.2h/day to finish by then`
- Never: a ranking of areas, a percent of planned, an "admin ÷ career" figure.

**Cost:** seeded dashboard from existing metrics S. Planned-vs-unplanned by area M. The project row reuses the existing pace chip logic plus "days since first started" (already derived) S-M.

---

## Ask 4. Reminders beyond buffs and debuffs

**Position:** A few, narrow, from existing signals: one morning digest, plus one soft wrap-up warning on a running timer. Opt-in. No general nag engine. No overdue counts pushed to the phone.

**Why:** Prospective memory fails; cues tied to events work better than clock pings [adhd-07]. Repeated identical pings get tuned out [adhd-20, adhd-22, app-18, app-19]. The skeptic is right that push is an ongoing operations burden and a muted system is worse than none [skeptic-cuts]. So I cap it, but keep the core: a transition cue is the one reminder with a real case.

**On screen:**
- Morning digest, inside the app first (the Morning view, ask 5): `Wakes today: 2 snoozed tasks · 1 blocker cleared (Quote approved) · Timer left running since 22:10`.
- One soft warning on a timer: `Planned block ends in 10 min. Bookmark where you are?` with `Keep going` as an equal button.
- Phone, later: the same digest as one Android notification, off by default.
- Wording always factual and kind: never "you missed", never a count of failures.

**Cost:** in-app digest S (date maths on read). Timer warning S. Android notification M (permission, scheduling, quiet hours).

---

## Ask 5. No-scroll "wake up and see where life is going" view

**Position:** The highest-value item. A fixed-height screen, no grid to edit, no scroll. Everything else is one click away.

**Why:** Out of sight is out of mind [adhd-08]. One home base, make time visible, Top 3 [adhd-27, adhd-28]. Choice overload at the start of the day freezes people [adhd-09, adhd-10]. Projected finish time is the best time-blindness hook seen in any competitor [app-14; competitor-teardown, Llama Life]. The skeptic's "one in, one out" rule holds: this view replaces hunting across Home and the off-by-default Day screen; it adds nothing to Home [skeptic-cuts].

**On screen (fixed layout, four blocks, top to bottom):**
1. `Buffs and debuffs in force: Bad sleep · Deadline week` (existing chips).
2. `Today: 3 things`, the planned lines with clock times, then `Done by 15:40 · 1h 10m free after`. Button: `Keep this plan`.
3. `Where life is`, one line per area from ask 3: `Career 3h 20m · Admin 1h 05m · Side projects 0h · Garden app day 41, needs 1.2h/day`.
4. `Yesterday: you logged 6h 15m, 78 pts, closed 4 tasks.` One line, facts only, rest included.

It fits one window. If the plan has more than 5 lines it says `+3 more` and links out, so the screen never grows.

**Cost:** M. A layout plus one server answer that bundles existing numbers. Finish time is plain arithmetic on planned minutes and the clock.

---

## Ask 6. The CEO's hope for "90%"

**Position:** Do not promise a percent. Say what is true.

**Why:** No source measures it. ADHD differs by person and by day; medication, sleep, exercise and therapy are outside an app (adhd-symptoms-and-helps, "Gaps and honesty"). People drop apps over setup burden, streak guilt and shame [adhd-21, adhd-23, app-21]. The app must never claim to treat ADHD. The evidence is mostly clinician writing and personal accounts; no controlled trials on calendars or timers (adhd INDEX, gaps).

**What is honest to say:** Reskon can cut the software-shaped friction: forgetting what you were doing (capture, bookmark), not seeing time (finish time, calendar), not seeing effort (Yesterday, history), too many choices (3 things). Those are real and reachable. The deeper problems (starting, emotion, energy) are only eased, on good days, by a calm screen that does not shame. A fair promise: "fewer bad days start with a blank, scary screen", not a number. Build each piece cheap and easy to remove.

**Cost:** n/a.

---

## My own ideas (max 5)

### A. "Left off at" bookmark
**Position:** When a timer stops or the person switches task, offer one optional line: "Left off at: ___". Show it on the card and in the Morning view.
**Why:** Re-entry after a gap is the hard part [adhd-07, adhd-26]; prepared-but-never-started stalls [adhd-25]. The skeptic rejects a new First-step field because it costs schema and every form [skeptic-cuts]. Reply: no new field, store it as the session note and show the latest note line on the task.
**On screen:** card: `Quote for kitchen · Left off: waiting on second price, call Dan`.
**Cost:** S.

### B. "Welcome back" after a gap
**Position:** After 3 or more days with no session, the Morning view opens with last time's facts, never days missed.
**Why:** Shame and streak guilt end app use [adhd-21, adhd-22, adhd-23, app-23]. Re-entry without penalty is what peers ask for (adhd-symptoms-and-helps section 5).
**On screen:** `Last time (Tue): 3h 10m on Career, closed 2 tasks. One small next thing: Reply to landlord.`
**Cost:** S.

### C. Proof of effort in the Yesterday line, rest counted
**Position:** The Yesterday line always includes rest, sleep, walks and admin, because they earn points like everything else.
**Why:** Invisible effort feeds "I did nothing today" [adhd-12, adhd-15, adhd-14]. This is Reskon's hidden strength.
**On screen:** `Yesterday: 6h 15m logged · 78 pts · 4 tasks closed · includes 1h 30m walking and 45m admin`. No arrows up or down, no ranking.
**Cost:** S.

### D. Weekly facts review as a plain checklist screen
**Position:** One screen, once a week, listing what already exists: stalled, snoozed waking, blocked, incomplete, what moved this week per area. No chat.
**Why:** Admin pile-up and prepared-never-started [adhd-25, adhd-09]; Nirvana-style review without the AI chat (competitor-teardown). The skeptic backs the plain checklist [skeptic-cuts, Phase 1].
**On screen:** `This week: Career 18h · Admin 3h 20m · Side projects 6h 30m. Still stuck: 2 tasks (oldest: 11 days in Waiting). Waking next week: 3.` Nothing red.
**Cost:** M.

### E. Android home-screen widget "Now"
**Position:** A phone widget showing the current line, its clock finish and one-tap Start/Stop, plus a capture button.
**Why:** The help must be where the person is [adhd-08, adhd-28]. Widget reviews show people want quick add and a Today list [app-15, app-17]. The skeptic says web-only features half-work on the phone; this one is phone-native.
**On screen:** `Now: Admin: pay council tax · 12 min in · done by 15:40` and a `+` button for capture.
**Cost:** M.

---

## My TOP 5, ranked

1. **No-scroll Morning view** with clock finish time (ask 5). M. Highest value per line of code.
2. **Calendar widget, then a read-only feed** (ask 1). S then M. Stops double-booking and shows the shape of the week.
3. **Areas dashboard with the long-wanted project row** (ask 3). S to M. Answers "I did nothing" and "is my project alive?" in one look.
4. **Progress over time for epics** (ask 2). M. Evidence that grows.
5. **Yesterday line + Welcome back + Left-off bookmark** (ideas A, B, C). S together. Cheap and shame-free; they keep the app in use in week 4.

Reminders (ask 4) stay narrow and in-app first; phone notifications wait until the in-app digest proves it is read.
