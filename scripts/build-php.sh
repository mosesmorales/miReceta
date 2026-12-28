#!/usr/bin/env bash
# Builds the PHP 8.5 development image (mireceta-php:dev) used by scripts/php.sh.
# Behind an HTTPS proxy with its own CA (Claude cloud threads), it first derives a
# base image that trusts that CA, so the Dockerfile itself stays free of proxy details.
set -euo pipefail
cd "$(dirname "$0")/.."

BASE=dunglas/frankenphp:1-php8.5
args=(--target dev -t mireceta-php:dev)

if [[ -n "${HTTPS_PROXY:-}" && -f "${SSL_CERT_FILE:-$HOME/.ccr/ca-bundle.crt}" ]]; then
  ctx=$(mktemp -d)
  trap 'rm -rf "$ctx"' EXIT
  cp "${SSL_CERT_FILE:-$HOME/.ccr/ca-bundle.crt}" "$ctx/ca.crt"
  docker build -t mireceta-php-base:proxy -f - "$ctx" <<EOF
FROM $BASE
COPY ca.crt /etc/ssl/certs/ca-certificates.crt
RUN sed -i 's|http://deb|https://deb|' /etc/apt/sources.list.d/*.sources
EOF
  args+=(--network host --build-arg "HTTPS_PROXY=$HTTPS_PROXY" --build-arg "https_proxy=$HTTPS_PROXY"
    --build-context "$BASE=docker-image://mireceta-php-base:proxy")
fi

docker build "${args[@]}" "$@" backend
