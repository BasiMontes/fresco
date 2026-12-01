#!/usr/bin/env bun
/**
 * FRESCO-1286: a fake Stripe for the local stack. `bun run chaos:fake-stripe`
 *
 * It answers the calls of the checkout, portal and webhook flows (prices, customers, subscriptions, Checkout
 * sessions, billing portal) from memory, delivers signed webhooks like Stripe would, and can stop answering on
 * demand. Refunds, disputes and the reconcile cron's customer read are not served. The app talks to it through
 * `STRIPE_FAKE_API_URL` (`lib/stripe.ts`). It listens on 127.0.0.1 only, refuses any key that is not `sk_test_`
 * and only delivers webhooks to this machine. It signs them with its own fixed secret (`whsec_fake_local`), never
 * with one from the shell, which may be a real one. Project-owned, `bun run up` does not overwrite it.
 *
 *   POST /_control/fault                      {"mode": "ok" | "silent" | "slow", "delayMs": 6000, "match": "GET /v1/subscriptions/"}
 *   GET  /_control/requests                   every /v1 call received, with the mode it got
 *   POST /_control/sessions/<id>/complete     "pays" a Checkout session; answers with the webhook event
 *   POST /_control/events/<id>/deliver        sends that event, signed, to the app; same id on every delivery
 */

import process from 'node:process';

import Stripe from 'stripe';

type Json = Record<string, unknown>;

interface Fault { mode: 'ok' | 'silent' | 'slow', delayMs: number, match: string }

interface Session extends Json { id: string, customer: string, status: 'open' | 'complete' | 'expired', priceId: string, trialDays: number }

const LOCAL_HOSTS: ReadonlySet<string> = new Set(['127.0.0.1', 'localhost']);

const newId = (prefix: string) => `${prefix}_fake_${crypto.randomUUID().replaceAll('-', '')}`;
const nowSeconds = () => Math.floor(Date.now() / 1000);
const list = (data: unknown[]) => ({ object: 'list', data, has_more: false });

function stripeError(status: number, message: string, code?: string): Response {
  return Response.json({ error: { type: 'invalid_request_error', message, code } }, { status });
}

/** A Pro price in euros. The id gives the period: one with "year" or "anual" is the yearly price, any other the monthly. */
function proPrice(id: string) {
  const yearly = /year|anual/i.test(id);
  return { id, object: 'price', livemode: false, unit_amount: yearly ? 3999 : 499, currency: 'eur', tax_behavior: 'inclusive', recurring: { interval: yearly ? 'year' : 'month', interval_count: 1 } };
}

