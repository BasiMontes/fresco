'use client';

import { useState } from 'react';

import { FAQS } from '@/components/landing/faq-data';
import { PlusMark } from '@/components/ui/css-glyphs';
import { Reveal } from '@/components/ui/reveal';
import { staggerItem } from '@/components/ui/stagger-item';
import { cn } from '@/lib/utils';

// FRESCO-1452: two independent columns, split in reading order (the first half on the left, the rest on the right).
// One grid row used to give both cells the same height, so opening an answer left a hole under its neighbour. With
// separate columns each one grows on its own, and below `md` they stack into the original order 1..N, so the DOM order
// is also the focus order.
const FIRST_COLUMN_SIZE = Math.ceil(FAQS.length / 2);
const COLUMNS = [
  { start: 0, items: FAQS.slice(0, FIRST_COLUMN_SIZE) },
  { start: FIRST_COLUMN_SIZE, items: FAQS.slice(FIRST_COLUMN_SIZE) },
];

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section id="faq" className="mx-auto max-w-5xl px-4 py-16 md:px-8">
      <Reveal>
        <h2 className="mb-6 text-h2 text-text">Preguntas frecuentes</h2>
      </Reveal>
      <div className="grid gap-x-12 md:grid-cols-2 md:items-start">
        {COLUMNS.map(column => (
          // FRESCO-1452: each column settles in order, its questions one after another.
          <Reveal key={column.start} stagger>
            {column.items.map((faq, offset) => {
              const index = column.start + offset;
              const isOpen = openIndex === index;
              return (
                <div key={faq.question} {...staggerItem(offset)} className="border-b border-border py-4">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${index}`}
                    // FRESCO-315: 44px comfortable tap target (was ~38px) — text/icon unchanged.
                    className="flex min-h-[44px] w-full items-start justify-between gap-4 py-2 text-left text-label text-text"
                  >
                    {faq.question}
                    <PlusMark className={cn('transition-transform', isOpen && 'rotate-45 text-primary')} />
                  </button>
                  {isOpen && (
                    // FRESCO-1450: the answer rises in when its question opens (`[data-answer-enter]`, quick end of the scale).
                    <p id={`faq-answer-${index}`} data-answer-enter className="mt-2 text-body-sm text-tertiary">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </Reveal>
        ))}
      </div>
    </section>
  );
}
