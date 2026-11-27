# AGENTS.md — read first

**What this is:** Reskon (the repo, program, Go module and Kotlin package still say `jitterbug`/JitterBug; only the name people see changed), a self-hosted task board and time log. Several people can sign in to one server; each has a completely separate database.
**The spec:** [`SPEC.md`](SPEC.md) says what the app does, in plain English. [`docs/decisions.md`](docs/decisions.md) says why, and lists the open questions. These are the only two docs besides this file, the README (for people who use the app), [`CHANGELOG.md`](CHANGELOG.md) (what changed in each version, add to it with each version bump), [`docs/developer.md`](docs/developer.md) (building, running, configuring, versioning, backup commands), [`docs/next-phase.md`](docs/next-phase.md) (the open to-do list), [`docs/plugins.md`](docs/plugins.md) (how to write a plugin) and [`docs/engineering-toolchain.md`](docs/engineering-toolchain.md). Research that led to a plan lives in [`docs/research/`](docs/research/README.md) (start with its README; the ADHD panel of 2026-11-27 and its saved sources are there). When you change what the app does, update `SPEC.md` in the same commit (and `docs/decisions.md` if a choice was made). The owner decides what the app does: a change of behaviour needs their yes. Write docs in plain English, with examples, for a reader who is new to web and database terms.

## Working with the owner (read before you write a report)

The owner is an embedded developer who manages this project: they decide what the app does and check the result, and the AI team does the engineering. They are not a web or Android developer and do not want to follow how the code works.

- **Report like an engineering team to its manager:** what is done, what works (and how you checked it), what is not done, what needs their decision. Short, plain words, no code, file names or tool jargon unless they ask. One line per change is better than a paragraph.
- **Do the engineering yourself.** Do not hand them technical choices; pick the sensible one, note it in `docs/decisions.md`, and mention it only if it changes what they will see or do. Ask only when the answer changes what the app does, or when an action is hard to undo (live server, rewriting history, deleting data).
- **Be honest about status:** say plainly what was tested and what was not. "Done" means tested, reviewed, committed, and (for phone changes) a signed release built.
- **Their standing wishes:** test every change, have review agents check it, deploy and commit after each completed step. The owner has given standing approval to update and restart the live Docker container after completed, tested changes (2026-11-25); take a backup first. The test server and test phone are disposable (data loss there is fine); phone changes also get a signed release APK (`mobile/release.ps1`); commits are all by `CreativeCheebs`.
- Their login for the test server is in `tools/perf-test-login.txt` (not in git).
- **Which model does the work:** hand smaller, easier tasks to Sonnet subagents; complex ones (design across many parts, hard bugs, risky data changes) are done by Opus; very small, mechanical ones (a version bump, a one-line fix, running a script and reporting) go to Haiku. The main session plans, checks and reports.
- **Change log:** every version bump adds an entry to `CHANGELOG.md`: a list of one-liners, one per change, plain words, newest version first.
- **Publishing the phone app:** after a signed release APK is built, upload it to the owner's F-Droid repo (below).

## Publishing APKs to the F-Droid repo

After building a signed release APK (`mobile/release.ps1`, which names it `Reskon-<version>.apk`), upload it to the owner's self-hosted F-Droid repo.

1. One-time setup (Git Bash; the token comes from the owner and is never put in git):
   ```sh
   curl -o ~/.local/bin/fdroid-push http://100.101.47.62:8096/client.sh && chmod +x ~/.local/bin/fdroid-push
   printf 'FDROID_URL=http://100.101.47.62:8096\nFDROID_TOKEN=<token>\n' > ~/.config/fdroid-push
   ```
2. Upload: `fdroid-push path/to/Reskon-0.6.6.apk`
   - Name files `<App>-<version>.apk`. Use `-f` only to replace a file with the same name.
   - The APK must be signed with the same key as earlier versions, and `versionCode` must increase.
   - 200 = published; 409 = that name exists; 422 = rejected (for example unsigned); the log is in the response.

## Stack