export function startFakeStripe({ port = 0, webhookUrl = 'http://127.0.0.1:3100/api/stripe/webhook', webhookSecret = 'whsec_fake_local' } = {}) {
  if (!LOCAL_HOSTS.has(new URL(webhookUrl).hostname)) {
    throw new Error(`the fake Stripe only delivers webhooks to this machine, not to ${webhookUrl}`);
  }

  const customers = new Map<string, Json & { id: string, metadata: Record<string, string> }>();
  const sessions = new Map<string, Session>();
  const subscriptions = new Map<string, Json & { id: string, customer: string }>();
  const events = new Map<string, Json>();
  const replies = new Map<string, unknown>();
  const requests: Array<{ at: string, call: string, mode: Fault['mode'] }> = [];
  let fault: Fault = { mode: 'ok', delayMs: 0, match: '' };
  let base = '';

  /** One `/v1` call. `params` is the form body of a POST or the query of a GET, with Stripe's bracket keys. */
  function answer(method: string, path: string, params: URLSearchParams): unknown {
    const call = `${method} ${path}`;
    const customer = params.get('customer') ?? '';

    if (call === 'GET /v1/customers/search') {
      const userId = /:'(.*)'$/.exec(params.get('query') ?? '')?.[1];
      return { object: 'search_result', has_more: false, data: [...customers.values()].filter(c => c.metadata.supabase_user_id === userId) };
    }
    if (call === 'POST /v1/customers') {
      const created = { id: newId('cus'), object: 'customer', livemode: false, email: params.get('email'), metadata: { supabase_user_id: params.get('metadata[supabase_user_id]') ?? '' } };
      customers.set(created.id, created);
      return created;
    }
    if (method === 'GET' && path.startsWith('/v1/prices/')) {
      return proPrice(path.slice('/v1/prices/'.length));
    }
    if (call === 'GET /v1/subscriptions') {
      return list([...subscriptions.values()].filter(s => s.customer === customer));
    }
    if (method === 'GET' && path.startsWith('/v1/subscriptions/')) {
      const id = path.slice('/v1/subscriptions/'.length);
      return subscriptions.get(id) ?? stripeError(404, `No such subscription: '${id}'`, 'resource_missing');
    }
    if (call === 'POST /v1/checkout/sessions') {
      const id = newId('cs_test');
      const session: Session = {
        id,
        object: 'checkout.session',
        livemode: false,
        mode: 'subscription',
        status: 'open',
        payment_status: 'unpaid',
        customer,
        client_reference_id: params.get('client_reference_id'),
        subscription: null,
        url: `${base}/pay/${id}`,
        priceId: params.get('line_items[0][price]') ?? '',
        trialDays: Number(params.get('subscription_data[trial_period_days]') ?? 0),
      };
      sessions.set(id, session);
      return session;
    }
    if (call === 'GET /v1/checkout/sessions') {
      return list([...sessions.values()].filter(s => s.customer === customer && s.status === (params.get('status') ?? s.status)));
    }
    const expired = /^POST \/v1\/checkout\/sessions\/([^/]+)\/expire$/.exec(call);
    const toExpire = expired && sessions.get(expired[1]);
    if (toExpire) {
      toExpire.status = 'expired';
      return toExpire;
    }
    if (call === 'POST /v1/billing_portal/sessions') {
      return { id: newId('bps'), object: 'billing_portal.session', livemode: false, customer, url: `${base}/portal` };
    }
    return stripeError(404, `fake Stripe has no handler for ${call}`);
  }

  /** What Stripe does when the person pays: a subscription exists and `checkout.session.completed` is emitted. */
  function complete(session: Session): Json {
    const price = proPrice(session.priceId);
    const trialEnd = session.trialDays ? nowSeconds() + session.trialDays * 86_400 : null;
    const subscription = {
      id: newId('sub'),
      object: 'subscription',
      livemode: false,
      customer: session.customer,
      status: trialEnd ? 'trialing' : 'active',
      trial_end: trialEnd,
      cancel_at_period_end: false,
      items: list([{
        id: newId('si'),
        current_period_end: trialEnd ?? nowSeconds() + (price.recurring.interval === 'year' ? 365 : 30) * 86_400,
        price,
      }]),
    };
    subscriptions.set(subscription.id, subscription);
    Object.assign(session, { status: 'complete', subscription: subscription.id, payment_status: trialEnd ? 'no_payment_required' : 'paid' });

    const event = { id: newId('evt'), object: 'event', type: 'checkout.session.completed', livemode: false, created: nowSeconds(), data: { object: { ...session } } };
    events.set(event.id, event);
    return event;
  }

  async function deliver(event: Json): Promise<Response> {
    const payload = JSON.stringify(event);
    const signature = await new Stripe('sk_test_fake').webhooks.generateTestHeaderStringAsync({ payload, secret: webhookSecret });
    try {
      const response = await fetch(webhookUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'stripe-signature': signature }, body: payload });
      return Response.json({ delivered: true, status: response.status, body: await response.text() });
    }
    catch (error) {
      return Response.json({ delivered: false, error: String(error) });
    }
  }

  async function control(request: Request, path: string): Promise<Response> {
    if (path === '/_control/requests') {
      return Response.json(requests);
    }
    if (path === '/_control/fault') {
      const wanted = await request.json() as Partial<Fault>;
      if (!['ok', 'silent', 'slow'].includes(wanted.mode ?? '')) {
        return stripeError(400, 'mode must be ok, silent or slow');
      }
      fault = { mode: wanted.mode!, delayMs: wanted.delayMs ?? 0, match: wanted.match ?? '' };
      return Response.json(fault);
    }
    const [, , kind, id, action] = path.split('/');
    const session = kind === 'sessions' && action === 'complete' ? sessions.get(id ?? '') : undefined;
    if (session?.status === 'open') {
      return Response.json(complete(session));
    }
    const event = kind === 'events' && action === 'deliver' ? events.get(id ?? '') : undefined;
    return event ? deliver(event) : stripeError(404, `nothing to do for ${path} (unknown id, or the session is not open)`);
  }

  const server = Bun.serve({
    hostname: '127.0.0.1',
    port,
    // Bun closes a quiet connection after 10 s by default; a silent Stripe has to stay silent.
    idleTimeout: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/_control/')) {
        return control(request, url.pathname);
      }
      if (url.pathname === '/portal' || sessions.has(url.pathname.replace('/pay/', ''))) {
        return new Response(`<!doctype html><meta charset="utf-8"><title>Fake Stripe</title><h1>Fake Stripe (local)</h1><p>${url.pathname}</p>`, { headers: { 'Content-Type': 'text/html' } });
      }
      if (!request.headers.get('authorization')?.startsWith('Bearer sk_test_')) {
        return stripeError(401, 'the fake Stripe only accepts sk_test_ keys');
      }

      const params = request.method === 'GET' ? url.searchParams : new URLSearchParams(await request.text());
      const call = `${request.method} ${url.pathname}`;
      const mode = call.includes(fault.match) ? fault.mode : 'ok';
      requests.push({ at: new Date().toISOString(), call, mode });
      if (mode === 'silent') {
        return new Promise<Response>(() => {});
      }
      if (mode === 'slow') {
        await Bun.sleep(fault.delayMs);
      }

      const key = request.headers.get('idempotency-key');
      const body = (key && replies.get(key)) || answer(request.method, url.pathname, params);
      if (body instanceof Response) {
        return body;
      }
      if (key && request.method === 'POST') {
        replies.set(key, body);
      }
      return Response.json(body);
    },
  });
  base = `http://127.0.0.1:${server.port}`;

  return { url: base, stop: async () => server.stop(true) };
}

if (import.meta.main) {
  const fake = startFakeStripe({
    port: Number(process.env.STRIPE_FAKE_PORT ?? 12_111),
    webhookUrl: process.env.STRIPE_FAKE_WEBHOOK_URL,
  });
  console.log(`fake Stripe listening on ${fake.url}`);
}
