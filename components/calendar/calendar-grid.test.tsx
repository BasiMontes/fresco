import type { MenuGrid } from '@/lib/calendar/apply-slot-swap';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, jest, mock, test } from 'bun:test';
import { makeFixtureRecipe } from '@/lib/fixtures/recipe';
import { act, renderWithProviders, screen, setupUser, waitFor, within } from '@/tests/component-render';
import '@/tests/mocks/next-navigation';

/**
 * FRESCO-1014 (A7-UI-12, A7-UI-13) — the calendar marks "hoy" only when today falls inside the viewed week,
 * opens on today on a phone, and its day arrows are 44 px.
 */

void mock.module('@/lib/supabase/client', () => ({ createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 't' } } }) } }) }));

const { CalendarGrid } = await import('./calendar-grid');

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'] as const;
const TIPOS = ['desayuno', 'comida', 'cena'] as const;

const menu = Object.fromEntries(DIAS.map(dia => [dia, Object.fromEntries(TIPOS.map(tipo => [tipo, null]))])) as MenuGrid;
const slotIds = Object.fromEntries(DIAS.map(dia => [dia, Object.fromEntries(TIPOS.map(tipo => [tipo, `${dia}-${tipo}`]))])) as Record<(typeof DIAS)[number], Record<(typeof TIPOS)[number], string>>;
const estados = Object.fromEntries(DIAS.map(dia => [dia, Object.fromEntries(TIPOS.map(tipo => [tipo, 'pendiente']))])) as never;

const realObserver = globalThis.ResizeObserver;
afterEach(() => {
  globalThis.ResizeObserver = realObserver;
  // `bun test` shares one process and one happy-dom: drop the width override so no other file sees it.
  Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
});

/** Gives the grid a container of `width` px: the hook measures it with a ResizeObserver. */
function containerOf(width: number) {
  globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => width });
}

function renderGrid(props: { mondayIso?: string, hoyIso?: string }) {
  return renderWithProviders(<CalendarGrid initialMenu={menu} slotIds={slotIds} initialEstados={estados} {...props} />);
}

describe('CalendarGrid — "hoy" (A7-UI-12)', () => {
  test('marks today in the current week, in the day it really is', () => {
    containerOf(3000);
    // Monday 2026-10-12 .. Sunday 2026-10-18; today Friday the 16th.
    renderGrid({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    const marked = screen.getAllByText(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo)$/).filter(node => node.className.includes('bg-secondary'));
    expect(marked.map(node => node.textContent)).toEqual(['Viernes']);
  });

  test('marks nothing in a past or future week, whatever the weekday of today is', () => {
    containerOf(3000);
    renderGrid({ mondayIso: '2026-10-05', hoyIso: '2026-10-16' });

    const marked = screen.getAllByText(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo)$/).filter(node => node.className.includes('bg-secondary'));
    expect(marked).toEqual([]);
  });

  test('marks nothing when the page gives no dates', () => {
    containerOf(3000);
    renderGrid({});

    expect(screen.getAllByText(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo)$/).filter(node => node.className.includes('bg-secondary'))).toEqual([]);
  });

  test('Madrid frame: the server resolves the date, so 23:30 UTC on a Sunday is already Monday', () => {
    containerOf(3000);
    // The page passes hoyEnMadrid(); here we pass what it would return at 2026-10-18T23:30Z (Madrid: Monday 19th, next week).
    renderGrid({ mondayIso: '2026-10-19', hoyIso: '2026-10-19' });

    const marked = screen.getAllByText(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo)$/).filter(node => node.className.includes('bg-secondary'));
    expect(marked.map(node => node.textContent)).toEqual(['Lunes']);
  });
});

