import type * as React from 'react';
import { mock } from 'bun:test';

/**
 * FRESCO-1366 — shared `next/image` stub for component tests. The real component reads `window.location`
 * and boots the Next image loader, which no component test needs. `bun test` runs every file in one process
 * and `mock.module` is process-global, so a stub registered by one file is what the next file gets too.
 * Two files used to register their own: one kept `className`, the other dropped it, and
 * `components/landing/sections.test.tsx` failed in CI whenever the one that dropped it ran first
 * (`expect(img.className).toContain('rounded-sm')`, received `""`).
 *
 * Import it for the side effect in any test that renders a component with `next/image`, and never call
 * `mock.module('next/image', ...)` in a test file (`next-image.test.tsx` fails if one does). The stub
 * passes through every prop that changes what an `<img>` looks like or is announced as.
 */
export function NextImageStub({ src, alt, className, width, height, sizes, onError }: { src: string, alt: string, className?: string, width?: number, height?: number, sizes?: string, onError?: React.ReactEventHandler<HTMLImageElement> }) {
  // FRESCO-1419: `onError` passes through because a card falls back to its placeholder when the photo fails to load.
  return <img src={src} alt={alt} className={className} width={width} height={height} sizes={sizes} onError={onError} />;
}

void mock.module('next/image', () => ({ default: NextImageStub }));
