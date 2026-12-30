#!/usr/bin/env bash
# Starts the live site, or brings it to the newest version on GitHub. Uploads and settings stay.
#   bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -e .env ] || { echo 'First run: bash deploy/settings.sh' >&2; exit 1; }

git pull --ff-only
# The old version runs until the new one is built.
sudo docker compose up -d --build --remove-orphans
# Caddy reads its file only at the start.
sudo docker compose up -d --force-recreate --no-deps caddy
# Old versions would fill the disk.
sudo docker image prune -f
sudo docker compose ps
