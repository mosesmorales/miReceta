#!/usr/bin/env bash
# Laravel -> contracts/openapi.json -> TypeScript types for Angular.
# CI sets PHP_RUN="" to use the PHP already installed on the runner.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)

if [[ -z "${PHP_RUN+x}" ]]; then PHP_RUN="$root/scripts/php.sh"; fi

(cd "$root/backend" && $PHP_RUN php artisan scramble:export --path=../contracts/openapi.json)
[[ -d "$root/tools/contracts/node_modules" ]] || npm --prefix "$root/tools/contracts" ci
npm --prefix "$root/tools/contracts" run generate
