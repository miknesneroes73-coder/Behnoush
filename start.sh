#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if ! command -v pnpm >/dev/null 2>&1; then
  corepack enable
  corepack prepare pnpm@9.15.9 --activate
fi

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Se creó .env a partir de .env.example. Revisa la contraseña de administración antes de un despliegue."
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

pnpm install
pnpm dev
