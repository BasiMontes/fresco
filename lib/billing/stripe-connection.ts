import { STRIPE_CLIENT_LIMITS } from '@/lib/billing/stripe-limits';

/**
 * FRESCO-1286: the address of the local fake Stripe (`scripts/chaos/fake-stripe.ts`), or `undefined` to talk to
 * Stripe. It is a tool for chaos experiments, not a deploy option: a production build ignores
 * `STRIPE_FAKE_API_URL` altogether, and anywhere else a value is refused unless it is a plain
 * `http://127.0.0.1:<port>`, the key is a test key and there is no `VERCEL_ENV`. A refusal throws: silently
 * falling back to the real Stripe would send an experiment to the network.
 */
export function resolveFakeStripeAddress(secretKey: string): { host: string, port: number, protocol: 'http' } | undefined {
  if (process.env.NODE_ENV === 'production') {
    return undefined;
  }
  const raw = process.env.STRIPE_FAKE_API_URL;
  if (!raw) {
    return undefined;
  }

  const url = URL.parse(raw);
  const isLoopbackOrigin = url !== null && url.hostname === '127.0.0.1' && url.port !== '' && url.href === `http://127.0.0.1:${url.port}/`;
  if (!isLoopbackOrigin || !secretKey.startsWith('sk_test_') || process.env.VERCEL_ENV) {
    throw new Error('STRIPE_FAKE_API_URL is only allowed as http://127.0.0.1:<port>, with a sk_test_ key and outside Vercel.');
  }

  return { host: url.hostname, port: Number(url.port), protocol: 'http' };
}

/** What `lib/stripe.ts` adds to the SDK client: the time limits and, in a local experiment only, the fake's address. */
export function stripeConnectionOptions(secretKey: string) {
  return { ...STRIPE_CLIENT_LIMITS, ...resolveFakeStripeAddress(secretKey) };
}
