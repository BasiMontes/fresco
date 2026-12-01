/**
 * FRESCO-1286: the fake Stripe is exercised with the real SDK and the app's own billing helpers, so a field the
 * app starts to read and the fake does not send fails here, not in the middle of an experiment.
 *
 * The fake runs as its own process, as in an experiment: inside the test process `bun-test-setup.ts` swaps `fetch`
 * and `Response` for the happy-dom ones, which neither `Bun.serve` nor a plain http call to 127.0.0.1 accept.
 */
import type { AddressInfo } from 'node:net';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import Stripe from 'stripe';
import { checkoutSessionWindow, ensureCheckoutCustomer, expireOtherOpenCheckoutSessions, subscriptionStanding } from '../../lib/billing/checkout-guard';
import { resolveFakeStripeAddress } from '../../lib/billing/stripe-connection';
import { isTransientStripeError, retrieveLiveSubscription } from '../../lib/billing/stripe-errors';
import { PRO_TRIAL_SUBSCRIPTION_DATA } from '../../lib/legal/pro-terms';
import { resolveProUpdateFromSession } from '../../lib/stripe';
import { STRIPE_API_VERSION } from '../../lib/stripe-api-version';
import { startFakeStripe } from './fake-stripe';

const KEY = 'sk_test_fake_unit';
// The fake's own secret: it must never sign with one taken from the shell, which may be a real one.
const SECRET = 'whsec_fake_local';
const PRICE = 'price_fake_month';

const nativeFetch = (globalThis as { __FRESCO_NATIVE_FETCH__?: typeof fetch }).__FRESCO_NATIVE_FETCH__ ?? fetch;

const received: Array<{ signature: string, payload: string }> = [];
const webhook = createServer((request, response) => {
  let payload = '';
  request.on('data', (chunk) => { payload += String(chunk); });
  request.on('end', () => {
    received.push({ signature: String(request.headers['stripe-signature']), payload });
    response.writeHead(500).end('ok');
  });
});
let fake: { url: string, process: ReturnType<typeof Bun.spawn> };

/** The SDK aborts with the happy-dom `AbortSignal`, which the native `fetch` rejects: honour it from outside. */
async function sdkFetch(input: string | URL | Request, init: RequestInit = {}): Promise<Response> {
  const { signal, ...rest } = init;
  const aborted = new Promise<never>((_, reject) => {
    signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
  });
  return Promise.race([nativeFetch(input, rest), aborted]);
}

function client(options: { key?: string, timeout?: number } = {}): Stripe {
  const previous = process.env.STRIPE_FAKE_API_URL;
  process.env.STRIPE_FAKE_API_URL = fake.url;
  const address = resolveFakeStripeAddress(KEY);
  if (previous === undefined) { delete process.env.STRIPE_FAKE_API_URL; }
  else { process.env.STRIPE_FAKE_API_URL = previous; }

  return new Stripe(options.key ?? KEY, { apiVersion: STRIPE_API_VERSION, maxNetworkRetries: 1, timeout: options.timeout ?? 2000, httpClient: Stripe.createFetchHttpClient(sdkFetch as typeof fetch), ...address });
}

