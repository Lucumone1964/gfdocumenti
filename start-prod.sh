#!/bin/sh
set -e
echo "[start-prod] running migrations..."
npx prisma migrate deploy || npx prisma db push --accept-data-loss
echo "[start-prod] seeding admin (best-effort)..."
node -e "require('@prisma/client');" 2>/dev/null && npx tsx prisma/seed.ts || true
echo "[start-prod] starting server..."
exec node dist/server.js