describe('CalendarGrid — mobile (A7-UI-13)', () => {
  test('opens on today in the current week', async () => {
    containerOf(360);
    renderGrid({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    expect(await screen.findByText('Viernes')).toBeInTheDocument();
    expect(screen.queryByText('Lunes')).toBeNull();
  });

  test('opens on Monday in any other week', async () => {
    containerOf(360);
    renderGrid({ mondayIso: '2026-10-05', hoyIso: '2026-10-16' });

    expect(await screen.findByText('Lunes')).toBeInTheDocument();
    expect(screen.queryByText('Viernes')).toBeNull();
  });

  test('the day arrows are 44 px', () => {
    containerOf(360);
    renderGrid({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    const nav = screen.getByTestId('calendar_day_nav');
    for (const testid of ['calendar_day_nav_prev', 'calendar_day_nav_next']) {
      expect(within(nav).getByTestId(testid).className).toContain('size-11');
    }
  });

  // FRESCO-1071: the "Días" text made this group ~146 px wide, enough to cover the last visible day's header.
  test('the day arrows carry no text label that could cover a day name', () => {
    containerOf(360);
    renderGrid({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    const nav = screen.getByTestId('calendar_day_nav');

    expect(nav.textContent).toBe('');
    expect(nav).toHaveAttribute('aria-label', 'Navegar por días');
    expect(nav).toHaveAttribute('title', 'Navegar por días');
    expect(within(nav).getAllByRole('button')).toHaveLength(2);
  });
});

/**
 * FRESCO-1429: before the grid is measured (the server render and the first paint) every planned day is in the markup
 * and CSS container queries choose the window, so the first paint is already the final one. Today is a Wednesday
 * here, so the days join the window in this order: Wed, Thu, Fri, Sat, Sun, Tue, Mon.
 */
describe('CalendarGrid — first paint (FRESCO-1429)', () => {
  const wrapperOf = (name: string) => screen.getByText(name).parentElement as HTMLElement;

  function renderBeforeMeasuring() {
    // No ResizeObserver: nothing measures the grid, which is what the server render and the first paint look like.
    globalThis.ResizeObserver = undefined as never;
    renderGrid({ mondayIso: '2026-10-12', hoyIso: '2026-10-14' });
  }

  test('every planned day is in the markup', () => {
    renderBeforeMeasuring();

    for (const name of ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  test('today always shows and each other day is hidden below the width it needs to join the window', () => {
    renderBeforeMeasuring();

    expect(wrapperOf('Miércoles').className).not.toContain('@max-');
    expect(wrapperOf('Jueves').className).toContain('@max-[464px]:hidden');
    expect(wrapperOf('Viernes').className).toContain('@max-[652px]:hidden');
    expect(wrapperOf('Sábado').className).toContain('@max-[840px]:hidden');
    expect(wrapperOf('Domingo').className).toContain('@max-[1028px]:hidden');
    expect(wrapperOf('Martes').className).toContain('@max-[1216px]:hidden');
    expect(wrapperOf('Lunes').className).toContain('@max-[1404px]:hidden');
  });

  test('the wrapper takes no box, so the header and cells stay direct grid items', () => {
    renderBeforeMeasuring();

    expect(wrapperOf('Jueves').className.split(' ')).toContain('contents');
  });

  test('the day arrows and the header height follow the width too, so they are right on the first paint', () => {
    renderBeforeMeasuring();

    expect(screen.getByTestId('calendar_day_nav').className).toContain('@min-[1404px]:hidden');
    expect(screen.getByText('Miércoles').className).toContain('min-h-12');
    expect(screen.getByText('Miércoles').className).toContain('@min-[1404px]:min-h-9');
  });

  test('the size container holds the arrows and the grid, not the whole wrapper (a size container would hold `fixed` notices)', () => {
    renderBeforeMeasuring();

    const container = screen.getByTestId('calendar_day_nav').parentElement as HTMLElement;

    expect(container).toHaveClass('@container');
    expect(container.closest('[data-tour="calendar-grid"]')).not.toBe(container);
  });

  test('once measured the window comes from the measurement and no container-query class is left', () => {
    containerOf(1100);
    renderGrid({ mondayIso: '2026-10-12', hoyIso: '2026-10-14' });

    // 1100 px fits five columns: Wed to Sun.
    expect(screen.queryByText('Lunes')).toBeNull();
    expect(screen.queryByText('Martes')).toBeNull();
    for (const name of ['Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(document.body.innerHTML).not.toContain('@max-[');
    expect(document.body.innerHTML).not.toContain('@min-[');
  });
});

describe('CalendarGrid — changing a mark (FRESCO-1014, A7-UI-15)', () => {
  const recipe = makeFixtureRecipe();
  const markedMenu = { ...menu, viernes: { ...menu.viernes, comida: recipe } } as MenuGrid;
  const markedEstados = { ...(estados as Record<string, Record<string, string>>), viernes: { desayuno: 'pendiente', comida: 'cocinada', cena: 'pendiente' } } as never;

  function renderMarked(props: { mondayIso: string, hoyIso: string }) {
    return renderWithProviders(<CalendarGrid initialMenu={markedMenu} slotIds={slotIds} initialEstados={markedEstados} {...props} />);
  }

  test('inside the current week a marked dish offers "Quitar marca" and the switch to the other mark', () => {
    containerOf(3000);
    renderMarked({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    // FRESCO-1199: the buttons are icons over the photo, so their name is the aria-label (it names the dish too).
    expect(screen.getByTestId('calendar_slot_viernes_comida_unmark').getAttribute('aria-label')).toStartWith('Quitar marca: ');
    expect(screen.getByTestId('calendar_slot_viernes_comida_switch').getAttribute('aria-label')).toStartWith('Cambiar a descartado: ');
  });

  // FRESCO-1199: the controls and the state chip live over the photo; the card body keeps only the recipe.
  test('the mark controls and the chip sit over the photo, never in the body', () => {
    containerOf(3000);
    renderMarked({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    const photo = screen.getByTestId('calendar_slot_viernes_comida_photo');
    const body = screen.getByTestId('calendar_slot_viernes_comida_body');
    for (const id of ['unmark', 'switch', 'estado_badge']) {
      const element = screen.getByTestId(`calendar_slot_viernes_comida_${id}`);
      expect(photo.contains(element), `${id} over the photo`).toBe(true);
      expect(body.contains(element), `${id} not in the body`).toBe(false);
    }
  });

  test('a pending dish has its two mark buttons over the photo and none in the body', () => {
    containerOf(3000);
    const pendingMenu = { ...menu, viernes: { ...menu.viernes, comida: recipe } } as MenuGrid;
    renderWithProviders(<CalendarGrid initialMenu={pendingMenu} slotIds={slotIds} initialEstados={estados} mondayIso="2026-10-12" hoyIso="2026-10-16" />);

    const photo = screen.getByTestId('calendar_slot_viernes_comida_photo');
    const body = screen.getByTestId('calendar_slot_viernes_comida_body');
    for (const id of ['mark_cocinada', 'mark_descartada']) {
      const button = screen.getByTestId(`calendar_slot_viernes_comida_${id}`);
      expect(photo.contains(button), `${id} over the photo`).toBe(true);
      expect(body.contains(button), `${id} not in the body`).toBe(false);
    }
  });

  test('in any other week the mark stays closed: a badge and no controls', () => {
    containerOf(3000);
    renderMarked({ mondayIso: '2026-10-05', hoyIso: '2026-10-16' });

    expect(screen.getByTestId('calendar_slot_viernes_comida_estado_badge')).toBeInTheDocument();
    expect(screen.queryByTestId('calendar_slot_viernes_comida_unmark')).toBeNull();
    expect(screen.queryByTestId('calendar_slot_viernes_comida_switch')).toBeNull();
  });

  test('"Quitar marca" shows the snackbar with "Deshacer" and the slot goes back to open', async () => {
    containerOf(3000);
    const user = setupUser();
    renderMarked({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    await user.click(screen.getByTestId('calendar_slot_viernes_comida_unmark'));

    expect(screen.getByTestId('mark_undo_snackbar')).toHaveTextContent('Marca quitada');
    expect(screen.getByTestId('mark_undo_button')).toBeInTheDocument();
    expect(screen.getByTestId('calendar_slot_viernes_comida_mark_cocinada')).toBeInTheDocument();
  });

  // FRESCO-1424: on a phone the fixed bottom tab bar (z-100, 52 px tall, lifted by the cookie banner
  // inset and the safe area) covered the snackbar, so "Deshacer" could not be pressed. The snackbar
  // now clears the same offsets and only drops to the plain edge gap where the bar is hidden (md+).
  test('the snackbar sits above the bottom tab bar on a phone and at the edge from md', async () => {
    containerOf(3000);
    const user = setupUser();
    renderMarked({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

    await user.click(screen.getByTestId('calendar_slot_viernes_comida_unmark'));

    const className = screen.getByTestId('mark_undo_snackbar').className;
    expect(className).toContain('var(--cookie-banner-inset)');
    expect(className).toContain('env(safe-area-inset-bottom)');
    expect(className).toContain('md:bottom-4');
    expect(className).not.toMatch(/(^|\s)bottom-4(\s|$)/);
  });

  test('the "Deshacer" window lasts at least ten seconds before the change is sent', async () => {
    containerOf(3000);
    const calls: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string) => {
      calls.push(String(url));
      return new Response(JSON.stringify({ ok: true, estado: 'pendiente' }), { status: 200 });
    }) as unknown as typeof fetch;
    jest.useFakeTimers();
    try {
      const user = userEvent.setup({ advanceTimers: ms => jest.advanceTimersByTime(ms) });
      renderMarked({ mondayIso: '2026-10-12', hoyIso: '2026-10-16' });

      await user.click(screen.getByTestId('calendar_slot_viernes_comida_unmark'));
      act(() => { jest.advanceTimersByTime(9_900); });
      expect(calls.filter(url => url.includes('update-recipe-status'))).toHaveLength(0);
      expect(screen.getByTestId('mark_undo_snackbar')).toBeInTheDocument();

      act(() => { jest.advanceTimersByTime(200); });
      await waitFor(() => expect(calls.filter(url => url.includes('update-recipe-status'))).toHaveLength(1));
    }
    finally {
      jest.useRealTimers();
      globalThis.fetch = original;
    }
  });
});
