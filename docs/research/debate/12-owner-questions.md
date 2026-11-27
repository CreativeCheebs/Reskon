# Today Phase 1: questions for you (panel + builder agree)

Saved 2026-11-27. All three panel voices (ADHD lived-experience, UI/UX, implementation) agree on everything below. Nothing here is built until you answer — the confusing parts live only in the mock (`mockups/reskon/today-decisions-mock.html`). What is already clear is being built separately.

## 1. Draft words as shippable placeholders?
Every new line (welcome-back, yesterday, thin states, explainer page) ships first as a draft, and all wording is frozen in one later pass.
**Recommended: yes.** Unblocks the explainer page and the copy freeze.

## 2. Day-ends time: 22:30, set once in Settings?
One plain line ("Day ends 22:30") plus the ribbon's right end. A stop point for the plan, never a goal: no pass/fail, no "late", no alarm.
**Recommended: yes (22:30, Settings).** Unblocks the setting and the ribbon end.

## 3. "Mark today": button with Rest day / Low day + optional one-word reason?
Sits between the state chips and the capture box. The reason is optional and blank by default, saved on the existing state. Clearing the state clears the mark. The alternative is one tap on the welcome-back line with no words at all.
**Recommended: button + optional word.** Unblocks the top strip build.

## 4. Show on Today = epic tick only, with counts?
Tick "Show on Today" on an epic (off by default) is the only selector in Phase 1. Counts are configurable: projects 0–4 (default 2, then "+N more"), areas 1–6 (default 6), in your own order, never ranked. Per-dashboard-widget "pin to Today" is designed but NOT built yet (it would create two sources of truth with the tick).
**Recommended: yes, tick-only in Phase 1.** Unblocks the Today settings and keeps dashboards unchanged.

## 5. Calendar stays a mock in Phase 1, and blank days are never counted?
The calendar line shows as mock text only ("calendar mock — not connected"); no real fetch work yet. And an unmarked blank day is never counted as a miss anywhere, including the welcome-back line (rest marked by you is counted as rest).
**Recommended: yes to both.** Unblocks the calendar scope and the yesterday/welcome-back logic.

## What the panel settled without you (no action needed)
- Rest/low reuses the existing states, no new table or flag; one-word reason never required.
- Work without a task is saved as an event entry, so real work never leaves a blank day.
- The over-run line stays a plain fact ("1h over, finishes about 19:10") with Keep-going / Stop-and-note; no extra switch.
- Five blocks, fixed page, no scrolling on a laptop; the phone stacks the blocks and scrolls normally.
- Never on this screen: streaks, grades, scores, red/amber/green, work-divided-by-rest, badges, nags, or required end-of-day writing.
