# Debate 09 — skeptic, round 3 (lived-experience evidence)

Read: [lived-experience README](../sources/lived-experience/README.md) (cited as [LE #n] for its pattern numbers),
[07-owner-decisions](07-owner-decisions.md). Earlier: [02](02-skeptic.md), [05](05-skeptic-rebuttal.md).
Caution the note itself makes: one very careful self-tracker is not a typical user. I use it to
test the plan, not to expand it. Cost: S = days, M = 1-2 weeks.

## 1. What this confirms

- **My week-4 point, hard.** Logs and journals go blank on exactly the bad days, and tracking
  lapses then take days to restart (9 of 16 batches) [LE #8, Tools]. A blank day looks the same
  as rest or drift. Input dies when the person most needs the record. So any feature that needs
  typing on a bad day is a feature that will not be used on a bad day.
- **Long lists become failure lists.** 15-20 item habit lists were switched off together (7 of 16);
  nagging made the person angry; comparing totals made things worse [LE #5, "did not help"].
  This backs the owner's choices: five lines on Today, areas picked by the owner, no streaks.
- **Reminders: my narrow stance holds.** The person asks for nudges but also says nagging and
  notification checking hurt [LE #4, README "disagrees"]. Off by default, quiet, capped.
- **A silent timer failure is worse than no timer** (3 batches). Reliability of the running timer
  matters more than any new reminder. Reskon's timers already survive closing the app; keep a test for that.
- **Phase 1 already fits.** Today capped at 5, "Left off at", Yesterday line, Welcome-back,
  thin-data states, finish time. I see no reason to reopen the four owner decisions.
  (Decision 3, quiet areas as one grey sentence, is exactly right for a bust week.)

## 2. The new ideas, one by one

| Idea | Verdict | Why (week-4 and upkeep test) |
| --- | --- | --- |
| 1 Rest / low-day marker | **Pass, smallest form** | Fixes "blank = silence" [LE #8, #5]. But it must be ONE tap offered on the Welcome-back line, never a form. Prefer reusing what exists (a rest-type session, or a state chip) over a new table. Grey mark, never a zero bar. S. |
| 2 Low-day plan (set-ahead minimum list) | **Cut for now** | Needs the person to build a list beforehand; plans made when exhausted fail [LE "did not help"]. The Today cap of 5 already shrinks the day. Revisit after Phase 1 is in daily use. |
| 3 "Day ends at" line | **Pass, plain line** | Sleep drift is the biggest gap (16 of 16) [LE #2]. The ribbon already runs to a late hour; one owner-set time shown as a plain line beside "finish about 17:40". No alarm, no goal, no streak: a bedtime target alone becomes another thing to fail. S. |
| 4 Timer planned-end + confirm | **Simplify** | A prompt at timer start adds a decision at the hardest moment [LE #7]. The plan line already has planned minutes, so the end time is free. Keep only the agreed over-run line with "keep going / stop" and log real time either way. No separate dialog. |
| 5 Session without a task | **Pass if it already works, otherwise S** | Work that happened should show up [LE #8, "ghost work"]. First check whether a session can already be saved with only an area; if yes, it is just a button on Today. Cut the "once-asked question about long unlogged gaps": it is a nag. |
| 6 End-of-day list | **Pass as a link, not a feature** | The journal widget and Copy as Markdown already draft the day from sessions and notes. Link the Yesterday line to it. Cut the new per-task editable "what I did" line (a second place to write on a bad day). |
| 7 Stuck state + swap | **Cut** | New field, reason picker, prompt: the wizard I already cut. Split, snooze and start-timer exist. |
| 8 Waiting-on lane | **Pass as configuration** | A user-made status ("Waiting on someone") plus existing time-in-status and alert-after-days already give a neutral age. Add a line to the docs, no code. |
| 9 Whole-week shape strip | **Pass, merged** | One registry measure (points and hours by day, no split). Not a new block: merge with the week-ahead strip (see 3). Cut the sentence "3 days over 6h, then 3 under 1h": computed commentary on a person's week is judgement, even in plain words. State chips go on separate lines. |
| 10 More reminders | **Cut** | Only the agreed timer over-run line and one optional phone digest. A wind-down alarm adds another thing to ignore, and phone notifications are the checking trigger the person names [LE #4]. The "day ends at" line is the passive version. |

Small extras: **undo after deleting a task** (tool failures lost work, 5 of 16). SPEC says deleting mostly hides, so
check if undo is already one click; if not, S and worth it. A pinned "what works for me" card: a nice
idea, but it is a free-text page, so it belongs to a note widget, not Today.

## 3. Revised Phase 1 additions (max 3) and what comes out

**A. A blank day is a choice, not silence.** One-tap "Rest / low day" on the Welcome-back and thin-data
lines (ideas 1 and 5); Yesterday line links to the existing journal (idea 6). Grey mark in the strips. S.

**B. Plain time facts on the ribbon.** The owner's "day ends at" line (idea 3) and the timer end time
filled from the plan line, with the over-run line and "keep going / stop" (idea 4). Wording of the
"over by 1h 20m" line stays a plain fact; no new setting for it (every setting is upkeep). S.

**C. One "whole shape" strip.** Daily total hours for all areas, past 7 days on the left, planned and
calendar events for the next 7 on the right, state chips beneath (ideas 8-9 of the evidence, idea 9 here). M for the metric plus strip.

**What comes OUT to pay for them:**
1. **The separate week-ahead strip.** C replaces it; one strip instead of two.
2. **The separate "since you last looked" line.** Already folded into Yesterday / Welcome-back; do not build both.
3. **Default area tiles: show 3 on first run, not up to 6.** Owner picks more. Fewer empty bars on a bust week.
4. **Day ribbon detail:** ribbon shows only logged blocks, the "now" line and the end-of-day line in Phase 1.
   Planned outlines, calendar greys and the per-area planned-vs-unplanned stay Phase 2.
5. **Idea cuts above (2, 7, 10 and the extra prompts)** stay out, so nothing new enters Phase 2 by the back door.

Still Phase 2, on evidence only: planned-vs-unplanned by area, epic scope/done chart, one Android digest,
Android widget. My first-paper cuts (finish retiring the ceilings screens, fewer seeded dashboards,
ship or delete the hidden Stuck/Drift code, trim chart types) still pay for Phase 1; the owner has not decided them.
