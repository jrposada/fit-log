#!/usr/bin/env bash
# Runs on the VPS, piped over ssh by .github/workflows/release.yml:
#
#   ssh vps "bash -s -- <version>" < .github/scripts/deploy-backend.sh
#
# Expects the deploy files already copied into <dir>, next to a hand-made
# .env.prod. Usage: deploy-backend.sh <version> [dir]
set -euo pipefail

version=${1:-}
dir=${2:-/opt/fit-log/backend}

if [[ ! $version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
  echo "Invalid version '$version': expected X.Y.Z or X.Y.Z-beta.N." >&2
  exit 1
fi

cd "$dir"

if [[ ! -f .env.prod ]]; then
  echo ".env.prod is missing in $dir: create it as in docs/server-setup.md step 4." >&2
  exit 1
fi

printf 'BACKEND_TAG=%s\n' "$version" > release.env

compose=(docker compose -f docker-compose.prod.yml --env-file .env.prod --env-file release.env)
"${compose[@]}" pull
"${compose[@]}" up -d --remove-orphans

# The Caddyfile is a single-file bind mount: the copy step replaces the file,
# so a running container can still see the old one. </dev/null because this
# script itself arrives on stdin, and exec would swallow the rest of it.
if ! "${compose[@]}" exec -T caddy cat /etc/caddy/Caddyfile </dev/null | cmp -s - deploy/Caddyfile; then
  "${compose[@]}" up -d --force-recreate --no-deps caddy
fi

# Keep the deployed version and the 2 newest others. By creation date, not
# semver: after a rollback the deployed version is an old one. Cleanup never
# fails the deploy.
image=ghcr.io/jrposada/fit-log-backend
mapfile -t old < <(
  TZ=UTC docker image ls "$image" --format '{{.CreatedAt}}|{{.Tag}}' | sort -r |
    awk -F'|' -v keep="$version" '$2 != keep && $2 ~ /^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$/ && ++n > 2 { print $2 }'
)
for tag in "${old[@]}"; do
  docker rmi "$image:$tag" || echo "Could not remove $image:$tag." >&2
done
docker image prune -f || echo "Could not prune dangling images." >&2
