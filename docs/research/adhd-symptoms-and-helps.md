# ADHD symptoms and what actually helps — notes for Reskon

Plain-English research for the ADHD-coverage question. Read with `SPEC.md` (what Reskon does now), `docs/decisions.md` (why), and `docs/next-phase.md` (open work).

Rule kept throughout: support the brain by putting things *outside* it — visible, timed, already decided — and never by shaming, grading, streaks, or targets. That matches Reskon's existing rules: everything counts, no types subtracted or divided, no grades, warnings only for a limit the person set themselves.

## At a glance

| Symptom | What actually helps | Reskon feature (plain name) | Avoid |
| --- | --- | --- | --- |
| Time blindness | Make time visible and external: shrinking-disk/bar timers, transition warnings, compare guessed vs actual time | **Visible timer + Planned vs Actual on Today** | A number-only countdown, one deadline alarm |
| Working memory: "out of sight, out of mind" | Capture the second a thought arrives; keep it where you will see it when you can act | **One-tap Capture/Inbox (already built) + Now list** | Needing to file/sort before saving; hidden lists |
| Executive dysfunction: cannot start | Shrink first step to one physical move; separate starting from finishing; written bookmark | **First step field + Start for 5 minutes** | Big planning forms, priority maths before starting |
| Decision overload / choice paralysis | Pre-decide; let the app offer 1–3 things, not everything | **Morning: 1–3 things, no scroll (already partly in Day Planner)** | Infinite board as the morning home page |
| Rejection sensitivity, shame, low confidence | Facts without judgement; proof that effort happened; re-entry without penalty | **Proof of effort: Done list + Journal (already built)** | Streaks, red missed-day marks, productivity scores |
| Hyperfocus: cannot stop/switch | Plan the exit before starting; gentle 30/10-min warnings, bookmark where you stopped | **Focus timer with soft landing (bookmark + next step)** | Abrupt blocking, forced breaks, guilt counters |
| Boring admin piles up | Body doubling (work beside someone, even silently online), boring-task batching | **Body-double session link/timer (link out, do not build video)** | Gamified leaderboards; building chat/video in Reskon |
| Emotional/state blindness on the day | See today's state before planning; match plan size to the day | **States on morning view (already: buffs/debuffs)** | Rest-as-reward framing; a state changing any score |

Details and sources follow. "Already built" means the SPEC already describes it; the gap is usually prominence, not a new system.

---

## 1. Time blindness — "now and not now"

**What it feels like.** Time is not felt passing. Five minutes and two hours feel the same until a deadline is suddenly here. Estimating how long something will take is unreliable, so plans based on feel collapse.

**What helps.** Do not train the inner clock; replace it. Visual timers that show time *shrinking* (a coloured disk or bar), several transition alarms (30, 15, 10 minutes before leaving a task), clock times instead of durations ("start at 10:00", not "in 20 minutes"), and checking your own history (guessed 30 min, took 90 min) to learn your personal multiplier. ADDitude and clinician sources agree on this, and Barkley's model treats time sense as a core executive problem, not laziness.

**For Reskon.**
- Add a visible shrinking bar/disk to the existing Planner timer, on web and phone, that stays on screen while it runs.
- Warn in steps before a planned block ends (for example 10 minutes, then "wrap up now"), not one hard stop.
- On a task/session, quietly show *you guessed X, last time this took Y* from logged history (the server already has estimates vs logged and pace). Name: **Planned vs Actual**. This also serves the per-area and planned-vs-unplanned ideas without a calendar clone.
- Judgement on the user's calendar idea: Reskon does not need to *be* a calendar. A read-only calendar *widget*/sync that shows fixed appointments beside the Day Planner would stop double-booking; a full editable calendar is bloat and a second source of truth. Keep tasks dateless by default; only the day plan has times.

**Avoid.** Pomodoro streaks, "you broke focus" messages, importing every calendar event as a task, and estimating for the person without showing the history it came from.

