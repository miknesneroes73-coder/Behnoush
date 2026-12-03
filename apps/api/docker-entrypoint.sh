#!/bin/sh
set -e
cd /app/apps/api
node scripts/prepare-prisma.mjs
pnpm exec prisma generate --schema prisma/.schema.active.prisma
pnpm exec prisma db push --schema prisma/.schema.active.prisma
pnpm exec tsx prisma/seed.ts
exec node dist/main.js
