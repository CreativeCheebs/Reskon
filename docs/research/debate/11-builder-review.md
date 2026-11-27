# Builder review before Phase 1 (2026-11-27)

Read: `docs/research/README.md` order (meeting deck mockups, 07-owner-decisions, 06-designer-rebuttal, 10-designer-round3, 08-advocate-round3, 09-skeptic-round3, code-check-round2, lived-experience README), plus `docs/next-phase.md` Phase 1 items 1-8 and `docs/decisions.md` ADHD panel decisions. Checked by three read-only helpers (code check, mock review, risk review). No code changed for this note.

## 1. Theme work is in — no clash

`git status` shows the 0.12.0 theme work committed (`c019b9d`): Modern/Studio families with Default/Compact layouts on web and phone, grouped settings search, About stats. What is uncommitted belongs to the other track (research notes, UI-audit scripts): I did not touch it.

What changed since `code-check-round2.md`:

- Appearance is now Family (Modern/Studio) + Layout (Default/Compact). Old `classic/compact` saves map to the matching family. No files moved; styles still in `compactStyles.ts`. One stale phone comment ("Classic is the default") is worth a tidy later.
- The phone has a "today" tab, but it renders the Day Planner, not the new Today screen. There is still no phone widget.
- The viz registry gained `checklist`. Board/states/page/journal are widget sources, not chart types.
- `GET /api/days` exists but nothing calls it. Week-ahead strip is new work.
- Sessions without a task are already allowed by the schema (`task_id` nullable, `label` used when null). No "Show on Today" flag on epics, no "day ends at" line, no rest/low markers, no "Left off at" line, no week-ahead strip, no calendar fetch, no reminders of any kind. The pace chip is unchanged.

## 2. What the mock asks for (Phase 1 only)

Five fixed blocks, no scroll on a laptop screen, no red/amber/green anywhere:

1. Top strip: date, state chips, capture box on every state, inbox pill, one factual Yesterday / Welcome-back line (rest counted, missed days never counted).
2. Today plan: up to 5 lines, free hours, finish time ("at this plan you finish about 14:00"), day ribbon ending at the owner's "day ends at" time, Now box with one Start button and "Left off at" from the last session note.
3. Area rows: owner picks max 6, owner order, today's time, 14-day strip, this week's hours beside points, open count. Fewer than 3 days of data shows one grey sentence, never empty bars. Never ranked.
4. Project facts for epics ticked "Show on Today" only: started date, day count, done of total, hours, due-date pace in plain words. No "behind", no grade.
5. Week-ahead strip from `GET /api/days`, then (week 2, last) the read-only calendar link with "refreshed at".

Round-3 additions inside Phase 1: the "day ends at" plain line, one-tap Rest/Low-day mark (no points, hollow grey mark), "worked, no task" sessions. Evening "What I did", low-day short list, reminders, area page, project chart and phone widget stay Phase 2.

Gap in the mock: it shows normal, coming-back and thin-area states, but no true empty or brand-new-account screen. The Done rule still applies (calm text on empty and brand-new accounts), so every block needs its thin sentence.

## 3. Risks and better options

1. **New Today numbers must come from the server.** The pattern is one `db` method returning a struct plus one thin handler (like `GetDay`), reusing existing helpers. Do not wrap `GetDay` (too heavy) and do not work totals out in the browser.
2. **Week-ahead from `/api/days`, details lazily.** `DaySummary` has planned/logged/available/free/over per day, enough for the strip. It has no energy or state detail, and calling the day suggestion once per strip day would be slow. Render the strip from `/api/days`; load detail only when a day is opened.
3. **Calendar fetch is the biggest gap.** Neither existing fetch path (apps, capture model) refuses home-network addresses. The new iCal fetch must: only http/https, resolve the host, refuse private/loopback addresses, short timeout, size cap, no redirects, cached server-side with "refreshed at", stale copy shown on failure, and the Today page must never fail because the feed is down. Best as one small shared fetch guard, since none exists.
4. **Task-less sessions: use `kind: event`.** A task-less `kind: task` row passes validation today and could leak into task metrics. Phase 1 should write task-less entries as `event` with title/label and keep task metrics excluding them.
5. **Rest/low mark: reuse, no new table.** Cheapest rule-safe form is a day-availability override (capacity signal the strip already reads) plus an optional existing state marker for visibility. A dedicated flag needs a migration and a SPEC section-15 change; defer it.
6. **No-scroll needs overflow rules and a phone exemption.** Five blocks in ~800px of content height is tight, and current Day components assume page scroll. Fix the page, scroll inside blocks if needed, let the week strip fold, and state per-block overflow now. The phone stacks blocks; no-scroll is laptop-only.
7. **Keep the forecast switch off by default.** The project-chart forecast lines read as a grade; the owner decision (switch, off by default) must hold.

## 4. Where I would not follow a panelist

- I follow the owner list (items 1-8), not the skeptic's swap of the week-ahead strip for a "whole shape" strip. The "whole shape" strip (daily totals across all areas) is not in items 1-8; if wanted, it is a new decision, not Phase 1.
- I do not add the "over by" wording switch in Phase 1. The designer proposes it, the skeptic calls every setting upkeep, and items 1-8 do not list it. Build the over line as a plain fact; the switch needs your yes.
- I do not build a "Minimum day" list, low-day folding, evening "What I did", or any reminder in Phase 1. Those are Phase 2 by your decision.

## 5. Open points I need from you (before or during build)

1. Rest/low mark wording: "Rest day" / "Low day" with optional one-word reason (designer) vs one tap on the Welcome-back line reusing existing primitives (skeptic)? I build the smallest form unless you pick.
2. "Show on Today" on epics: a tick on the epic, max 2 cards then "+1 more" — agreed?
3. Week 2 calendar: one iCal link per person, pasted in Settings, fetched when Today opens — agreed, and may I refuse home-network addresses even though capture allows them?
4. The empty and brand-new-account sentences: I draft calm one-liners per block; you approve the words.

Nothing in this note copies the lived-experience notes; it cites only their pattern numbers.
