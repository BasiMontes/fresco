import { createHash, randomBytes } from 'node:crypto';

/** FRESCO-1449: how long a voice token works before the person has to make a new one. */
export const VOICE_TOKEN_TTL_DAYS = 90;

const TOKEN_PATTERN = /^[\w-]{43}$/;

/** A fresh token for the voice shortcut: 256 bits, URL-safe. Shown once and stored only as a hash. */
export function newVoiceToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashVoiceToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** `true` for the shape `newVoiceToken` produces; anything else is not worth a database call. */
export function isVoiceToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_PATTERN.test(value);
}

/** The token of an `Authorization: Bearer <token>` header, or `null`. A token in the URL would end up in logs. */
export function bearerToken(headers: Headers): string | null {
  const match = /^Bearer (\S+)$/i.exec(headers.get('authorization') ?? '');
  return match && isVoiceToken(match[1]) ? match[1] : null;
}

/** When a token made at `now` stops working. */
export function voiceTokenExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + VOICE_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}
