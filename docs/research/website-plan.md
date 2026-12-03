# Reskon marketing website — plan and decisions

Saved after the 3-agent round (feature research, Amazing Marvin teardown, UI/UX design).
The feature-research agent came back incomplete, so the feature list below was built
by hand from `SPEC.md` (sections 1–18) and `CHANGELOG.md`.

## Decisions

1. **Static, no framework.** One folder, `website/`, with `index.html`, `styles.css`,
   `main.js`. No build step, no webfonts, relative links — it opens from disk and
   deploys anywhere.
2. **Look mirrors the app.** Warm charcoal hero (`#17171B`), cream text (`#F0EAE5`),
   periwinkle accent (`#A6AFF8`), light cream sections for reading. Same plain-English
   voice as `SPEC.md`: second person, short sentences, no judgement.
3. **Borrow Marvin's structure, not its words or pictures.** Hero with outcome promise
   + two buttons, a "sound familiar?" pain block, feature cards with a picture each,
   grouped feature index, challenge-first sections, FAQ, one repeated trial CTA.
   Avoid: feature-count bragging, money-stake tricks, novelty themes, paywalled everything.
4. **Pictures are placeholders.** Abstract CSS/SVG shapes in fixed-size frames
   (`data-illustration` boxes). Real screenshots drop in later without moving layout.
5. **Every feature gets listed.** Six headline cards, five deep-dives, plus an
   "Everything else" checklist so nothing from the spec is left out.
6. **Reskon rules respected in copy.** Everything counts, nothing subtracted or divided,
   no targets/streaks/grades language, numbers come from the server (we just say
   "the app works it out for you").
7. **Open question (owner decides):** publish path for GitHub Pages — `website/` needs
   Pages set to that folder (or a separate repo), while `/docs` publishing would need
   the site moved. Content is identical either way.

## Page map (one page, anchor nav)

1. Sticky nav: logo, Features, How it works, Phone, FAQ, Get Reskon button.
2. Hero: "Your tasks and your time, finally in one place." + 2 CTAs + app-frame placeholder + bullets (one file, your server, offline phone).
3. Trust strip: SQLite/WAL, Docker, Android offline, no targets or streaks.
4. "Sound familiar?" — 4 pain cards (lists that store but don't help, etc.).
5. Feature grid — 6 cards: Board, Time log, Day planner, Dashboards, Quick capture, Buffs & debuffs.
6. Deep-dives (alternating text + illustration): Tasks & board; Time log & points;
   Day planner & timers; Dashboards & charts; Quick capture & inbox.
7. Phone section: offline-first Android, sync, QR sign-in.
8. Your data, your server: one binary, per-person databases, self-hosted, Jira import, plugins/MCP.
9. Everything else: checklist of all remaining features (epics, subtasks, snooze,
   tags, rounds, custom fields, duplicate search, appearances, live updates…).
10. How it works: 3 steps (download & run, create account, board + log).
11. FAQ (5–6, `<details>`/`<summary>`, no JS needed).
12. Final CTA + footer (GitHub, docs, version).

## Build steps

- [x] Research round (3 agents).
- [x] This plan file.
- [x] `website/index.html`, `features.html`, `styles.css`, `main.js`.
- [x] Real screenshots from the test server (`:8097`, perf account) via headless
      Chromium + playwright-core on the server: board, sessions (wide range, 246
      sessions), day, dashboards, capture modal, task panel, states, board + cycle widgets.
      Decluttered ("abstract") versions hide the sidebar; element shots frame widgets/modals.
      Test-server data untouched except install of `playwright-core` in `~/shots` (npm only,
      no sudo needed); no app code touched, so `make test` is unaffected.
- [ ] Android screenshots (owner agreed: next).
- [ ] Open-from-disk check on owner's machine.
- [ ] Commit as CreativeCheebs. GitHub Pages only on owner's go (open: `website/`
      folder vs `/docs` vs separate repo).

## Round 2 changes (owner, 2026-11-30)

- Main page keeps the highlights; new `features.html` lists every feature one line each.
- Roadmap section ("What's next") from `docs/next-phase.md`: Today screen (decided),
  finish time + gentle reminders, calendar link, low-energy mode, HTTPS, phone widget,
  timeline editing, offline web capture.
- Placeholders replaced with real shots; phone mock stays until Android shots land.

## Round 6 changes (owner, 2026-11-30) — GitHub Pages landing page in /docs

- Site moved `website/` → `docs/` (all paths relative; Pages can serve `/docs` on master).
- `index.html` rebuilt as the landing page: live mini-board demo in a browser frame
  above the fold, live capture-parser demo, animated week bars, scroll-reveal,
  lightbox on every screenshot (Esc/outside closes), WebP images (462 KB total,
  lazy-loaded below the fold), benefit-led one-idea sections, tech/privacy notes,
  FAQ, final CTA.
- Verified with headless Chromium at 1440/768/375: no horizontal overflow, both demos
  change state, lightbox opens/closes, zero JS errors, all images 200 (one proxy-cache
  scare: 4 images 404'd in the test browser from a stale sandbox cache; direct fetches
  all 200 — real visitors unaffected).
- Independent reviewer agent passed: all features exist in SPEC.md, no banned text,
  all alts meaningful, all links relative (only the GitHub CTA URL is still a placeholder
  — needs the owner's real repo address), lightbox-only enlargement.
- Tour pages kept as depth; captions rewritten benefit-led; phone mock removed
  (no placeholder) until Android shots land.

## Round 5 changes (owner, 2026-11-30) — product splash homepage

- A 3-agent round studied amazingmarvin.com (structural patterns, all usable),
  shortcut.com (hero + full-width mockup, tabbed switcher, numbered steps,
  logo marquee, closing CTA band — different Shortcut product, patterns only)
  and llamalife.co (JS shell, nothing observable — skipped honestly).
- `index.html` is now a splash: centered hero with chips + full-width board shot,
  features one-by-one in a single column with ~940px screenshots, pill jump nav,
  scroll-reveal (respects reduced-motion), hover zoom on shots, tour links per row.
- No words or images copied anywhere; all patterns reimplemented structurally.

## Round 4 changes (owner, 2026-11-30) — headers as links + Marvin design

- `features.html`: group headings are the links now (no separate link line);
  each group has a one-line descriptor, Marvin-style ("Your work, organized your way").
- Borrowed from amazingmarvin.com (structure only, no copy): stat counters
  (78 features · 6 tours · 1 file), descriptor per category, big CTA + "Browse all
  features" at the end of every tour page, cross-linked tour chain.
- All 8 pages re-verified: anchors, images, cross-links.

## Round 3 changes (owner, 2026-11-30) — zoomed shots + one page per feature

- New 2x element screenshots (`zoom-*.png`): single card, board columns, sessions
  table top, log form, day plan, widgets, capture box, states table. Sidebar hidden
  for clean crops; element shots instead of full-page thumbnails.
- Six tour pages, each with 2–3 big pictures: `board.html`, `time.html`, `day.html`,
  `dashboards.html`, `capture.html`, `states.html`, chained with prev/next + `features.html`
  "in-depth" links. Main-page cards and deep-dives point at them.
- Capture suggestions would not render headless (no dropdown in DOM after typing);
  capture page shows the box + copy describing suggestions. Retried twice, let go.
- Assets total ~1.7 MB (21 PNGs). Still uncommitted; GitHub Pages decision still open.
