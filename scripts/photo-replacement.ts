// FRESCO-1325 — decides what `apply-photo-generations.ts` may do with one recipe. Pure, so the rules that protect
// existing photos are tested without Storage or the database.

const BUCKET_SEGMENT = '/recipe-photos/';
const CUTOFF_FLAG = '--replace-bucket-before';
// A bucket replacement is uploaded under this suffix: the original object stays and the URL changes.
const REPLACEMENT_SUFFIX = '-clay';

export type PhotoAction = 'fill' | 'replace-stock' | 'replace-bucket' | 'skip';

export interface PhotoRequest {
  existingUrl: string | null
  /** `--replace-realistic`: a stock photo (outside our bucket) may be replaced. */
  replaceStock: boolean
  /** `--replace-bucket-before`: bucket photos uploaded before this instant may be replaced. */
  bucketCutoff: Date | null
  bucketUploadedAt: Date | null
}

export function bucketObjectName(url: string): string | null {
  const at = url.indexOf(BUCKET_SEGMENT);
  if (at === -1) { return null; }
  return url.slice(at + BUCKET_SEGMENT.length).split('?')[0] || null;
}

export function decidePhotoAction({ existingUrl, replaceStock, bucketCutoff, bucketUploadedAt }: PhotoRequest): PhotoAction {
  if (!existingUrl) { return 'fill'; }
  const objectName = bucketObjectName(existingUrl);
  if (objectName === null) { return replaceStock ? 'replace-stock' : 'skip'; }
  if (objectName.replace(/\.[^.]+$/, '').endsWith(REPLACEMENT_SUFFIX)) { return 'skip'; }
  if (!bucketCutoff || !bucketUploadedAt) { return 'skip'; }
  return bucketUploadedAt < bucketCutoff ? 'replace-bucket' : 'skip';
}

export function objectNameFor(id: string, extension: string, action: PhotoAction): string {
  return `${id}${action === 'replace-bucket' ? REPLACEMENT_SUFFIX : ''}.${extension}`;
}

export function parseBucketCutoff(argv: string[]): Date | null {
  const flag = argv.find(arg => arg.startsWith(CUTOFF_FLAG));
  if (flag === undefined) { return null; }
  const day = flag.slice(CUTOFF_FLAG.length + 1);
  const date = new Date(`${day}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(date.getTime())) {
    throw new Error(`${CUTOFF_FLAG} needs a date: ${CUTOFF_FLAG}=YYYY-MM-DD`);
  }
  return date;
}