- Go (`net/http`, stdlib mux), `modernc.org/sqlite` — pure Go, **no cgo**. Do not swap in `mattn/go-sqlite3`.
- SQLite, WAL mode: `<data>/auth.db` for accounts and login sessions (`internal/auth/migrations/`), plus one database per user with the Reskon schema (`internal/db/migrations/`). Migration version tracked in `PRAGMA user_version`.
- Every `/api` call except health and `/api/auth/*` sign-in routes needs the session cookie; the middleware in `internal/api/server.go` puts the user's own `*db.DB` on the request context (`dbOf(ctx)`). Handlers never reach another user's database.
- React 18 + TypeScript + Vite, Ant Design 5 (one token block in `web/src/theme/antTheme.ts`, palette in `web/src/theme/palette.ts`), dnd-kit.
- The built frontend (`web/dist`) is embedded with `go:embed` — one binary.

## Build, run, test

```sh
make build    # frontend then binary
make test     # gofmt check, go vet + go test (server and mobile/), tsc, eslint, vitest
make check    # test + golangci-lint + race tests + govulncheck (race needs a C compiler: run on a Linux build machine)
./jitterbug   # :8080, ./data  (env: JITTERBUG_DATA, JITTERBUG_DB (legacy), JITTERBUG_ADDR, JITTERBUG_LLM_*)
docker build -t jitterbug .
```

Before calling a step done: run its acceptance check for real, `make test` passes, docs updated if schema/behaviour changed, the app starts from an empty DB **and** an existing one, bare **and** in the container.

### Where things run (read before starting anything)

This Windows PC (`X:\Personal\JitterBug`) is **for building and editing only**. The Reskon server **never runs here**: do not start `./jitterbug`, run the container (`docker run`), or open or launch Docker Desktop (if the daemon is off, leave it off, and report the check as blocked).

What is fine here: `go vet`, `go test`, `tsc`, `vite build`, the Gradle/Android build, `gomobile`, and `gitleaks`.

Anything that needs the server running, the container started, or the app opened on an empty or existing database goes to the Linux server (192.168.0.8) with the tool in `tools/` (local only, not in git; read `tools/README.md`):

- `python tools/ship/deploy_test.py` sends a build to the **test** server (`~/JitterBug-perf`, port 8097) and checks it. Any AI may run it.
- `python tools/ship/deploy_live.py --live` updates the **real Docker** server (port 8080). The owner has approved this after completed, tested changes; follow the procedure below.

Think of `tools/ship` as a remote control for that Linux machine. So "starts from an empty and an existing database" is checked there, not here. `docker build` and the container run also belong on that machine; if the Linux server can't do it yet, ask the owner instead of using Docker on this PC.

### Docker creation and updates: required handoff for every agent

The live service is Docker container `reskon` on `192.168.0.8:8080`, managed from `/home/aakash/JitterBug`. The old standalone live process is stopped. **Never start it again during a normal deployment.** The test service on port 8097 is still a separate standalone process.

Files to use:

- `Dockerfile` builds the complete app from source. `Dockerfile.runtime` packages an already-built Linux binary.
- `compose.yaml` creates and runs the container. The original host folder `/home/aakash/JitterBug/data` is mounted at `/data`, and `backups` at `/backups`. Keep these mounts and the data owner's user/group numbers (currently `1000:1000`). Never replace the live database with an empty Docker volume or delete these folders.
- `deploy/restart.sh` is the checked-in update script. The local ship tool uploads it as `/home/aakash/JitterBug/restart.sh`, together with the binary, Compose file and runtime Dockerfile. `tools/` contains local-only transport scripts and credentials; read `tools/README.md`, and never commit its secrets.
- [`.claude/agents/deployment-operator.md`](.claude/agents/deployment-operator.md) is the deployment checklist for the next agent. The full container setup and recovery notes are in `docs/developer.md`.

After each completed change, run the appropriate checks and independent review, then deploy to the test server with `python tools/ship/deploy_test.py`. Once that passes, run `python tools/ship/deploy_live.py --live`. This builds the frontend and Linux binary, uploads the deployment files, rebuilds the runtime image on Linux, backs up through the existing container, recreates the container with the same mounts and waits for health. A failed start restores the previous image; never silently start a bare process instead. Do not call a plain `docker restart` an update: it keeps running the old image.

The owner has already approved this routine live update; do not ask again for each finished step. This does not authorize unrelated live-data deletion, database restoration or history rewriting. Check live health and the expected version, Docker's healthy state, both mounts, and that the old standalone live process remains stopped. Record what changed in `CHANGELOG.md`, update behaviour docs when needed, and commit as `CreativeCheebs`. Deployment-only and documentation-only work can keep the existing app version; a version bump still needs its own dated change-log entry and tag.

