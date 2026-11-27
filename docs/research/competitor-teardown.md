# Competitor teardown — what to steal for ADHD, what not to copy

Research for Reskon (self-hosted task board + time log). Reskon already has: board/list/timeline views, Day Planner (8.3: planned lines, Available free-time, timers, Bring forward), ceilings/evening readout (8.1–8.2, now hidden behind planner), buffs/debuffs states (§9, explicitly never change numbers), dashboards/metric registry (§10, no netting energy types, no targets/streaks/grades per SPEC §1), quick capture + inbox (§7), snooze/blocked/incomplete/stalled surfacing, epic progress, points stored at log time.

Method: vendor/app-store/help-centre and reputable comparison pages via web search, Nov 2026 listings. ADHD claims are vendor marketing unless noted — steal the mechanism, not the claim.

## Per competitor: 1 steal / 1 do-not-copy

### ClickUp
- **Steal — one calendar surface that unifies due + scheduled + actual:** Calendar view colour-coded by project/priority used as daily prioritisation aid, plus workload/capacity view. For Reskon this validates a *calendar widget / planner calendar* (SPEC 8.3 already has `GET /api/days` unused), not a new calendar product.
- **Do NOT copy — all-in-one bloat:** 15+ views, Docs/Whiteboards/Goals/Chat, Workspace>Space>Folder>List hierarchy, 200+ features. Repeated verdict: overwhelming, lag, setup fatigue; even ADHD guides say simplify or leave. Reskon's 1-binary, areas-only model is the antidote.

### Amazing Marvin (closest ADHD competitor)
- **Steal — opt-in Strategies + Super Focus + Procrastination Wizard:** 100+ toggleable strategies; Super Focus shows one task only; Wizard asks *why* stuck (anxious/bored/too big) and suggests a smaller first step. This is the best model for executive dysfunction: Reskon could add (a) a Focus mode on Day Planner — one line, timer, next line hidden — and (b) a "stuck?" flow on a task that offers split/snooze/2-min version, without adding 100 toggles.
- **Do NOT copy — configurability as the product:** reviewers: first week overwhelming, "configuring feels productive", many features desktop-only, $96/yr. Steal 3–5 strategies max, ship them on by default, hide the rest. Also don't copy Accountability Pledge (money at stake) or points/rewards gamification — conflicts with SPEC "no targets, streaks or grades".

### Nirvana (GTD)
- **Steal — guided Weekly Review + guided Inbox processing:** Capture→Clarify→Organise→Reflect; new AI chat walks Inbox one-by-one and runs a weekly review list-by-list. Reskon's inbox (§7.2) is capture-only; a 10-min guided review (stalled, snoozed-waking, blocked, incomplete, Bring-forward candidates) is cheap, server-driven, and attacks working-memory/admin pile-up.
- **Do NOT copy — pure GTD orthodoxy:** Areas/Projects/Tags + Next Actions discipline assumes you will maintain the system; no time log, no points, no calendar/time view, so time blindness is untouched. Also don't copy chat-first AI as the review UI — a checklist screen is more scannable/no-scroll.

### Todoist
- **Steal — zero-friction natural-language capture + filters as saved views:** type "every Mon p1 #work" and it's parsed; powerful filter queries become daily lists. Reskon's LLM capture (§7) is heavier/slower; a deterministic date/priority/#tag parser as first pass (LLM only on miss, capture never fails) would cut capture to <2s — the SPEC calls capture "the most important screen".
- **Do NOT copy — Karma:** points/levels/streaks that drop when you slack, daily/weekly completion graphs framed as productivity score. Directly banned by Reskon SPEC §1 (no streaks/grades, types never divided). Reskon points are descriptive (stored at log time), never a score to keep up.

### TickTick
- **Steal — bundle the day loop in one place:** built-in calendar (multi-calendar subscribe), Pomodoro tied to the task, habit tracker, Eisenhower matrix. Lesson is not the features but co-location: task → focus timer → logged session is one tap. Reskon already has planner timers → session draft; surface that same loop on board cards and Focus mode.
- **Do NOT copy — Swiss-army sprawl + streak habits:** calendar+habits+Pomodoro+white noise+matrix in one consumer app reads as feature-maxxing at cost of simplicity; habit streaks/charts again violate no-streak rule. If habits come to Reskon, they belong in a plugin (decisions.md plugin plan), not core.

