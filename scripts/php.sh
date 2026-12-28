#!/usr/bin/env bash
# Runs a command inside the PHP 8.5 image, from backend/.
# Examples: scripts/php.sh composer install    scripts/php.sh php artisan test
set -euo pipefail
cd "$(dirname "$0")/.."

if ! docker info >/dev/null 2>&1; then
  if [[ $(id -u) == 0 ]] && command -v dockerd >/dev/null; then
    nohup dockerd >/tmp/dockerd.log 2>&1 &
    for _ in $(seq 30); do docker info >/dev/null 2>&1 && break; sleep 1; done
  else
    echo "Docker no está corriendo." >&2
    exit 1
  fi
fi

docker image inspect mireceta-php:dev >/dev/null 2>&1 || scripts/build-php.sh >&2

args=(--rm --network host --user "$(id -u):$(id -g)" -e HOME=/tmp -e COMPOSER_CACHE_DIR=/tmp/composer
  -v "$PWD:/repo" -v "${XDG_CACHE_HOME:-$HOME/.cache}/mireceta-composer:/tmp/composer" -w /repo/backend)
mkdir -p "${XDG_CACHE_HOME:-$HOME/.cache}/mireceta-composer"
[[ -t 0 && -t 1 ]] && args+=(-it)
[[ -n "${HTTPS_PROXY:-}" ]] && args+=(-e HTTPS_PROXY -e https_proxy)

exec docker run "${args[@]}" mireceta-php:dev "$@"
