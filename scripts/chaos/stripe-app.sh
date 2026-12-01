#!/usr/bin/env bash
# FRESCO-1286: starts the app for the Stripe experiments (local Supabase stack + fake Stripe, no real key).
#
# usage: scripts/chaos/stripe-app.sh      needs `supabase start` and `bun run chaos:fake-stripe`
#
# The app gets ONLY the variables listed at the bottom (`env -i`), so nothing exported in the shell reaches it, and
# it refuses a checkout with a .env file that Next would load by itself. Emptied this way: email, PostHog, Sentry,
# Turnstile. See docs/workflows/chaos-experiments.md.
set -eu
cd "$(dirname "$0")/../.."

for file in .env .env.local .env.development .env.development.local; do
  if [ -e "$file" ]; then echo "refusing: $file exists and Next would load it. Use a worktree without it."; exit 9; fi
done

STATUS=$(supabase status -o json 2>/dev/null) || { echo "the local stack is not running (supabase start)"; exit 1; }
API=$(echo "$STATUS" | jq -r .API_URL)
case "$API" in http://127.0.0.1:*) ;; *) echo "refusing: this is not the local stack"; exit 9 ;; esac

exec env -i PATH="$PATH" HOME="$HOME" NEXT_TELEMETRY_DISABLED=1 \
  NEXT_PUBLIC_SUPABASE_URL="$API" \
  NEXT_PUBLIC_SUPABASE_ANON_KEY="$(echo "$STATUS" | jq -r .ANON_KEY)" \
  NEXT_PUBLIC_SUPABASE_FUNCTIONS_URL="$API/functions/v1" \
  SUPABASE_SERVICE_ROLE_KEY="$(echo "$STATUS" | jq -r .SERVICE_ROLE_KEY)" \
  STRIPE_FAKE_API_URL="http://127.0.0.1:${STRIPE_FAKE_PORT:-12111}" \
  STRIPE_SECRET_KEY=sk_test_chaos_dummy \
  STRIPE_PRICE_ID_PRO_MONTH=price_fake_month \
  STRIPE_PRICE_ID_PRO_ANUAL=price_fake_anual \
  STRIPE_WEBHOOK_SECRET_DEV=whsec_fake_local \
  ./node_modules/.bin/next dev --webpack -p 3100
