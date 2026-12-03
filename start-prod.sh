#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Se creó .env desde .env.example. Cámbialo antes de un despliegue público."
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

export NODE_ENV=production
export SERVE_WEB=true
export PORT="${PORT:-4317}"
export COOKIE_SECURE="${COOKIE_SECURE:-auto}"

pnpm install
pnpm build
pnpm render:start
