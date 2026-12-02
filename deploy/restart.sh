#!/bin/sh
# Live deployment entry point: package the uploaded binary, back up, replace
# only the Docker service, then restore the previous image if unhealthy.
set -eu
cd "$(dirname "$0")"
exec 9>.container-deploy.lock
flock -x 9
if [ -f .env ]; then set -a; . ./.env; set +a; fi
export RESKON_UID=$(stat -c %u data)
export RESKON_GID=$(stat -c %g data)
TS=$(date +%Y%m%d-%H%M%S)
WORK=$(mktemp -d /tmp/reskon-runtime.XXXXXXXX)
trap 'rm -rf "$WORK"' EXIT
cp jitterbug Dockerfile.runtime "$WORK/"
docker build -f "$WORK/Dockerfile.runtime" -t "reskon:deploy-$TS" "$WORK" > "$WORK/build.log" 2>&1 || { tail -20 "$WORK/build.log"; exit 1; }
mkdir -m 700 "backups/before-deploy-$TS"
docker exec reskon jitterbug backup "/backups/before-deploy-$TS"
# Keep the old container's log: recreating the container below wipes it.
# (The backup above already needs the container; "|| true" only keeps a
# failed log read from stopping the deploy.)
docker logs -t reskon > "backups/before-deploy-$TS/container.log" 2>&1 || true
OLD=$(docker inspect --format '{{.Image}}' reskon)
docker tag "$OLD" "reskon:rollback-$TS"
docker tag "reskon:deploy-$TS" reskon:local
healthy() {
  for i in $(seq 1 40); do
    if [ "$(docker inspect --format '{{.State.Health.Status}}' reskon 2>/dev/null)" = healthy ] && docker exec reskon wget -q -O - http://127.0.0.1:8080/api/health; then echo; return 0; fi
    sleep 1
  done
  return 1
}
if docker compose --env-file /dev/null -f compose.yaml -p reskon up -d --no-build && healthy; then exit 0; fi
echo 'New container unhealthy; rolling back to the previous image.'
docker tag "reskon:rollback-$TS" reskon:local
if docker compose --env-file /dev/null -f compose.yaml -p reskon up -d --no-build && healthy; then
  echo 'Previous image restored and healthy.'
else
  echo 'Rollback container needs attention.'
fi
exit 1
