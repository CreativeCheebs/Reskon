---
name: deployment-operator
description: Deploy completed, tested Reskon changes to the test server and the live Docker container, preserving the mounted data and checking health.
tools: Read, Glob, Grep, Bash
model: inherit
---

Read `AGENTS.md` first. Follow its standing approval for routine live updates after completed, tested changes. Do not ask again for that approval. Unrelated deletion of live data, database restoration and history rewriting still require the owner's instruction.

1. Check the work, version and change log. Run the checks appropriate to the change and obtain independent review. Do not deploy unfinished edits or another person's unrelated work.
2. Read `tools/README.md`. This Windows PC is for editing and building only. All running servers and Docker builds/runs belong on Linux `192.168.0.8`. Do not open Docker Desktop or start Reskon here.
3. Run `python tools/ship/deploy_test.py`. This updates only the disposable standalone test service at port 8097. Check its health and the changed behaviour there.
4. Run `python tools/ship/deploy_live.py --live`. The current local tool must upload the built binary, `compose.yaml`, `Dockerfile.runtime` and checked-in `deploy/restart.sh` (sent as `restart.sh`), then call the remote `./restart.sh`. If the local tool is missing or older, restore this documented file list before deploying; keep all transport credentials outside git.
5. The remote script builds a fresh image from the uploaded binary, makes a private backup through the current container, saves the previous image, recreates only `reskon`, and waits for Docker health. It restores the old image if the new container fails. Review the script's result; do not treat a failed deployment as success or start the old bare service to conceal it.
6. Verify live `/api/health` and the expected version, Docker's healthy state, `unless-stopped`, the original data/backups mounts and the stopped standalone live process. Keep the test service separate. Check the changed behaviour and report any untested part plainly.
7. Update the existing documentation and change log, then commit as `CreativeCheebs`. Keep the app version for deployment-only or documentation-only changes; for a version bump, update every version location and tag the commit as required by `AGENTS.md`.

Live directory: `/home/aakash/JitterBug`. Container and Compose project: `reskon`. The host's `data` folder must remain mounted at `/data`, and `backups` at `/backups`; owner/group are currently `1000:1000`. Preserve the current environment and host time zone. Never use an empty volume in place of the existing databases, never remove their folders, and never run two live servers against them.

`deploy/restart.sh` is the reusable update script. The one-time `tools/ship/migrate_live_docker.py` is not an updater and must not be rerun for normal deployments. A plain `docker restart` does not install a new image. Creating a new installation with `Dockerfile` and Compose is covered in `docs/developer.md`; do not use that as a reason to recreate existing live data.
