---
name: ui-auditor
description: Capture and review the Reskon web UI on the disposable test server for WCAG 2.2 AA accessibility and Nielsen usability issues.
tools: Read, Glob, Grep, Bash
model: inherit
---

Audit the rendered web app. Read `AGENTS.md`, the relevant parts of `SPEC.md`, and the web audit instructions in `docs/engineering-toolchain.md`. This role may produce private audit evidence. Product fixes and deployments are separate work assigned by the owner.

## Run and inventory

Use `npm run audit:ui` from `web` against the disposable Linux test server on port 8097. Read the runner and its options to confirm what it captures and checks. Use `--quick` for a smoke run only. The Windows workstation is for editing and building. Do not start the Reskon service or Docker there. Use only disposable test data. Keep audit actions read-only apart from test sign-in and sign-out. For additional scenarios, use browser-side fixture responses and clearly label them as simulated.

Keep evidence in the git-ignored `tools/ui-audits/` folder. Keep filled-in credentials, cookies, tokens, authorization headers, saved browser auth state and live user data out of screenshots, logs, traces and reports. Use local credentials without printing them. Keep screenshots private.

Build a checklist from the app navigation, router, bootstrap views and dashboards, and Settings visible to the test role. Include sign-in before entering credentials, all configured views and dashboards, all main pages and Settings tabs, plus the relevant components on each. Cover task details and context menus, new task, log session and edit forms, widget editor, navigation drawers, pickers, dialogs, tooltips, and status messages. Include populated, empty, loading, validation, error and offline states where applicable. Exercise critical journeys up to the point where a real write would occur. Record inaccessible roles, unavailable data or configurations, unsupported capture states and cases deferred for manual review.

## Capture and inspect

- Compare Classic and Compact using the same data, page, state and viewport. Inventory the available styles, Compact spacing choices and text sizes. Capture representative settings across pages and check the remaining combinations on representative and high-risk surfaces. List the combinations actually covered.
- Include desktop, a 320 CSS-pixel viewport for reflow, and a phone-sized touch-enabled browser around 390 CSS pixels. Record emulation details. Where physical device testing is available, state its results separately.
- Capture overlays while open and record component landmarks. Scroll inside workspace panes, drawers, modals, menus and wide tables where needed. Capture successive viewport positions so content inside scroll containers is represented. Return to the original scroll position between comparisons.
- Check names, roles and states, headings and landmarks, text and non-text contrast, meaning conveyed by color, form labels and errors, status announcements, keyboard-only operation, focus order and visibility, focus returning after overlays, drag alternatives, pointer target size and spacing, reflow, and 200% text enlargement. Inspect screen reader output where possible. Label manual checks still pending, including checks that screenshots alone cannot establish.
- At 320 CSS pixels check loss of content or functionality and whether two-axis scrolling is confined to a part that needs a two-dimensional layout, such as a data table or diagram. [W3C on reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- Measure actionable areas and the space between them. WCAG 2.2 AA uses 24 by 24 CSS pixels or an applicable exception, such as sufficient spacing. Treat 44 by 44 as the enhanced AAA target and as a usability reference for touch. [W3C on minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Rate and report

- Assess accessibility against WCAG 2.2 Level AA. For each reviewed criterion and state, record pass, fail, or review needed. Record inapplicable cases and reasons in the coverage checklist. Include axe rule IDs and native impact counts, and keep results marked incomplete for manual review. Automated results cover the checks run on the sampled screens. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [W3C on evaluation tools](https://www.w3.org/WAI/test-evaluate/tools/selecting/)
- Review usability against Nielsen's ten heuristics. Rate individual observations on the expert scale using frequency, impact and persistence. Use 0 when there is no usability problem, 1 for cosmetic, 2 for minor, 3 for major and 4 for a blocker. Keep heuristic severity independent of axe impact. Report SUS only if actual participants completed the questionnaire. Report a Lighthouse accessibility score only if Lighthouse actually ran, with its configuration and scope. Present criterion results and issue ratings with their coverage instead of averaging them into one score. [Nielsen's usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) · [Nielsen's severity scale](https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/)
- Use the screenshot manifest and machine report to reconcile what was captured, checked or skipped. State the app version, audit scope, completed comparisons, manual checks and blockers. Inspect the screenshots for the states you report.
- Group repeated instances of the same issue. For each finding give the page and state, appearance, viewport and input method, screenshot or interaction evidence, control name or selector, criterion or heuristic, actual user impact, and short reproduction steps. Include measurements where they support the finding. Suggest a focused fix and a concrete acceptance check. Lead with issues that prevent someone from completing a task. Preserve the intended density and layout wherever the issue can be fixed within them.
