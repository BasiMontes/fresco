'use client';

import { ShoppingCart, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dismissShoppingNotice } from '@/lib/client-api/user-profile';
import { cn } from '@/lib/utils';

/**
 * Centro de Avisos "Hacer la compra" notice (FRESCO-1397). The day after a menu is created, while nothing on its
 * list is ticked, it links to that week's shopping list. It goes away by itself when an item is ticked or the week
 * ends (the database stops returning it), and the person can close it: remembered by week, so making that week's
 * menu again does not bring it back.
 *
 * Hidden locally as soon as the close click fires (optimistic), like `RoutesNotice`: a failed write just means it
 * may show once more on a later visit.
 */
export function ShoppingNotice({ semanaIso }: { semanaIso: string }) {
  const [visible, setVisible] = useState(true);

  if (!visible) { return null; }

  return (
    <Card className="mt-6" data-testid="notifications_shopping_notice">
      <CardHeader className="mb-0 flex-row items-start justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="size-5 text-primary" aria-hidden="true" />
          <CardTitle as="h2">Hacer la compra</CardTitle>
        </div>
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            dismissShoppingNotice({ semanaIso }).catch((error) => {
              console.error('[ShoppingNotice] dismissShoppingNotice failed', error);
            });
          }}
          className="-m-2 p-2 text-tertiary hover:text-text"
          aria-label="Descartar aviso"
          data-testid="notifications_shopping_notice_dismiss"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-body-sm text-tertiary">Tu menú de la semana ya está. Tacha en la lista lo que vayas comprando.</p>
        <Link
          href={`/shopping-list?semana=${semanaIso}`}
          className={cn(buttonVariants({ size: 'sm' }))}
          data-testid="notifications_shopping_notice_link"
        >
          Ver mi lista
        </Link>
      </CardContent>
    </Card>
  );
}
