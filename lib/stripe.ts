import Stripe from 'stripe';
import { stripeConnectionOptions } from '@/lib/billing/stripe-connection';
import { STRIPE_API_VERSION } from './stripe-api-version';

// Server-only Stripe client (ADR-0007: Stripe Checkout, hosted, `subscription`
// mode). NEVER import this from a Client Component or any code path reachable
// by the browser — `STRIPE_SECRET_KEY` is a full-account secret, not a
// publishable key. Consumed today by `app/api/stripe/checkout/route.ts` and
// `app/api/stripe/webhook/route.ts` only.
//
// No dedicated zod schema for this one var (unlike `lib/env.ts`/
// `api/config/env.ts`) — a single required string doesn't earn a new schema
// file per STORY-FRESCO-228's implementation plan; this mirrors the same
// fail-fast-at-first-use judgment call those files make, just inlined.

function requireStripeSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;

  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is required — copy .env.example to .env and fill it in');
  }

  return key;
}

/**
 * The Stripe webhook signing secret for the endpoint registered against THIS
 * deploy's URL. Stripe issues one signing secret per registered endpoint, so
 * every environment verifies against a different secret.
 *
 * The env carries one secret per environment (set 2026-08-26), each paired
 * with a `STRIPE_WEBHOOK_ID_DESTINO_*` endpoint id:
 *   - `STRIPE_WEBHOOK_SECRET_DEV`  — `fresco-dev.vercel.app` + local `bun run dev`
 *   - `STRIPE_WEBHOOK_SECRET_PRE`  — `fresco-pre.vercel.app` (also what the e2e
 *                                    suite signs its fabricated events with,
 *                                    `tests/test-helpers.ts`)
 *   - `STRIPE_WEBHOOK_SECRET_PROD` — `fresco-pro.vercel.app`
 *
 * `VERCEL_ENV` is `production` | `preview` | undefined (local). Both Vercel
 * Preview deploys (`fresco-dev`, `fresco-pre`) report `preview`, so the branch
 * (`VERCEL_GIT_COMMIT_REF`) splits them. The legacy unscoped
 * `STRIPE_WEBHOOK_SECRET` (still in the Vercel Production scope) is kept as a
 * fallback so nothing breaks before/after the Vercel side is consolidated.
 * Before this switch the route always read the unscoped var, so every Preview
 * deploy returned "Webhook no configurado".
 */
export function resolveWebhookSecret(): string | undefined {
  if (process.env.VERCEL_ENV === 'production') {
    return process.env.STRIPE_WEBHOOK_SECRET_PROD ?? process.env.STRIPE_WEBHOOK_SECRET;
  }
  if (process.env.VERCEL_ENV === 'preview') {
    return process.env.VERCEL_GIT_COMMIT_REF === 'dev'
      ? process.env.STRIPE_WEBHOOK_SECRET_DEV
      : process.env.STRIPE_WEBHOOK_SECRET_PRE;
  }
  // local `bun run dev` — the DEV endpoint's secret, or a `stripe listen`
  // forwarding secret dropped into the legacy var.
  return process.env.STRIPE_WEBHOOK_SECRET_DEV ?? process.env.STRIPE_WEBHOOK_SECRET;
}

/**
 * The web app's own base URL for the current environment — used by
 * FRESCO-429's subscription-confirmation email to link back to
 * `/profile` ("manage your subscription"). The webhook has no `NextRequest`
 * to read an origin from (Stripe calls it server-to-server), so this mirrors
 * `resolveWebhookSecret()`'s exact `VERCEL_ENV` / `VERCEL_GIT_COMMIT_REF`
 * branch-detection shape rather than introducing a second pattern. Literal
 * URLs match `.agents/project.yaml` -> `environments.*.web_url` (all three
 * are auto-following Vercel Git Branch domains, not expected to change).
 */
export function resolveAppUrl(): string {
  if (process.env.VERCEL_ENV === 'production') {
    return 'https://fresco-pro.vercel.app';
  }
  if (process.env.VERCEL_ENV === 'preview') {
    return process.env.VERCEL_GIT_COMMIT_REF === 'dev'
      ? 'https://fresco-dev.vercel.app'
      : 'https://fresco-pre.vercel.app';
  }
  return 'http://localhost:3000';
}

let cachedStripe: Stripe | undefined;

