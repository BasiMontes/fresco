import { mock } from 'bun:test';

/**
 * FRESCO-409 — shared `next/navigation` stub for component tests. `bun test`
 * runs every file in one process and `mock.module` is process-global, so
 * importing this once mocks `useRouter` etc. for the whole run; no `lib/`
 * logic test imports `next/navigation`, so nothing else is affected.
 *
 * Import for the side effect, then read `routerMock` to assert navigations
 * (call `.mockClear()` in a `beforeEach`). Never call `mock.module('next/navigation', ...)` in a test file
 * (FRESCO-1433, `next-navigation.test.ts` fails if one does): set what `notFound` or `redirect` does with
 * `mockImplementation` and put it back.
 */
export const routerMock = {
  push: mock(() => {}),
  replace: mock(() => {}),
  refresh: mock(() => {}),
  back: mock(() => {}),
  forward: mock(() => {}),
  prefetch: mock(() => {}),
};

export const redirectMock = mock(() => {});

/** Mutable — set `navState.pathname` in a test before rendering a component that reads `usePathname()`. */
export const navState = { pathname: '/', searchParams: new URLSearchParams() };

void mock.module('next/navigation', () => ({
  useRouter: () => routerMock,
  usePathname: () => navState.pathname,
  useSearchParams: () => navState.searchParams,
  useParams: () => ({}),
  redirect: redirectMock,
  notFound: mock(() => {}),
}));
