/**
 * FRESCO-1325 — which recipes `apply-photo-generations.ts` may write to. Replacing a photo of our own bucket is
 * opt-in and limited to uploads older than a cutoff, so a clay icon already in place is never overwritten.
 */

import { describe, expect, test } from 'bun:test';
import { bucketObjectName, decidePhotoAction, objectNameFor, parseBucketCutoff } from './photo-replacement.ts';

const BUCKET = 'https://x.supabase.co/storage/v1/object/public/recipe-photos';
const STOCK_URL = 'https://images.unsplash.com/photo-1';
const CUTOFF = new Date('2026-11-06T00:00:00Z');

const request = {
  existingUrl: `${BUCKET}/abc.jpg`,
  replaceStock: false,
  bucketCutoff: CUTOFF,
  bucketUploadedAt: new Date('2026-11-05T16:00:00Z'),
};

describe('decidePhotoAction', () => {
  test('fills a recipe without a photo, whatever the flags', () => {
    expect(decidePhotoAction({ ...request, existingUrl: null, bucketUploadedAt: null })).toBe('fill');
  });

  test('replaces a bucket photo uploaded before the cutoff', () => {
    expect(decidePhotoAction(request)).toBe('replace-bucket');
  });

  test('keeps a bucket photo uploaded on or after the cutoff', () => {
    expect(decidePhotoAction({ ...request, bucketUploadedAt: CUTOFF })).toBe('skip');
  });

  test('keeps a bucket photo when no cutoff is given', () => {
    expect(decidePhotoAction({ ...request, bucketCutoff: null })).toBe('skip');
  });

  test('keeps a bucket photo whose upload date is unknown', () => {
    expect(decidePhotoAction({ ...request, bucketUploadedAt: null })).toBe('skip');
  });

  test('keeps a replacement that was already applied', () => {
    expect(decidePhotoAction({ ...request, existingUrl: `${BUCKET}/abc-clay.jpg` })).toBe('skip');
  });

  test('replaces a stock photo only with the stock flag', () => {
    expect(decidePhotoAction({ ...request, existingUrl: STOCK_URL, bucketUploadedAt: null })).toBe('skip');
    expect(decidePhotoAction({ ...request, existingUrl: STOCK_URL, replaceStock: true, bucketUploadedAt: null })).toBe('replace-stock');
  });
});

describe('objectNameFor', () => {
  test('gives a bucket replacement a new name, so the original stays and the URL changes', () => {
    expect(objectNameFor('abc', 'jpg', 'replace-bucket')).toBe('abc-clay.jpg');
  });

  test('keeps the recipe id as the name otherwise', () => {
    expect(objectNameFor('abc', 'jpg', 'fill')).toBe('abc.jpg');
    expect(objectNameFor('abc', 'jpg', 'replace-stock')).toBe('abc.jpg');
  });
});

describe('bucketObjectName', () => {
  test('reads the object name of a bucket URL, without its query', () => {
    expect(bucketObjectName(`${BUCKET}/abc.png?v=2`)).toBe('abc.png');
  });

  test('is null for a photo outside the bucket', () => {
    expect(bucketObjectName(STOCK_URL)).toBeNull();
  });
});

describe('parseBucketCutoff', () => {
  test('is null without the flag', () => {
    expect(parseBucketCutoff(['--apply'])).toBeNull();
  });

  test('reads the date as midnight UTC', () => {
    expect(parseBucketCutoff(['--replace-bucket-before=2026-11-06'])).toEqual(CUTOFF);
  });

  test.each(['--replace-bucket-before', '--replace-bucket-before=', '--replace-bucket-before=06/11/2026', '--replace-bucket-before=2026-13-40'])('rejects %s', (flag) => {
    expect(() => parseBucketCutoff([flag])).toThrow('YYYY-MM-DD');
  });
});
