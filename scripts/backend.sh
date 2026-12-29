#!/usr/bin/env bash
# Starts the local Convex backend, sets test values and pushes convex/ to it.
# Also writes .env.local, so `npm run dev` and `npm run build` use this backend.
set -euo pipefail
cd "$(dirname "$0")/.."

docker compose up -d --wait
key=$(docker compose exec -T convex ./generate_admin_key.sh | tail -1 | tr -d '\r')
cat > .env.local <<EOF
CONVEX_SELF_HOSTED_URL=http://127.0.0.1:3210
CONVEX_SELF_HOSTED_ADMIN_KEY=$key
VITE_CONVEX_URL=http://127.0.0.1:3210
EOF

# Placeholders, unless you export real ones. Enough to reach Google's page, not to sign in.
npx convex env set AUTH_GOOGLE_CLIENT_ID "${AUTH_GOOGLE_CLIENT_ID:-local-test-client}"
npx convex env set AUTH_GOOGLE_CLIENT_SECRET "${AUTH_GOOGLE_CLIENT_SECRET:-local-test-value}"
npx convex env set SITE_URL "${SITE_URL:-http://localhost:4173}"
npx convex dev --once --typecheck disable