function getStripe(): Stripe {
  cachedStripe ??= new Stripe(requireStripeSecretKey(), {
    apiVersion: STRIPE_API_VERSION, // Pinned to the installed SDK's version, never the account default.
    ...stripeConnectionOptions(requireStripeSecretKey()), // Time limits (FRESCO-1285), local fake (FRESCO-1286).
  });

  return cachedStripe;
}

/**
 * Initialized Stripe SDK client. Import this instead of constructing
 * `new Stripe(...)` at call sites.
 *
 * Lazy via a Proxy (mirrors `lib/env.ts`'s `clientEnv`) — validation runs on
 * the FIRST property read, not at module import. A staging build (2026-08-18)
 * broke on this: Next.js's page-data-collection pass imports the whole module
 * graph, including route handlers that only reference `stripe` when actually
 * invoked — an eager `new Stripe(...)` at module scope crashed the build the
 * moment `STRIPE_SECRET_KEY` was unset anywhere, not just when the route
 * actually ran.
 */
export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    const real = getStripe();
    return Reflect.get(real, prop, real);
  },
});

/** Billing period of a Pro subscription (FRESCO-844). */
export type ProInterval = 'month' | 'year';

/** One Pro price id, or the set of price ids that all count as Pro. */
export type ProPriceIds = string | readonly string[];

const PRO_PRICE_ENV: Record<ProInterval, string> = {
  month: 'STRIPE_PRICE_ID_PRO_MONTH',
  year: 'STRIPE_PRICE_ID_PRO_ANUAL',
};

/** Anything but an explicit `'year'` is the monthly plan: callers pass untrusted input straight in. */
export function parseProInterval(value: unknown): ProInterval {
  return value === 'year' ? 'year' : 'month';
}

/**
 * The Stripe price id for a Pro billing period, or `null` when this environment
 * has no price configured for it. The monthly price is always required by the
 * routes; the annual one is optional so an environment without it keeps working.
 */
export function getProPriceId(interval: ProInterval): string | null {
  return process.env[PRO_PRICE_ENV[interval]] || null;
}

/** Optional, comma-separated: the Pro prices that are no longer sold but still have subscribers (FRESCO-1163). */
const LEGACY_PRO_PRICES_ENV = 'STRIPE_PRICE_IDS_PRO_LEGACY';

/**
 * Every Pro price id. The webhook and the reconcile cron grant Pro for ANY of these. The monthly
 * price is the baseline: without it the environment counts as not configured (empty list),
 * whatever else is set.
 *
 * FRESCO-1163: after the current prices come the ones in `STRIPE_PRICE_IDS_PRO_LEGACY`. Changing the
 * price of Pro in Stripe makes a new Price object and leaves every existing subscriber on the old
 * one, which keeps renewing; if the old id were not accepted, their renewals would be refused and
 * Pro would lapse at the end of the period while Stripe kept charging them. Checkout still sells
 * only the current prices (`getProPriceId`).
 */
export function getProPriceIds(): string[] {
  const month = getProPriceId('month');
  if (!month) {
    return [];
  }
  const year = getProPriceId('year');
  const legacy = (process.env[LEGACY_PRO_PRICES_ENV] ?? '').split(',').map(id => id.trim()).filter(Boolean);
  return [...new Set([month, ...(year ? [year] : []), ...legacy])];
}

function isProPrice(actualPriceId: string | undefined, expected: ProPriceIds): boolean {
  return actualPriceId !== undefined && [expected].flat().includes(actualPriceId);
}

function describePrices(expected: ProPriceIds): string {
  return [expected].flat().join(' | ');
}

export interface ProUpdateFromSession {
  userId: string
  stripeCustomerId: string
  stripeSubscriptionId: string
  /** ISO timestamp — the trial's end date, becomes `user_profiles.plan_expires_at`. */
  planExpiresAt: string
}

/** Checkout payment states that mean the money is in, or none was due (the trial). */
const SETTLED_PAYMENT_STATUSES: ReadonlyArray<Stripe.Checkout.Session.PaymentStatus | undefined> = ['paid', 'no_payment_required'];

/** Subscription states that may be granted Pro from a completed Checkout. */
const LIVE_SUBSCRIPTION_STATUSES: ReadonlyArray<Stripe.Subscription.Status | undefined> = ['trialing', 'active'];