For a new Linux installation, create the data and backup folders under the intended service directory, build `reskon:local` with `Dockerfile`, and start it with `docker compose up -d`. Follow `docs/developer.md` for user/group and environment settings. **Do not repeat first-install steps on the existing live data.** Do not rerun the one-time migration to perform an ordinary update.

## Rules that are easy to break

- **Schema:** migration 001 is the full schema. After first run, only additive migrations (`002_*.sql`, ...). Update `SPEC.md` section 15 (how the data is stored) with each.
- **Derived values** (ages, first started, completed, time in status, points, progress, segments, weighted subtype hours, effective severity) are computed on read in `internal/db` (mostly `derive.go`), returned by the API, and **never** stored or recomputed in the client.
- **Status changes** only through `db.Move` / `POST /api/tasks/:id/move` (or status deletion), which writes the `status_transition` row in the same transaction. The log is append-only.
- **Code branches on `status_category.behaviour`**, never on a status or type name.
- **All energy types are equal** (Change 001). There is no spend/restore: `energy_type.direction` stays in the table and nothing reads it. Every type earns points; lists of types are one flat list.
- **One version number:** `VERSION`, `internal/version/version.go` and `web/package.json` must agree (a Go test checks); the phone reads `VERSION` in Gradle. Bump it with the change that earns it and tag the commit `v<version>`. `Updated` (the day) in `internal/version/version.go` is set to the day a build is sent out. See docs/developer.md › Version.
- **Types are never subtracted from or divided by each other.** Adding them up is fine (everything counts). No balance, net, "work ÷ rest" or productivity-rate metric may exist (`TestNoMetricNetsEnergyTypes`).
- **Metrics are a registry, not free SQL.** A new measure is one `register(...)` in `internal/db/metrics_*.go`; a new chart is one renderer in `web/src/dashboard/viz/`. Totals and running sums come from the server.
- **Session points are stored at log time** (hours × share × the type's `points_per_hour` × difficulty, the part's else the session's task's else 1). An edit that changes hours, intensity, energy types or shares, or task recalculates them at today's rates (Change 002); a rate change alone never does, unless the user asks (`"recalculate": true`).
- **Filters resolve on the server** (`GET /api/tasks?view=:id`). The client sends a view id, not a query.
- **The task key is never shown on cards or in tables**, only in the task panel.
- **Capture never writes** and never fails because the LLM is down: `capture.Parser.Parse` always returns a usable form.
- **Custom fields:** unknown keys are kept, never stripped; `key` and `type` are immutable.
- Optimistic concurrency: task PATCH carries `updated_at`; 409 returns `{error, detail, current}`. Moves are last-write-wins.

## Code style

Boring over clever. Plain SQL, no ORM or query builder. Split files by feature; split any file passing ~400 lines. Use the spec's vocabulary: area, session, subtype, energy type, state, transition. One commit per step; never mix a refactor with a feature; don't reformat files you didn't change.

When the spec is silent: stop and ask. If working unattended and blocked, take the most reversible option, build the smallest version, and add it to **Open questions** in `docs/decisions.md`.

## Where things are

| Area | Server | Client |
| --- | --- | --- |
| Tasks, keys, PATCH concurrency | `internal/db/tasks.go` | `web/src/task/TaskPanel.tsx` |
| Move, transitions, board_pos | `internal/db/transitions.go`, `boardpos.go` | `web/src/board/` |
| Derived values | `internal/db/derive.go`, `cycletime.go`, `states.go` | display only |
| Views and filters | `internal/db/tasks_query.go`, `views.go` | `web/src/views/` |
| Lookups admin | `internal/db/admin.go`, `areas.go` | `web/src/admin/` |
| Sessions, day totals | `internal/db/sessions.go`, `day.go` | `web/src/sessions/` |
| Custom fields | `internal/db/customfields.go` | `web/src/fields/`, `web/src/admin/CustomFieldSettings.tsx` |
| Quick capture | `internal/capture/`, `internal/db/capture.go` | `web/src/capture/` |
| Accounts, sign-in | `internal/auth/`, `internal/api/auth.go` | `web/src/auth/` |
| Metrics API (registry, guard) | `internal/db/metrics*.go` | `web/src/dashboard/viz/` |
| Dashboards, widgets, layout | `internal/db/dashboards.go` | `web/src/dashboard/` |
| Day plan, readout, suggestions | `internal/db/day.go`, `dayplan.go` | `web/src/day/` |
| Buffs and debuffs | `internal/db/states.go` | `web/src/states/` |
