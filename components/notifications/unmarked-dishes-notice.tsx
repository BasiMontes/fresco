'use client';

import { ClipboardCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dismissUnmarkedDishesNotice } from '@/lib/client-api/user-profile';
import { cn } from '@/lib/utils';

/**
 * Centro de Avisos "Platos sin marcar" notice (FRESCO-1398). While last week still has dishes nobody marked as
 * cooked or discarded, it says how many and links to that week of the calendar, where each one is marked. It goes
 * away by itself when none is left or when the next week replaces it (the database stops returning it), and the
 * person can close it: remembered by week.
 *
 * Hidden locally as soon as the close click fires (optimistic), like `ShoppingNotice`: a failed write just means
 * it may show once more on a later visit.
 */
export function UnmarkedDishesNotice({ semanaIso, platosSinMarcar }: { semanaIso: string, platosSinMarcar: number }) {
  const [visible, setVisible] = useState(true);

  if (!visible) { return null; }

  return (
    <Card className="mt-6" data-testid="notifications_unmarked_dishes_notice">
      <CardHeader className="mb-0 flex-row items-start justify-between">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="size-5 text-primary" aria-hidden="true" />
          <CardTitle as="h2">Platos sin marcar</CardTitle>
        </div>
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            dismissUnmarkedDishesNotice({ semanaIso }).catch((error) => {
              console.error('[UnmarkedDishesNotice] dismissUnmarkedDishesNotice failed', error);
            });
          }}
          className="-m-2 p-2 text-tertiary hover:text-text"
          aria-label="Descartar aviso"
          data-testid="notifications_unmarked_dishes_notice_dismiss"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-body-sm text-tertiary" data-testid="notifications_unmarked_dishes_notice_text">
          {platosSinMarcar === 1
            ? 'Tienes 1 plato de la semana pasada sin marcar.'
            : `Tienes ${platosSinMarcar} platos de la semana pasada sin marcar.`}
        </p>
        <Link
          href={`/calendar?semana=${semanaIso}`}
          className={cn(buttonVariants({ size: 'sm' }))}
          data-testid="notifications_unmarked_dishes_notice_link"
        >
          Ver la semana pasada
        </Link>
      </CardContent>
    </Card>
  );
}