async function control<T>(path: string, body?: unknown): Promise<T> {
  const response = await nativeFetch(`${fake.url}/_control/${path}`, { method: path === 'requests' ? 'GET' : 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
  return await response.json() as T;
}

beforeAll(async () => {
  await new Promise<void>(resolve => webhook.listen(0, '127.0.0.1', resolve));
  const child = Bun.spawn([process.execPath, join(import.meta.dir, 'fake-stripe.ts')], {
    env: { ...process.env, STRIPE_FAKE_PORT: '0', STRIPE_FAKE_WEBHOOK_URL: `http://127.0.0.1:${(webhook.address() as AddressInfo).port}/api/stripe/webhook`, STRIPE_WEBHOOK_SECRET_DEV: 'whsec_from_the_shell' },
    stdout: 'pipe',
  });
  const { value } = await child.stdout.getReader().read();
  const url = /http:\/\/127\.0\.0\.1:\d+/.exec(new TextDecoder().decode(value))?.[0];
  if (!url) { throw new Error('the fake Stripe did not print its address'); }
  fake = { url, process: child };
});

afterAll(() => {
  fake?.process.kill();
  webhook.close();
});

describe('fake Stripe (FRESCO-1286)', () => {
  test('serves the checkout the app runs, then the paid session grants Pro and its event arrives signed, twice with the same id', async () => {
    const stripe = client();
    const customer = await ensureCheckoutCustomer(stripe, { userId: 'user-1', email: 'a@example.test', storedCustomerId: null });
    expect(await ensureCheckoutCustomer(stripe, { userId: 'user-1', email: undefined, storedCustomerId: null })).toBe(customer);
    expect(await subscriptionStanding(stripe, customer)).toBe('none');

    const { idempotencyKey, expiresAt } = checkoutSessionWindow({ userId: 'user-1', interval: 'month' });
    const params: Stripe.Checkout.SessionCreateParams = { mode: 'subscription', line_items: [{ price: PRICE, quantity: 1 }], subscription_data: PRO_TRIAL_SUBSCRIPTION_DATA, customer, client_reference_id: 'user-1', expires_at: expiresAt, success_url: 'http://localhost:3100/profile', cancel_url: 'http://localhost:3100/profile' };
    const old = await stripe.checkout.sessions.create(params);
    const session = await stripe.checkout.sessions.create(params, { idempotencyKey });
    expect((await stripe.checkout.sessions.create(params, { idempotencyKey })).id).toBe(session.id);
    expect((await nativeFetch(session.url!)).status).toBe(200);

    await expireOtherOpenCheckoutSessions(stripe, { customerId: customer, keepSessionId: session.id });
    expect((await stripe.checkout.sessions.list({ customer, status: 'open' })).data.map(s => s.id)).toEqual([session.id]);
    expect((await stripe.checkout.sessions.list({ customer, status: 'expired' })).data.map(s => s.id)).toEqual([old.id]);

    const event = await control<Stripe.CheckoutSessionCompletedEvent>(`sessions/${session.id}/complete`);
    const subscription = await stripe.subscriptions.retrieve(event.data.object.subscription as string);
    expect(resolveProUpdateFromSession({ session: event.data.object, subscription, expectedPriceId: PRICE })).toMatchObject({ userId: 'user-1', stripeCustomerId: customer, stripeSubscriptionId: subscription.id });
    expect(await subscriptionStanding(stripe, customer)).toBe('subscribed');

    expect(await control(`events/${event.id}/deliver`)).toEqual({ delivered: true, status: 500, body: 'ok' });
    await control(`events/${event.id}/deliver`);
    const ids = await Promise.all(received.map(async ({ payload, signature }) => (await stripe.webhooks.constructEventAsync(payload, signature, SECRET)).id));
    expect(ids).toEqual([event.id, event.id]);

    expect((await stripe.billingPortal.sessions.create({ customer })).url).toBe(`${fake.url}/portal`);
  });

  test('serves both Pro prices with the fields the app reads before checkout', async () => {
    const { prices } = client();
    expect(await prices.retrieve(PRICE)).toMatchObject({ id: PRICE, unit_amount: 499, currency: 'eur', tax_behavior: 'inclusive', recurring: { interval: 'month', interval_count: 1 } });
    expect(await prices.retrieve('price_fake_year')).toMatchObject({ id: 'price_fake_year', unit_amount: 3999, currency: 'eur', tax_behavior: 'inclusive', recurring: { interval: 'year', interval_count: 1 } });
  });

  test('answers like Stripe for what it does not have, and refuses a live key', async () => {
    expect(await retrieveLiveSubscription(client(), 'sub_missing')).toBeNull();
    await expect(client().charges.list()).rejects.toThrow('fake Stripe has no handler for GET /v1/charges');
    await expect(client({ key: 'sk_live_never' }).subscriptions.list()).rejects.toThrow('only accepts sk_test_ keys');
  });

  test('goes silent or slow only for the calls it is told to, and logs every attempt', async () => {
    const stripe = client({ timeout: 300 });
    await control('fault', { mode: 'silent', match: 'GET /v1/subscriptions/sub_mute' });
    const error = await stripe.subscriptions.retrieve('sub_mute').catch((failure: unknown) => failure);
    expect(isTransientStripeError(error)).toBe(true);
    expect((await stripe.subscriptions.list({ customer: 'cus_none' })).data).toEqual([]);

    const attempts = (await control<Array<{ call: string, mode: string }>>('requests')).filter(r => r.call.endsWith('/sub_mute'));
    expect(attempts.map(r => r.mode)).toEqual(['silent', 'silent']);

    await control('fault', { mode: 'slow', delayMs: 100 });
    const start = Date.now();
    await stripe.subscriptions.list({ customer: 'cus_none' });
    expect(Date.now() - start).toBeGreaterThanOrEqual(95);
    await control('fault', { mode: 'ok' });
  });

  test('only delivers webhooks to this machine', () => {
    expect(() => startFakeStripe({ webhookUrl: 'https://fresco-pro.vercel.app/api/stripe/webhook' })).toThrow('only delivers webhooks to this machine');
  });
});
