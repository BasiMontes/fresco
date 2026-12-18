import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';

/**
 * FRESCO-1452 — every piece of motion the landing-depth work adds (hero seal, parallax, plate tilt, the drawn
 * timeline line) sits inside `@media (prefers-reduced-motion: no-preference)`, so a person who asked for less
 * motion gets the static page and nothing is hidden waiting for an animation that will not run.
 */
const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');

/** [start, end) of every `@media` block whose query asks for no-preference motion, found by brace matching. */
function noPreferenceRanges(source: string): [number, number][] {
  const ranges: [number, number][] = [];
  const header = /@media[^{]*prefers-reduced-motion:\s*no-preference[^{]*\{/g;
  for (let match = header.exec(source); match; match = header.exec(source)) {
    let depth = 1;
    let index = match.index + match[0].length;
    while (depth > 0 && index < source.length) {
      depth += source[index] === '{' ? 1 : source[index] === '}' ? -1 : 0;
      index += 1;
    }
    ranges.push([match.index, index]);
  }
  return ranges;
}

const ranges = noPreferenceRanges(css);

function isGated(needle: string): boolean {
  const at = css.indexOf(needle);
  expect(at).toBeGreaterThan(-1);
  return ranges.some(([start, end]) => at > start && at < end);
}

describe('landing depth motion', () => {
  test.each([
    'animation: fresco-hero-seal-in',
    'animation: fresco-hero-rise',
    'animation: fresco-hero-lag',
    '.hero-plate:hover .hero-plate-img',
    'transform: scaleY(0)',
    'transform: scaleX(0)',
  ])('%s only applies when motion is allowed', (needle) => {
    expect(isGated(needle)).toBe(true);
  });

  test('the timeline line is fully drawn without motion, and in print', () => {
    expect(css).toContain('.timeline-line::before');
    // the hidden state needs [data-reveal], which exists only after mount, so server HTML shows the whole line
    expect(css).toContain('[data-reveal]:not([data-revealed]) .timeline-line::before');
    // print: the rule that resets it carries the same selector as the hidden state, so it wins the cascade
    const print = css.slice(css.lastIndexOf('@media print', css.indexOf('Hero photo marquee')));
    expect(print).toContain('[data-reveal]:not([data-revealed]) .timeline-line::before');
    expect(print).toContain('transform: none');
  });
});
