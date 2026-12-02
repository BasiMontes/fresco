import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';

/**
 * FRESCO-1345: the loading skeleton of `/menu` (`bones/menu-page.bones.json`) is captured from
 * `MenuPageFixture`, and nothing tied that fixture to the page. #1145 took a card out of the page and
 * #1148 changed its spacing, and the skeleton kept showing the old layout.
 *
 * The page has conditional blocks the skeleton leaves out (the push prompt, the notices), so this compares
 * the blocks that are always there: the same ones, in the same order, inside the same wrapper and grid.
 * It reads the source on purpose, because rendering the real page needs a session and a database.
 *
 * When this fails after a change to `app/(app)/menu/page.tsx`, update `MenuPageFixture` and capture the
 * skeleton again (`app/dev/skeleton-capture/page.tsx` says how); the bones file is generated and is not
 * edited by hand.
 */

const PAGE = readFileSync(new URL('../../app/(app)/menu/page.tsx', import.meta.url), 'utf8');
const SHELLS = readFileSync(new URL('./page-shells.tsx', import.meta.url), 'utf8');

/** The blocks of the page that are present for every signed-in user with a menu. */
const ALWAYS_THERE = ['MenuHeader', 'AvailableRecipesCard', 'SavingsEstimateCards', 'AllergenReminder', 'MenuTodaysMeals', 'LatestRecipesSection'];

/** The source of one exported function, from its signature to the next export (or the end of the file). */
function functionSource(source: string, name: string): string {
  const start = source.indexOf(`export function ${name}`);
  expect(start, `${name} is exported`).toBeGreaterThanOrEqual(0);
  const next = source.indexOf('\nexport function', start + 1);
  return source.slice(start, next === -1 ? undefined : next);
}

/** The always-there blocks in the order their tags appear in a piece of JSX. */
function blocksIn(jsx: string): string[] {
  return [...jsx.matchAll(/<([A-Z][A-Za-z]+)[\s/>]/g)].map(match => match[1]).filter(name => ALWAYS_THERE.includes(name));
}

const FIXTURE = functionSource(SHELLS, 'MenuPageFixture');

describe('the skeleton fixture of /menu follows the page', () => {
  test('shows the same blocks in the same order', () => {
    expect(blocksIn(FIXTURE)).toEqual(blocksIn(PAGE));
  });

  test('uses the same wrapper rhythm and the same grid for the two top cards', () => {
    for (const classes of ['mx-auto max-w-3xl space-y-4', 'grid grid-cols-2 gap-4']) {
      expect(PAGE, `the page has ${classes}`).toContain(classes);
      expect(FIXTURE, `the fixture has ${classes}`).toContain(classes);
    }
  });

  test('has no calendar suggestion card, which #1145 removed from the page', () => {
    for (const source of [PAGE, FIXTURE]) {
      expect(source).not.toContain('CalendarSuggestionBanner');
      expect(source).not.toContain('Ver mi plan semanal');
    }
  });

  test('the list of blocks is the one the page renders, so it cannot go stale unseen', () => {
    // A block the page gains and this list does not know would be in neither order and the comparison
    // above would still pass: the page must show every block of the list, once.
    expect(blocksIn(PAGE)).toEqual(ALWAYS_THERE);
  });
});
