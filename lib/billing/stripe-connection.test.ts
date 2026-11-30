import { afterEach, describe, expect, test } from 'bun:test';
import { resolveFakeStripeAddress } from './stripe-connection';

const OLD_ENV = { ...process.env };

describe('resolveFakeStripeAddress (FRESCO-1286)', () => {
  // Read on every use: `afterEach` replaces `process.env` with a copy.
  const env = () => process.env as Record<string, string | undefined>;

  function useFake(url: string | undefined) {
    delete env().VERCEL_ENV;
    env().STRIPE_FAKE_API_URL = url;
    if (url === undefined) { delete env().STRIPE_FAKE_API_URL; }
  }

  afterEach(() => {
    process.env = { ...OLD_ENV };
  });

  test('without the variable the client talks to Stripe', () => {
    useFake(undefined);
    expect(resolveFakeStripeAddress('sk_test_unit')).toBeUndefined();
  });

  test('a loopback http URL with a test key points the client at the fake', () => {
    useFake('http://127.0.0.1:12111');
    expect(resolveFakeStripeAddress('sk_test_unit')).toEqual({ host: '127.0.0.1', port: 12111, protocol: 'http' });
  });

  test('a production build ignores the variable', () => {
    useFake('http://127.0.0.1:12111');
    env().NODE_ENV = 'production';
    expect(resolveFakeStripeAddress('sk_live_unit')).toBeUndefined();
  });

  test.each([
    'https://127.0.0.1:12111',
    'http://localhost:12111',
    'http://127.0.0.1.example.com:12111',
    'http://api.stripe.com:80',
    'http://127.0.0.1',
    'http://127.0.0.1:12111/v1',
    'http://user@127.0.0.1:12111',
    'not a url',
  ])('refuses %s', (url) => {
    useFake(url);
    expect(() => resolveFakeStripeAddress('sk_test_unit')).toThrow('STRIPE_FAKE_API_URL');
  });

  test.each(['sk_live_unit', 'rk_live_unit', ''])('refuses the key "%s"', (key) => {
    useFake('http://127.0.0.1:12111');
    expect(() => resolveFakeStripeAddress(key)).toThrow('STRIPE_FAKE_API_URL');
  });

  test('refuses to work on a Vercel deploy', () => {
    useFake('http://127.0.0.1:12111');
    env().VERCEL_ENV = 'preview';
    expect(() => resolveFakeStripeAddress('sk_test_unit')).toThrow('STRIPE_FAKE_API_URL');
  });
});
