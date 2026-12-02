import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';

/**
 * FRESCO-1362 extends this to the other four skeletons (`/recipes`, `/recipes/[id]`, `/calendar`, `/shopping-list`):
 * before it, only `/menu` was tied to its fixture and the other four were never compared with their pages.
 *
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

/** The named blocks in the order their tags appear in a piece of JSX. */
function blocksIn(jsx: string, names: string[] = ALWAYS_THERE): string[] {
  return [...jsx.matchAll(/<([A-Z][A-Za-z]+)[\s/>]/g)].map(match => match[1]).filter(name => names.includes(name));
}

/** The page's own source, read on purpose: rendering the real page needs a session and a database. */
function readPage(path: string): string {
  return readFileSync(new URL(`../../app/(app)/${path}`, import.meta.url), 'utf8');
}

/** The JSX of the last `return (` of a page, which is its happy path (the earlier ones are the empty and error states). */
function happyPathOf(source: string): string {
  return source.slice(source.lastIndexOf('return ('));
}

/** What the page and its fixture must both carry: each string appears in the page source and in the fixture source. */
function expectBothContain(page: string, fixture: string, strings: string[]): void {
  for (const text of strings) {
    expect(page, `the page has ${text}`).toContain(text);
    expect(fixture, `the fixture has ${text}`).toContain(text);
  }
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

describe('the skeleton fixture of /recipes follows the page', () => {
  const page = readPage('recipes/page.tsx');
  const fixture = functionSource(SHELLS, 'RecipesPageFixture');

  test('has the same wrapper and heading, and renders the library the page renders', () => {
    expectBothContain(page, fixture, ['mx-auto max-w-5xl', '<h1 className="text-h2">Biblioteca</h1>', '<h2 className="sr-only">Recetas del catálogo</h2>']);
    expect(blocksIn(fixture, ['RecipeLibrary'])).toEqual(blocksIn(page, ['RecipeLibrary']));
  });

  test('does not copy the library markup by hand, which is how it drifted', () => {
    expect(fixture).not.toContain('SegmentedControl');
    expect(fixture).not.toContain('<Input');
  });
});

describe('the skeleton fixture of /recipes/[id] follows the page', () => {
  const page = readPage('recipes/[id]/page.tsx');
  const fixture = functionSource(SHELLS, 'RecipeDetailPageFixture');

  test('has the same wrapper and renders the detail view the page renders', () => {
    expectBothContain(page, fixture, ['mx-auto max-w-2xl']);
    expect(blocksIn(fixture, ['RecipeDetailView'])).toEqual(blocksIn(happyPathOf(page), ['RecipeDetailView']));
  });
});

describe('the skeleton fixture of /calendar follows the page', () => {
  const page = happyPathOf(readPage('calendar/page.tsx'));
  const fixture = functionSource(SHELLS, 'CalendarPageFixture');
  const BLOCKS = ['WeekNavigation', 'DeleteWeekButton', 'CalendarGrid'];

  test('has the same wrapper, header layout and heading', () => {
    expectBothContain(page, fixture, [
      'mx-auto max-w-7xl space-y-12',
      'flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between',
      '<h1 className="text-h2">Calendario semanal</h1>',
      'Arrastra cualquier plato para reorganizar tu semana.',
    ]);
  });

  test('shows the same blocks in the same order, and the link to past weeks', () => {
    expect(blocksIn(fixture, BLOCKS)).toEqual(blocksIn(page, BLOCKS));
    expectBothContain(page, fixture, ['href="/historial"', 'Ver semanas anteriores']);
  });
});

describe('the skeleton fixture of /shopping-list follows the page', () => {
  // The page returns the view with no parentheses, and its last `return (` is the generator fallback, so read the whole page.
  const page = readPage('shopping-list/page.tsx');
  const fixture = functionSource(SHELLS, 'ShoppingListPageFixture');

  test('renders the list view with the purchase data of its rows, as the page does', () => {
    expect(blocksIn(fixture, ['ShoppingListView'])).toEqual(blocksIn(page, ['ShoppingListView']));
    expectBothContain(page, fixture, [' compra={']);
  });
});
