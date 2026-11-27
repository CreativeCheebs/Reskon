# Debate 05 — skeptic rebuttal

Read: [01-adhd-advocate](01-adhd-advocate.md), [03-designer](03-designer.md). My first paper: [02-skeptic](02-skeptic.md).
Tags: [adhd-NN] / [apps-NN] as before. Cost: S = days, M = 1-2 weeks, L = a month+.

## 1. Where I agree now (and what changed my mind)

- **Morning replaces Home. Agreed, and it settles my "one in, one out" worry.** The designer
  says it outright (rule 1): the new screen takes Home's place and the "Keep this plan" job.
  I asked for that. No fourth place to look.
- **Calendar: I now put the feed AHEAD of the month widget.** I said widget first, feed after
  four weeks. Two things changed that. (a) A widget built only from planned minutes cannot show
  a dentist appointment, so it does not fix double-booking; only the feed does [adhd-07, adhd-04].
  (b) The designer's design removes my main objection: no scheduler, no sign-in with Google. The
  server fetches the link when Today opens and caches it for 15 minutes, read-only, with
  "refreshed 09:12" shown [apps-03, 04]. That is cheap and fails quietly. New condition: ONE link
  per person to start, and the fetch must refuse addresses inside the home network (a pasted
  link is a way to make the server call things it should not). Cost M.
- **"Left off at" via the session note (advocate A). Yes.** No new field, which was my whole
  objection to a First-step field. Show the latest note on the card. S.
- **"Welcome back" (B), "Yesterday incl. rest" (C) and the designer's "Since you last looked"
  are one line, not three.** Merge them: "Last time (Tue): 3h 10m, 2 tasks closed. Next small
  thing: Reply to landlord." Facts, no days-missed count [adhd-21, adhd-22, adhd-23]. S.
- **Project card with "Show on Today", default off, no naming rules (designer F). Yes.**
  "Not started, created 62 days ago, 0 sessions, [Plan it today]" is exactly my 3b, in grey.
- **Reminders: the advocate and I now agree.** In-app digest first, one soft timer cue, one
  optional Android digest later [adhd-20, adhd-22, apps-18, 19].

## 2. Where I still disagree

**a) The designer's 12x12 grid with 8 area tiles is too much.**
Blocks A to H add up to a dashboard: plan, ribbon, week strip, 8 tiles with 14-day bars, 3
project cards, needs-a-look, planned vs unplanned. That fails the designer's own ten-second test
and the "choice overload" point they cite [adhd-09, adhd-10, adhd-27].
- **Cut the day ribbon (C).** It repeats the plan list and the week strip.
- **Cut block H from Phase 1.** It needs the new metric and repeats the Admin tile's
  "planned 4h, unplanned 1h 30m" line. Phase 2.
- **Area tiles: opt-in, max 6, not 8 always-on.** A wall of "Last session 40 days ago" across
  eight quiet areas is a shame board, which the designer says they want to avoid [adhd-11, adhd-22].
  Same "Show on Today" switch as projects. Hours beside points stays.
- **No separate Area page in Phase 1.** A tile click can open the existing board or Sessions
  screen filtered to that area. A new fixed page is another screen to build, keep and carry to the phone.
- **The 1440x900 assumption.** Many laptops are 1366x768, or smaller after display scaling.
  A fixed twelve-row grid either scrolls or crushes text. Rule: when space is short, whole
  blocks drop off in priority order (never scroll, never shrink below 12px). Needs checking on a small window before sign-off.
- Net: five blocks, in this order of survival: plan + Now + finish time; needs-a-look + last-time line;
  project cards; area tiles; week strip. Status strip always stays.

**b) Epic burn-up: facts yes, the full chart not yet.**
- Keep: the facts panel and the weekly-hours strip (designer section 4). The strip is the best
  part: it shows effort in a week when nothing closed [adhd-12, adhd-14]. It needs only the
  hours-by-task filter. S to M.
- **Cut both dotted lines** ("steady pace to due date" and "at last 4 weeks' pace, finishes 12 Mar").
  A projected finish date is a forecast; the day it passes the due date it behaves like a red
  grade, whatever the colour. The spec allows "on track" only as fact against the person's own
  date. "Needed to finish by due: 3.8h a week" is already that fact [apps-07].
- **Scope line and Done line: phase 2, only after the facts panel is used.** Rebuilding done-by-date
  from the log is the M-sized part, and the designer admits deleted children corrupt past scope.
  Jira's burn-up is a team-sprint tool [apps-08]; Reskon epics are a handful of personal projects.
  The advocate's cheaper line ("9 of 20 done, a month ago 4 of 18") is the version I would try first, once history exists.

**c) iCal: now or after 4 weeks?** Now, but in the small form above (one link, on open, grey
lines, subtracts from Available, no write-back). What stays at "after proof": a second link, free/busy
options, anything that writes. The kill rule applies to the feed too: if Today is not opened daily after a month, remove it.

**d) Fact line "No session logged since 09:40" (designer, strip A).** Cut. On every screen, all
day, it is a nag in plain wording and reads as being watched. Same for repeat Android notifications
(designer asked up to two) [adhd-22, apps-19]. I accept one in-app timer cue and one daily phone digest.

**e) Android widget (both of you).** Real value, but phone widget complaints are the classic
failure: not loading, lines vanishing, overlapping timer text [apps-15]. Phase 2, after Today has
proven itself on web, and only with a test on a real phone. M.

## 3. Final ranked top 5

1. **Today / Morning screen replacing Home**, five blocks and no scroll: plan + Now + clock finish time; "needs a look" + last-time line; opt-in project cards; opt-in area tiles (max 6, hours beside points); week strip. Drops the ribbon and planned-vs-unplanned. M.
2. **Project facts**: card line, "not started" state, "Left off at" note, weekly-hours strip; no forecast lines. S to M.
3. **Read-only calendar feed, one link, fetched on open** + week strip. M.
4. **The cheap shame-free lines**: last-time line (welcome back, yesterday incl. rest), in-app digest, one soft timer cue. S.
5. **The cuts** from my first paper (merge Day into Today, seed fewer dashboards, ship or delete hidden features, finish retiring ceilings, trim chart types). Less is a feature and it pays for 1 to 4.

Then, on evidence only: planned vs unplanned by area; epic scope/done chart; one Android digest; Android widget.