/**
 * Pure mapping from a completed Checkout Session + its Subscription to the
 * `user_profiles` write the webhook handler (`checkout.session.completed`)
 * performs. Kept side-effect-free and network-free on purpose — the network
 * calls (creating the session, fetching the subscription, verifying the
 * webhook signature, writing to Supabase) all live in
 * `app/api/stripe/webhook/route.ts`, so this is the one piece of that flow
 * that's trivially unit-testable (`lib/stripe.test.ts`).
 *
 * `client_reference_id` is set to the authenticated Supabase user id at
 * Checkout Session creation time (`app/api/stripe/checkout/route.ts`) — see
 * ADR-0007. `plan_expires_at` reads the subscription's `trial_end` while it is
 * `trialing` and its first `current_period_end` otherwise (FRESCO-859, a
 * resubscription without trial); renewals take over from there.
 *
 * Throws — rather than returning a partial/undefined shape — if the session
 * or subscription is missing a field this flow depends on. The webhook route
 * handler is the only caller, and it deliberately catches downstream errors
 * after signature verification (logs + still returns 200, to avoid Stripe
 * retry storms; a transient Stripe or database failure answers 500 instead,
 * ADR-0062) — so a thrown error here surfaces as a logged, non-fatal
 * failure, not a crash.
 */
export function resolveProUpdateFromSession({ session, subscription, expectedPriceId }: {
  session: Stripe.Checkout.Session
  subscription: Stripe.Subscription
  expectedPriceId: ProPriceIds
}): ProUpdateFromSession {
  const userId = session.client_reference_id;
  if (!userId) {
    throw new Error('Checkout session is missing client_reference_id — cannot map it to a user_profiles row.');
  }

  const stripeCustomerId = typeof session.customer === 'string' ? session.customer : session.customer?.id;
  if (!stripeCustomerId) {
    throw new Error('Checkout session is missing a Stripe customer id.');
  }

  // FRESCO-816 (A6-S10): a completed Checkout is not a paid one. `unpaid` is a delayed
  // payment method (bank debit) whose money has not arrived; Pro is granted only once
  // Stripe says the session is `paid`, or `no_payment_required` (the trial). Anything
  // else, including a missing value, is refused.
  if (!SETTLED_PAYMENT_STATUSES.includes(session.payment_status)) {
    throw new Error(`Checkout session payment_status is ${String(session.payment_status)}, not settled — refusing to grant Pro.`);
  }

  // FRESCO-816 (A6-S10): the subscription is read live, so a replayed or late
  // `checkout.session.completed` that arrives after the subscription ended finds it
  // `canceled` here and grants nothing, instead of re-granting Pro until the daily cron.
  if (!LIVE_SUBSCRIPTION_STATUSES.includes(subscription.status)) {
    throw new Error(`Subscription ${subscription.id} is ${String(subscription.status)}, not trialing or active — refusing to grant Pro.`);
  }

  // Code review on PR #100: without this check, ANY completed subscription
  // checkout in the Stripe account (not just the Pro price) would grant
  // `plan: 'pro'` — this is the only server-side check standing between
  // that and a Pro grant, since Checkout Session creation trusts whatever
  // price id the client requested.
  const actualPriceId = subscription.items.data[0]?.price.id;
  if (!isProPrice(actualPriceId, expectedPriceId)) {
    throw new Error(`Subscription price ${actualPriceId ?? '(none)'} does not match expected Pro price ${describePrices(expectedPriceId)} — refusing to grant Pro.`);
  }

  // FRESCO-859: a resubscription skips the trial (`isTrialAvailable`), so its
  // subscription is `active` with no `trial_end`; the first paid period is what
  // bounds Pro until the next renewal event. `current_period_end` lives on the
  // SubscriptionItem on the pinned API version (see `resolveRenewalUpdate`).
  const isTrialing = subscription.status === 'trialing';
  const periodEndSeconds = isTrialing ? subscription.trial_end : subscription.items.data[0]?.current_period_end;
  if (!periodEndSeconds) {
    throw new Error(`Subscription is missing ${isTrialing ? 'trial_end' : 'current_period_end'} — cannot compute plan_expires_at.`);
  }

  return {
    userId,
    stripeCustomerId,
    stripeSubscriptionId: subscription.id,
    planExpiresAt: new Date(periodEndSeconds * 1000).toISOString(),
  };
}

export interface RenewalUpdate {
  stripeCustomerId: string
  /** ISO timestamp — the current billing period's end, becomes `user_profiles.plan_expires_at`. */
  planExpiresAt: string
}