### Jira
- **Steal — cycle time / time-in-status as insight, roadmap timeline:** Reskon already derives time-in-status, cycle time, stalled alerts from the transition log (§4.5, §10.3) — Jira validates that *aging* (what's stuck, how long) beats raw counts for confidence. Steal Jira's report framing: "in progress > N days" list (the hidden Stuck view, SPEC 5.7).
- **Do NOT copy — enterprise configurability:** issue types, workflow schemes, screens, permissions, sprint ceremony. Heavy for non-technical teams. Reskon already correctly refuses this (behaviour not names); keep statuses user rows, no schemes.

### Shortcut (ex-Clubhouse)
- **Steal — momentum / iteration rhythm without sprint guilt:** Stories→Epics→Iterations, momentum metrics, fast clean UI positioned as "Jira without bloat". For life-progress: a lightweight *iteration/week view* — what moved this week per area — computed server-side from transitions+sessions. That's progress beyond epics without OKRs.
- **Do NOT copy — dev-team assumptions:** Git integration, cycles owned by a team, story points. Solo life use needs no integration surface and no estimation currency beyond Reskon's existing estimate/points.

### Monday.com
- **Steal — glanceable visual dashboard for non-technical scanning:** colour-coded boards, dashboards that highlight outliers at a glance. Validates Reskon Home (§10.4) direction: per-area tiles should be readable in 3 seconds (colour + one number + spark bars), not tables.
- **Do NOT copy — colourful spreadsheet-as-work-OS + automations marketplace:** per-seat pricing, dashboards/automations upsell, generic "Work OS" breadth. Visual ≠ insight; Monday's lesson stops at glanceability.

### Llama Life (ADHD-native, smallest scope)
- **Steal — timeboxing with projected finish time (the killer hook):** every task gets a countdown; list shows Total List Time + estimated clock finish ("done by 15:40"), random-task picker, preset lists, gentle chimes, confetti. Projected finish directly treats time blindness and hyperfocus drift. Reskon Day Planner has planned minutes + Available but never says *"at this pace you finish at X / you're 40m over the day"* in clock time — add server-computed projected finish + over-run in the morning view.
- **Do NOT copy — list-only ephemerality:** no board, no areas/epics, no history/points, no calendar. It's an execution overlay, not a system of record. Steal its execution layer onto Reskon's planner; don't shrink Reskon to it.

## Focus-area synthesis

| Focus | Best source | Reskon move (small) |
|---|---|---|
| Calendar/time-blocking | Marvin 2-way sync + TickTick calendar; Llama projected finish | Widget/read-only external overlay first (below); add clock-finish to planner |
| Progress/insights | Jira aging, Shortcut momentum, Monday glance | Stuck/aging list + per-area week tiles from existing metrics registry |
| Reminders | Todoist time/location, TickTick multiple/task | Tiered nudges on existing signals (below), not a notification engine |
| Focus mode | Marvin Super Focus, Llama one-task timer | One-line Focus on Day Planner/board: current line + timer + projected finish, rest hidden |
| Planning ritual | Nirvana weekly review, Marvin day/week planning, Sunsama-style guided morning (via ClickUp gap) | 60-second morning: Keep plan → 3 lines → buffs in force → projected finish; weekly 10-min guided review |

## Judging the owner's ideas

1. **Calendar sync vs separate calendar — do NEITHER as a product; do a read-only widget.** Marvin/TickTick prove users want tasks *seen* beside events, but two-way sync is the highest-risk bloat (recurrence, TZ, conflicts, another source of truth) for a 1-binary self-hosted app, and decisions.md already deferred "time-of-day blocks and calendar integration" (next-phase, Day Planner). Smallest win: (a) finish the unused planner calendar (`GET /api/days`, planned/logged/available per day) as a dashboard widget; (b) later, optional read-only iCal *feed import* shown as grey event lines in Day Planner (no write-back). Revisit two-way only if the widget proves daily use.
2. **Calendar widget — YES, first.** Cheapest of the ideas: one widget source reusing `GET /api/days` + a month grid on Home. Attacks time blindness (week shape) with zero new schema.
3. **Life-progress beyond epics — YES, but as facts not scores.** Add server metrics to the registry (one `register(...)` each): tasks closed/week, hours+points by area/week, aging of open tasks, rounds series history (§4.17 already lists rounds side-by-side, never totalled). No % complete of "life", no goals/targets (SPEC §1). Epic progress already exists; the gap is *time-based* progress (this week vs my usual week — shown as two bars, never a ratio/net).
4. **Per-area dashboard — YES, as one seeded dashboard, not per-area pages.** One "Areas" dashboard: per area a tile (points/day avg 7d, hours 7d, open/stalled count) + planned-vs-unplanned split from planner data (`unplanned_logged_min` already computed, §8.3). Planned-vs-unplanned must be two stacked bars (adding up is fine); never "planned ÷ unplanned" or an adherence % grade. Career/side-project/admin are just the user's areas — no special-casing names (code branches on behaviour, AGENTS.md).
5. **Reminders beyond buffs/debuffs — YES, narrow.** Buffs/debuffs are passive context, correctly never changing numbers. Add only reminders tied to existing derived signals: snooze waking tomorrow, stalled (alert-after-N-days already exists), blocker cleared, timer running > planned, ceiling crossed (already evening-only). One daily digest in the morning view beats per-event push; no location reminders, no notification centre, no snooze-the-reminder meta-system.
6. **No-scroll morning view — YES, highest ADHD value per line of code.** Fixed viewport: buffs in force chips → Keep-this-plan → today's ≤5 planner lines with projected finish + free time → 3 suggested (bring-forward/stalled) → yesterday's readout in one line. Everything else below the fold/linked. Marvin's day planner + Llama's finish-time + Nirvana's ritual compressed to one screen; Reskon's Day screen is already "fixed, two halves" (§8) — enforce a height budget in the design, not more content.

## Covering ~90% of ADHD pain without bloat (map)

- Time blindness → planner calendar widget, projected clock finish, timers already shipped.
- Working memory → deterministic fast capture, guided inbox/weekly review, snooze-wake surfacing (exists).
- Executive dysfunction → Focus mode (one task), stuck wizard-lite (split/snooze/2-min), morning ≤5 lines.
- Confidence/invisible effort → journal widget + per-area week facts + rounds history (exists, surface it); never Karma/streaks.
- Hyperfocus → timer over-run nudge, projected finish recalculated live, ceilings readout (exists).
- Admin pile-up → weekly guided review checklist reusing Incomplete/Blocked/Stalled lists (all exist as data).

Nothing above needs a new subsystem: it's 1 widget, 1 focus mode, 1 review checklist, 2–3 registry metrics, and clock-finish arithmetic in `internal/db` — all server-derived, per AGENTS.md.
