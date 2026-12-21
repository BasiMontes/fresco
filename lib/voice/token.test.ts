import { describe, expect, test } from 'bun:test';
import { bearerToken, hashVoiceToken, isVoiceToken, newVoiceToken, VOICE_TOKEN_TTL_DAYS, voiceTokenExpiry } from './token';

// FRESCO-1449 — the token of the voice shortcut: unguessable, stored only as a hash, read from a header and never from a URL.

describe('voice token', () => {
  test('a new token is 256 bits of URL-safe text and two tokens differ', () => {
    const token = newVoiceToken();

    expect(isVoiceToken(token)).toBe(true);
    expect(token).toHaveLength(43);
    expect(newVoiceToken()).not.toBe(token);
  });

  test('the hash is a stable SHA-256 hex and never equals the token', () => {
    const token = newVoiceToken();

    expect(hashVoiceToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashVoiceToken(token)).toBe(hashVoiceToken(token));
    expect(hashVoiceToken(token)).not.toBe(token);
  });

  test.each([undefined, null, 42, '', 'short', `${'a'.repeat(43)}!`, 'a'.repeat(44)])('%p is not a token', (value) => {
    expect(isVoiceToken(value)).toBe(false);
  });

  test('reads the token from a Bearer header', () => {
    const token = newVoiceToken();

    expect(bearerToken(new Headers({ authorization: `Bearer ${token}` }))).toBe(token);
    expect(bearerToken(new Headers({ authorization: `bearer ${token}` }))).toBe(token);
  });

  test.each(['', 'Basic abc', 'Bearer', 'Bearer short', `Token ${'a'.repeat(43)}`])('refuses the header %p', (header) => {
    expect(bearerToken(new Headers(header ? { authorization: header } : {}))).toBeNull();
  });

  test('a token made now expires in 90 days', () => {
    const now = new Date('2026-12-21T10:00:00Z');

    expect(VOICE_TOKEN_TTL_DAYS).toBe(90);
    expect(voiceTokenExpiry(now).toISOString()).toBe('2027-03-21T10:00:00.000Z');
  });
});