/**
 * Pure mapping from a `customer.subscription.updated` event's Subscription to
 * the `user_profiles` write the webhook handler performs on renewal (STORY-
 * FRESCO-230). Only called when the caller has already routed on event type —
 * this function itself gates on `status` so a caller mistake (e.g. wiring it
 * up to the wrong event) fails loudly instead of silently granting Pro.
 *
 * `current_period_end` is read off `subscription.items.data[0]`, not the
 * top-level `Subscription` object — on the pinned API version
 * (the `endive` release) that field lives on `Stripe.SubscriptionItem`, not
 * `Stripe.Subscription` (confirmed against the installed SDK's own
 * `.d.ts` files; the top-level field no longer exists on this API version's
 * type).
 *
 * A subscription with `status !== 'active'` is deliberately NOT handled here
 * — this keeps the function correct-by-construction for the "cancel request
 * doesn't downgrade mid-period" AC: Stripe sets `cancel_at_period_end: true`
 * but leaves `status: 'active'` until the period actually ends, so this
 * helper still returns a Pro-preserving update in that case, no special-case
 * branching on `cancel_at_period_end` needed. The eventual downgrade happens
 * via `resolveCancellationCustomerId` on `customer.subscription.deleted`.
 */
export function resolveRenewalUpdate(subscription: Stripe.Subscription, expectedPriceId: ProPriceIds): RenewalUpdate {
  if (subscription.status !== 'active') {
    throw new Error(`Subscription ${subscription.id} is not active (status: ${subscription.status}) — refusing to resolve a renewal update.`);
  }

  const stripeCustomerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
  if (!stripeCustomerId) {
    throw new Error('Subscription is missing a Stripe customer id.');
  }

  // Code review on PR #101: without this check, ANY active subscription for
  // an already-known Stripe customer would keep/grant Pro, regardless of
  // price -- same class of gap PR #100's review closed on the initial
  // checkout path.
  const actualPriceId = subscription.items.data[0]?.price.id;
  if (!isProPrice(actualPriceId, expectedPriceId)) {
    throw new Error(`Subscription price ${actualPriceId ?? '(none)'} does not match expected Pro price ${describePrices(expectedPriceId)} — refusing to renew Pro.`);
  }

  const currentPeriodEnd = subscription.items.data[0]?.current_period_end;
  if (!currentPeriodEnd) {
    throw new Error('Subscription is missing current_period_end — cannot compute plan_expires_at.');
  }

  return {
    stripeCustomerId,
    planExpiresAt: new Date(currentPeriodEnd * 1000).toISOString(),
  };
}

export interface PaymentStatusUpdate {
  stripeCustomerId: string
  /**
   * `'retrying'` — a charge failed but Stripe is still within its own retry
   * window (`past_due`); `plan` stays untouched. `'recovered'` — a retry
   * succeeded (`active`); `plan` stays untouched (it was already `'pro'`).
   * `'exhausted'` — Stripe has given up retrying (`unpaid`) without ever
   * canceling the subscription outright, so `customer.subscription.deleted`
   * may never fire for this customer; downgrades to `'free'` here so AC3
   * ("pago sigue fallando revierte a Free") holds regardless of which
   * dunning action (Cancel vs. mark Unpaid) the Stripe account is configured
   * with — see review discussion on STORY-FRESCO-232's PR.
   * `'trialing'` (FRESCO-1167) — still in trial; the caller re-reads `trial_end`.
   */
  kind: 'retrying' | 'recovered' | 'exhausted' | 'trialing'
}

/**
 * Pure mapping from a `customer.subscription.updated` event's Subscription to
 * the payment-failed signal the webhook handler writes to `user_profiles`
 * (STORY-FRESCO-232). Stripe's own retry schedule IS this story's "periodo de
 * gracia" (Out of Scope: no app-side retry scheduling) — `'retrying'` and
 * `'recovered'` cover that window without ever touching `plan`.
 *
 * Deliberately does NOT gate on price id like `resolveRenewalUpdate` does —
 * unlike granting/renewing Pro, reacting to a payment-status change for the
 * wrong price carries no risk of granting access, so the extra guard would
 * only add a silent no-op branch with no corresponding AC.
 *
 * Any other status (`canceled`, `incomplete`, `incomplete_expired`,
 * `paused`) is out of scope for this signal — returns `null`, and
 * the caller leaves both `plan` and `payment_failed_at` untouched.
 */
