# ADHD advocate: rebuttal (after reading 02-skeptic and 03-designer)

Sources: [adhd-NN] = sources/adhd, [app-NN] = sources/apps.

## 1. Where I agree and change my mind

- **Week-4 logging is the real killer, and I had missed it.** Every number I proposed (per-area rows, "needs 1.2h/day", history charts, Yesterday line) exists only if the person keeps logging time. Apps are dropped for setup burden and shame, not for missing charts [adhd-21, adhd-23, adhd-29, app-21]. So I now say: the Morning screen's main job is to make the next timer one tap, and every block must look calm and complete when data is thin (a bad week, a gap). Welcome-back (my idea B) moves up, because it is the re-entry path.
- **No server-side reminders.** The skeptic's argument (a scheduler plus delivery plus quiet hours is operations work for one developer; a muted system gives false safety) beats my digest-push idea. I drop phone push as a Phase 1 item. The Morning screen is the digest: "Waking today: 2 snoozed. Timer running since 22:10". At most one local Android notification later, one per day, no repeats [adhd-20, adhd-22, app-18, app-19]. I also drop the timer-warning-with-bookmark prompt for now; the designer's capped over-run banner is the most I would accept.
- **Cuts that pay for the build.** I accept merging the Day screen into Morning, seeding fewer dashboards, and shipping or deleting the hidden half-built features. One in, one out is right.
- **No new First-step field, no wizard.** Already conceded; I keep "Left off at" only as the latest session note shown on the card.
- **Neutral project facts first.** The skeptic's task-panel version ("first worked on, last worked on, hours, own-due-date chip, weekly hours bar") is cheaper than my epic history and gives most of the value. I rank it above the burn-up chart.
- **"90%" is retired by all three of us.** Agreed. The testable promise (designer): on a bad morning, one screen tells you within 10 seconds what is next, what is waiting, and whether the day fits. The skeptic's owner checklist (do I still open Morning, capture, start one timer in week 4) is how to judge it.

## 2. Where I still disagree

**a) The designer's 12x12 Today grid is too much for a low-working-memory morning.** It has eight blocks (A to H) plus a 5-line plan, 8 area tiles with 14-day bars, 3 project cards, a ribbon, a week strip and a shelf. Even with no scrolling, that is a wall. People with ADHD freeze at choice overload [adhd-09, adhd-10]; the sources ask for "1-3 things" and a "Top 3" [adhd-27, adhd-28], not a dense dashboard. A glance is not a dense screen. The skeptic's budget of five blocks is closer, but I would go lower, to what a half-awake person can read in 10 seconds:
- Top strip: buffs, capture, inbox count.
- Big and central: today's plan with finish time and the Now strip with one big Start.
- One quiet line per area (not 8 tiles with sparklines): "Career 9h 40m this week · Admin 3h · Garden app last session 19 days ago".
- One line "Yesterday" and one short "needs a look" list capped at 3.
Day ribbon, week strip, planned-vs-unplanned bars and project cards go to a second click (the Area page and the calendar widget), not the landing screen. Rule: the landing screen has at most 5 blocks and at most about 12 separate facts, and everything past that is behind one click.
**b) Hide "needs a look" by default when empty and cap it at 3, because a long to-do-like list on waking is the thing that freezes people.**
**c) The area tile's per-area "last session 40 days ago" for quiet areas.** The designer argues out of sight is out of mind [adhd-08], and I agree, but showing eight areas every morning risks shame (RSD, [adhd-11, adhd-12]). I would show quiet areas only on the Area page and in the weekly review, and keep the landing line to areas with something in progress. Keep a per-project "hide facts" switch, as the designer offers.
**d) The skeptic would cut projected-finish and per-area planned-vs-unplanned as extra.** I disagree on finish time: it is the single best time-blindness hook in any competitor [app-14] and is plain arithmetic. Keep it. Planned vs unplanned by area can wait for Phase 2 (agree), because it needs a new metric.
**e) The skeptic's "no reminders, ever" is too strong.** Event cues are the evidence-backed form [adhd-07], and an in-app transition cue (timer past its planned time, shown when the app is open) costs almost nothing. I keep that one, capped.
**f) Calendar.** Both papers agree on the widget first, read-only feed later, no two-way sync. The skeptic waits four weeks of use before the feed; the designer wants the feed with the week strip. I side with the skeptic on timing: a stale feed the person trusts is worse than no feed, since it creates false safety. Show "last refreshed" whenever it does arrive [app-03, app-04].

## 3. Final ranked top 5

1. **Calm Morning screen as default landing (no scroll, at most 5 blocks):** buffs, plan with clock finish time, Now strip with one-tap Start, one line per area, Yesterday line. It replaces Home and the Day screen. M.
2. **Make the daily timer one tap and make thin data look calm:** the Start button on the Now strip, Welcome back after a gap (last time's facts, never days missed), Yesterday line that counts rest and admin. This is what keeps logging alive in week 4. S.
3. **Neutral project facts on the task panel and project card:** first worked on, last worked on, hours, own due date and "needs about 1.2h/day", weekly hours bar, no health label. S to M.
4. **Calendar month widget now, read-only feed only after a month of real use:** planned vs free per day, "last refreshed". S, later M.
5. **The cuts, as part of the same build:** merge Day into Morning, seed fewer dashboards, ship or delete hidden features. Less is a feature. S.

Moved to Phase 2: epic burn-up over time, planned-vs-unplanned by area, weekly facts review, Android "Now" widget, one local Android morning notification.