Sources:
- [ADDitude — Losing Track of Time? How to Manage ADHD Time Blindness](https://www.additudemag.com/losing-track-of-time-adhd/)
- [Simply Psychology — Time Blindness in ADHD: evidence-based strategies](https://www.simplypsychology.com/articles/adhd-time-blindness-management)
- [Kind Mind Psychology — ADHD and Time Blindness: external cues, transition alerts](https://www.kindmindpsych.com/adhd-time-blindness/)
- [ADHD Wiki — Externalizing time](https://adhdwiki.org/en/strategies/externalize-time/)

## 2. Working memory — the leaky notepad

**What it feels like.** Holding a thought while doing something else fails: walk into a room and forget why, lose a task the moment it leaves the screen, intend to do something "later" and it is gone. Research summaries (Barkley 1997/2012; Rapport et al.) place working-memory/central-executive weakness at the centre of ADHD; the reliable fix is externalisation, not memory drills.

**What helps.** Get it out of your head *the second it arrives* (one capture spot, voice or one line), keep reminders where they will be seen at the moment of action, write down even well-known routines, and chunk information into small visible pieces. CBT adapted for ADHD (Solanto's protocol) and stimulant medication are the clinical supports; sleep loss sharply worsens capacity, so the app must never punish a bad night.

**For Reskon.**
- Capture/Inbox already does the hard part (`SPEC.md` §7: Ctrl/⌘+K, Ctrl/⌘+I, never fails when the model is down). Protect it: capture must stay under a few seconds, with sorting later. Any new feature that adds required fields to capture harms the most important screen.
- Add a tiny **Now** strip — the task you are on, its first step, and the timer — pinned on the morning/no-scroll view and the phone's Today, so the current intention survives switching screens.
- Snooze already externalises "not now" without deleting; keep it prominent over archiving.

**Avoid.** Multiple inboxes, mandatory area/tag/estimate at capture, "review your inbox" nag counts, and hiding snoozed/blocked work so completely it is forgotten (keep the counts visible, as the board already does).

Sources:
- [Evidence Digest — ADHD and Executive Function: what the evidence shows](https://evidencedigest.com/hub/adhd-executive-function/)
- [Inchli Research — Out of sight, out of mind: working memory and capture](https://inchli.com/research/neurodiversity/adhd-working-memory-and-capture/)
- [Foco — Working Memory and ADHD (Barkley, Solanto, externalisation)](https://www.tryfoco.com/working-memory-adhd/)
- [Simply Psychology — ADHD Executive Dysfunction in Daily Life: externalize everything](https://www.simplypsychology.com/articles/adhd-executive-dysfunction-daily-life)

## 3. Executive dysfunction — cannot start, plan, or switch

**What it feels like.** Knowing what to do and being unable to begin ("task paralysis"). Three common flavours: the job feels huge and shapeless, choosing between jobs stalls everything, or there is no concrete first action. Shame afterwards makes the next start harder.

**What helps.** Shrink the first step until it is physical and cannot fail ("open the form", not "do taxes"), separate starting from finishing with a short reversible trial (2–5 minutes), and leave a written bookmark of where you stopped so restarting costs nothing. Let something else decide when choosing is the wall. Timers with an exit ramp help because the commitment is small.

**For Reskon.**
- One optional field per task: **First step**. Show it on the card/Now strip and in the morning view; subtasks already exist for bigger breakdowns, so do not add a second breakdown system.
- A **Start for 5 minutes** button on a task: starts the existing timer; at the end it asks only "keep going, bookmark, or stop?" and saves the bookmark as the new First step. No failure state if you stop.
- Carry-forward/Bring forward in the Planner already reduces morning planning to one tap; keep the default morning action to *Keep this plan*.

**Avoid.** Requiring estimates, priorities, or splitting before starting; auto-generated 20-step plans from a model; "overdue" pile-ups presented as a wall of red. Overdue/Stalled chips exist — keep them factual and few.

Sources:
- [Open ADHD — Task Initiation: why starting feels so hard](https://open-adhd.org/guides/adhd-task-initiation-and-procrastination/)
- [Clearpath — ADHD Task Paralysis: shrink the first step, two-minute door](https://clearpath-guides.com/articles/adhd-task-paralysis-how-to-start/)
- [Whit — Task Paralysis: what helps first (table)](https://www.getwhit.com/blog/task-paralysis/)
- [Evidence Digest — ADHD and Executive Function](https://evidencedigest.com/hub/adhd-executive-function/)

## 4. Decision overload and the admin pile-up

**What it feels like.** Bills, forms, bookings, renewals: boring, shapeless, no reward until done, each one small, together paralysing. Seeing the whole board in the morning can itself freeze the day.

**What helps.** Fewer choices at the moment of action (1–3 things for today), pre-made routines for repeat admin (rounds already model this), batching boring jobs into one sitting, and body doubling (next section). Clinician and peer sources converge on "make the list tiny and visible" over any prioritisation formula.

**For Reskon.**
- Build the user's no-scroll morning view from pieces that exist: Day Planner list (max the planned lines), states in force, Now/timer, and *one* next unplanned thing. Name: **Morning (no scroll)**. Everything else is one tap away, not on this screen.
- Keep Rounds (`SPEC.md` §4.17) as the repeat-admin engine — next round starting snoozed is exactly "admin comes back when due". Do not add recurring-task scheduling on top.
- Per-area dashboard idea, judged: points/day and planned-vs-unplanned *by area* is a fair chart from existing metrics (hours/points by area, planner planned vs `unplanned_logged_min`). Build it as dashboard widgets, not a new per-area screen; and never as a ranking of areas.

**Avoid.** Eisenhower/priority autopilot, a morning page that needs scrolling or choosing among dozens of tasks, and counting admin as lower-value (breaks "everything counts").

Sources:
- [NanoDo — ADHD task paralysis: shrink the list to 1–3 for today](https://nanodo.app/en/focus/adhd-task-paralysis)
- [Differently — ADHD Task Paralysis: overwhelm, let something else decide](https://differently.work/adhd-task-paralysis.html)
- [SafeSpace Counseling — Why time management is so hard with ADHD: break into visible steps, external time cues](https://www.safespacecounseling.com/post/why-time-management-is-so-hard-with-adhd-and-what-actually-helps)

## 5. Rejection sensitivity, shame, and invisible effort

**What it feels like.** Perceived criticism or failure lands far harder (rejection sensitive dysphoria, described by Dodson; clinicians call it near-ubiquitous in ADHD). A lifetime of corrections becomes shame: mistake → shame → avoidance → more pile-up. Much effort is invisible — hours spent, partly-finished work, rest that made work possible — so the person and others see only the missed item. Note: RSD is a clinical/peer term with a thinner trial base than executive-function research; treat it as lived-experience evidence, not settled diagnosis.

**What helps.** External proof that effort happened, feedback that is factual and private, easy re-entry after a gap (no penalty, no "broken streak"), and naming the shame spiral so a slip stays a slip. Peer sources are strong on: done lists, "did" lists instead of only to-do lists, and reviewing the week as facts.

**For Reskon.**
- This is Reskon's hidden strength: points for *every* energy type, stored session points, Journal widget, Copy as Markdown, and "no targets, streaks or grades" (`SPEC.md` §1). Name and surface it: a **Proof of effort** widget/view — today/this week you did X (hours, points, sessions, tasks closed), including rest and admin, with notes. That covers "life-progress beyond epics": progress is effort across life areas over time, not only epic completion.
- After a gap, the first screen should say what was done last time and offer one small next thing — never days missed.
- Buffs/debuffs already explain a hard day beside the numbers without changing them; keep that rule for any confidence feature.

**Avoid.** Streaks, grades, red missed days, work÷rest or productivity rates (already banned by `TestNoMetricNetsEnergyTypes`), sharing/comparing with other people, and "you were inactive" reminders. A reminder that shames is worse than none.

Sources:
- [Psych Central — ADHD: When Criticism and Rejection Hurts (RSD)](https://psychcentral.com/adhd/adults-with-adhd-when-youre-super-sensitive-to-rejection)
- [Harder — Rejection Sensitive Dysphoria and Habits (Dodson)](https://harder.pro/blog/rejection-sensitive-dysphoria-adhd-habits.html)
- [Peggy Cheyo — RSD: the shame spiral (mistake → shame → avoidance → paralysis)](https://peggycheyo.com/rejection-sensitivity-dysphoria-the-hidden-shame-spiral-in-adhd/)
- [Arizona Mental Wellness — Why shame and self-concept matter in adult ADHD](https://arizonamentalwellness.com/Blog/neuro-shame-self-concept-impulsivity.html)

## 6. Hyperfocus — cannot stop or switch

**What it feels like.** Locked-in attention on something interesting; hours vanish, meals/messages missed, then exhaustion, disorientation, and guilt — especially if the focus was not the planned thing. The problem is not focus; it is not choosing it and not being able to leave it.

**What helps.** Plan the exit *before* starting: a time boundary, alarms with warnings (30 and 10 minutes) and a gentle transition ritual, a 2-minute wrap-up that bookmarks where you stopped, and basic needs in reach. Sudden interruption feels jarring and can trigger irritability, so warnings must be soft and early.

**For Reskon.**
- Same timer as §1, with a **soft landing**: warning → "bookmark where you are" prompt → the next planned thing's first step. The bookmark uses the First step field from §3, so hyperfocus protection and task initiation are one feature, not two.
- If a timer runs far past its planned block, show a factual chip ("3h on X, planned 1h") with Bookmark/Keep going — never auto-stop, lock, or count it against the person.
- Reminders beyond buffs/debuffs, judged: only *transition* and *re-entry* reminders earn their place (before a block ends, at a planned switch, "you left this here"). Do not build a general nag engine.

**Avoid.** Forced breaks, app blocking, guilt totals ("5h wasted"), and treating hyperfocus only as a fault — it is also how big work gets done; Reskon should steer it, not punish it.

Sources:
- [WebMD — How to Use Hyperfocus to Your Advantage: decide duration first, set an alarm](https://www.webmd.com/add-adhd/ss/cm/slideshow-adhd-hyperfocus-tips)
- [Unstuck — ADHD Hyperfocus: warning, check-in, hard stop; guilt afterwards](https://www.unstuck.day/blog/adhd-hyperfocus)
- [Peggy Martin LPC — ADHD Hyperfocus: transition rituals, 30/10-minute warnings](https://PeggyMartinLpc.com/blog/adhd-hyperfocus/)
- [Neurosity — What Is Hyperfocus? The crash and guilt on exit](https://neurosity.co/guides/what-is-hyperfocus-adhd)

## 7. Body doubling — starting beside someone

**What it feels like.** Starting and staying on a boring task is far easier when another person is present, even silently doing their own thing. It supplies the external presence working memory and initiation need.

**What helps (and its limits).** Peer evidence is unusually strong: in a 2026 CHIWORK study of 114 r/adhd posts and 3,276 comments on working from home, virtual body doubling was the single most-mentioned strategy (64 mentions). Small studies report faster finishing and longer focus with a body double. Honest limit: there are no large randomised trials, and it does not work for everyone or every task. Admin nights (everyone doing bills/forms together) are the classic boring-task use.

**For Reskon.**
- Do **not** build video, chat, or matching. One small thing earns its place: a **Body-double session** is just a labelled timer/plan line ("Admin, 50 min, with Alex") plus, at most, a link out to the call the person already uses. Reskon stays a task board and time log; presence comes from outside.
- A shared "I am focusing now" state between two Reskon accounts would be a bigger, later choice for the owner — it touches accounts and privacy, so it is not assumed here.

**Avoid.** Leaderboards, public focus rooms, streaks with a partner, and anything that turns a support into surveillance or RSD fuel.

Sources:
- [Reassign — ADHD working from home: 3,276 Reddit comments, body doubling most-mentioned (CHIWORK 2026)](https://reassign.ai/resources/adhd-working-from-home)
- [Reassign — What Is Body Doubling? (Yaukey, Komlodi & Kuber, CHIWORK 2026)](https://reassign.ai/resources/what-is-body-doubling)
- [Grazia/psychologists — body doubling: no large randomised trials; state one goal, cameras on, audio off](https://graziamagazine.com/us/articles/can-this-adhd-tiktok-focus-trick-actually-help-you-get-stuff-done-what-psychologists-say/)
- [SelfHelpist — ADHD Body Doubling: admin, form-filling, dreaded messages](https://selfhelpist.com/adhd-body-doubling/)

## What this means for the owner's list (one line each)

- **Calendar sync vs separate calendar:** sync read-only as a widget beside the Planner; do not build a calendar. (§1)
- **Calendar widget:** yes — fixed appointments shown with the day plan stops double-booking; editing stays in the calendar app. (§1)
- **Life-progress beyond epics:** Proof of effort across areas/time (hours, points, sessions, journal), never a single score. (§5)
- **Per-area dashboard:** yes as widgets (points/day, planned vs unplanned by area); never ranked, never netted. (§4)
- **Reminders beyond buffs/debuffs:** only transition, re-entry, and "comes back today" (snooze) reminders; no nags. (§6)
- **No-scroll morning view:** yes — Morning (states, 1–3 planned things, Now/timer, one next thing). Highest-value small build. (§§3–4)

## Gaps and honesty

- RSD and body doubling rest mostly on peer/clinician reports and small studies, not large trials; features built on them should be cheap and reversible.
- No source supports adding scoring, streaks, or comparison to help ADHD — several support the opposite. Reskon's existing bans already point the right way.
- Medication, sleep, exercise, and CBT are outside an app's scope; Reskon must not imply it treats ADHD.