export function resolvePaymentStatusUpdate(subscription: Stripe.Subscription): PaymentStatusUpdate | null {
  const stripeCustomerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
  if (!stripeCustomerId) {
    throw new Error('Subscription is missing a Stripe customer id.');
  }

  if (subscription.status === 'past_due') {
    return { stripeCustomerId, kind: 'retrying' };
  }

  if (subscription.status === 'unpaid') {
    return { stripeCustomerId, kind: 'exhausted' };
  }

  if (subscription.status === 'active') {
    return { stripeCustomerId, kind: 'recovered' };
  }

  return subscription.status === 'trialing' ? { stripeCustomerId, kind: 'trialing' } : null;
}

/**
 * Pure mapping from a `customer.subscription.deleted` event's Subscription to
 * the Stripe customer id the webhook handler uses to look up the
 * `user_profiles` row to downgrade to `plan: 'free'` (STORY-FRESCO-230). This
 * event fires when Stripe actually ends the subscription (the paid period is
 * over) — not when a user merely requests cancellation.
 */
export function resolveCancellationCustomerId(subscription: Stripe.Subscription): string {
  const stripeCustomerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer?.id;
  if (!stripeCustomerId) {
    throw new Error('Subscription is missing a Stripe customer id.');
  }

  return stripeCustomerId;
}

/**
 * The subscription state a `user_profiles` row *should* be in, derived purely
 * from the live Stripe subscription. Consumed by the reconciliation job
 * (`GET /api/cron/stripe-reconcile`, ADR-0015) — the second, drift-correcting
 * write path into subscription state, subordinate to the webhook (ADR-0007).
 *
 * - `'pro'` — the subscription still entitles Pro. `planExpiresAt` is the
 *   period/trial end; `paymentFailed` is `true` only while Stripe is retrying
 *   a failed charge (`past_due`), which the caller turns into a
 *   `payment_failed_at` aviso without touching `plan`.
 * - `'downgrade'` — the subscription is definitively over (`canceled` /
 *   `unpaid` / `incomplete_expired`, or — decided by the caller — a Stripe
 *   `resource_missing`). Caller sets `plan: 'free'` and clears
 *   `payment_failed_at`, mirroring the webhook's `subscription.deleted` path.
 * - `'skip'` — no confident opinion (price is not the Pro price, a required
 *   period field is absent, or a status this job was not designed for like
 *   `incomplete` / `paused`). Caller leaves the row untouched and logs.
 */
export type ReconciledState
  = | { action: 'pro', planExpiresAt: string, paymentFailed: boolean }
    | { action: 'downgrade' }
    | { action: 'skip', reason: string };

export function resolveReconciledState(subscription: Stripe.Subscription, expectedPriceId: ProPriceIds): ReconciledState {
  const { status } = subscription;

  if (status === 'canceled' || status === 'unpaid' || status === 'incomplete_expired') {
    return { action: 'downgrade' };
  }

  if (status === 'active' || status === 'trialing' || status === 'past_due') {
    const item = subscription.items.data[0];

    // Same guard the webhook's grant/renewal paths apply — never let a
    // non-Pro subscription keep a `user_profiles` row on `plan: 'pro'`.
    const actualPriceId = item?.price.id;
    if (!isProPrice(actualPriceId, expectedPriceId)) {
      return { action: 'skip', reason: `subscription ${subscription.id} price ${actualPriceId ?? '(none)'} is not the Pro price ${describePrices(expectedPriceId)}` };
    }

    // `current_period_end` lives on the SubscriptionItem on the pinned API
    // version (see `resolveRenewalUpdate`); `trial_end` on the Subscription.
    const periodEndSeconds = status === 'trialing' ? subscription.trial_end : item?.current_period_end;
    if (!periodEndSeconds) {
      return { action: 'skip', reason: `subscription ${subscription.id} (${status}) is missing ${status === 'trialing' ? 'trial_end' : 'current_period_end'}` };
    }

    return {
      action: 'pro',
      planExpiresAt: new Date(periodEndSeconds * 1000).toISOString(),
      paymentFailed: status === 'past_due',
    };
  }

  // `incomplete`, `paused`, or any status added to Stripe later — this job
  // has no designed behaviour, so it must not guess.
  return { action: 'skip', reason: `subscription ${subscription.id} has out-of-scope status ${status}` };
}
