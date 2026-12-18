import Image from 'next/image';

import { Card } from '@/components/ui/card';
import { Reveal } from '@/components/ui/reveal';
import { staggerItem } from '@/components/ui/stagger-item';

// FRESCO-1134: the walkthrough is a vertical list of steps beside one catalogue photo instead of a
// grid of four equal cards (Anti Web Slop counts equal-card grids and numbered step circles). The
// copy is the ratified copy, except step 2, which absorbs the one claim of the removed `ImpactStats`
// section that no other section repeated: no repeated lunches or dinners within the same week.
// `landing-claims.test.ts` maps both claims below to the code that backs them.
export const STEPS = [
  {
    title: 'Cuéntanos cómo coméis',
    description: 'Alergias, lo que no os gusta, cuántos sois, cuánto tiempo tenéis. Una sola vez.',
  },
  {
    title: 'Tu menú listo en 30 segundos',
    description: '21 platos de lunes a domingo, ajustados a vosotros y sin comidas ni cenas repetidas en la misma semana. Cambia lo que no te convenza con un toque.',
  },
  {
    title: 'Lista de la compra ya hecha',
    description: 'Ingredientes agrupados por pasillos. Marca lo que ya tienes. Ve al súper con la cabeza despejada.',
  },
] as const;

// FRESCO-934: the learning loop reads the dishes the person marks as cooked or discarded (ADR-0006)
// and only applies in Pro, so it does not learn "on its own".
// FRESCO-1135: the title says what the engine does, not how much better it gets. No data shows that
// learning from marks improves menus yet (`.context/reports/2026-11-06-learning-vs-discards-sample.md`).
const LEARNS = {
  title: 'Cada semana usa lo que marcas',
  description: 'Marca lo que cocinas y lo que descartas, con un toque. En Pro, Fresco lo usa para afinar tus menús cada semana.',
} as const;

// FRESCO-1140: a real capture of `/menu` (a throwaway test account with a seeded week, no personal
// data: only the lunch and dinner cards, cropped before the sidebar, the email and the spend figure).
// It goes stale when the menu cards or the catalogue pictures change; retake it then, under a new file name so no
// cache serves the old one (FRESCO-1322 retook it with the clay illustrations, from a local stack; FRESCO-1452 regenerated it with 20 px of margin on every side).
// FRESCO-1145: `sizes` states the real rendered width so the browser does not ask for a larger candidate
// than it needs. `40vw` overstated it on wide screens. The spacing scale is x1.1 (`app/globals.css`:
// `--spacing-4` is 17.6px, `--spacing-8` is 35.2px, `--spacing-16` is 70.4px), so the section padding is
// 35.2px in total, then 70.4px from `md`; the column is 5/12 of the 953.6px content box (64rem minus that
// padding) minus the 70.4px gap, so at most 368px. This states the layout accurately; it was not measured
// to save bytes (`next/image` never upscales and the capture is 1058px wide).
const MENU_CAPTURE = {
  src: '/brand/menu-example-clay.webp',
  width: 1058,
  height: 704,
  alt: 'Captura de la pantalla de menú de Fresco con una comida y una cena: merluza al horno con patatas y ensalada César con pollo, cada una con su tiempo y etiqueta',
} as const;

export function HowItWorks() {
  return (
    // FRESCO-1452: a soft `accent-100` band between the dark video and the dark pain section (mockup `landing-depth`).
    <section id="como-funciona" className="border-y border-border bg-accent-100">
      <div className="mx-auto max-w-5xl px-4 py-16 md:px-8 md:py-24">
        {/* FRESCO-1452: the title and its lead enter together, before the steps. */}
        <Reveal>
          <h2 className="mb-2 text-h2 text-text">Un domingo sin agobios.</h2>
          <p className="max-w-lg text-body-md text-tertiary">
            Menos de 2 minutos la primera vez. 30 segundos cada semana siguiente.
          </p>
        </Reveal>
        <div className="mt-12 grid gap-12 min-[900px]:grid-cols-[7fr_5fr] min-[900px]:items-start min-[900px]:gap-16">
          <div>
            {/* FRESCO-1450: the three steps arrive in order; the learning card is a fourth beat, after them. */}
            <Reveal stagger>
              <ol className="border-b border-border">
                {STEPS.map((step, index) => (
                  <li key={step.title} {...staggerItem(index)} className="border-t border-border py-6">
                    <h3 className="text-h3 text-text">{step.title}</h3>
                    <p className="mt-2 max-w-md text-body-md text-tertiary">{step.description}</p>
                  </li>
                ))}
              </ol>
              {/* FRESCO-1452: on the `accent-100` band the `insight` fill would disappear, so the learning card is a
                raised card with a hairline (spec 4.1 "Depth"). */}
              <Card {...staggerItem(STEPS.length)} className="mt-6 rounded-md p-6">
                <h3 className="text-h3">{LEARNS.title}</h3>
                <p className="mt-2 max-w-md text-body-md">{LEARNS.description}</p>
              </Card>
            </Reveal>
          </div>
          <figure className="min-[900px]:sticky min-[900px]:top-24">
            {/* FRESCO-1450: `Reveal` sits inside the figure so the sticky element itself is not wrapped. */}
            <Reveal>
              <Image
                src={MENU_CAPTURE.src}
                alt={MENU_CAPTURE.alt}
                width={MENU_CAPTURE.width}
                height={MENU_CAPTURE.height}
                sizes="(max-width: 767px) calc(100vw - 35.2px), (max-width: 899px) calc(100vw - 70.4px), 368px"
                className="h-auto w-full rounded-sm border border-border"
              />
              <figcaption className="mt-2 text-body-sm text-tertiary">
                Menú de ejemplo, tal como lo ves en Fresco.
              </figcaption>
            </Reveal>
          </figure>
        </div>
      </div>
    </section>
  );
}
