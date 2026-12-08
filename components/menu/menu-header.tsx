import { Bell, Heart } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface MenuHeaderProps {
  nombre: string | null
  hasUnseenNotifications: boolean
}

/**
 * The favorites and notifications icons of `/menu`. Shared with the view of a week that has no menu yet
 * (FRESCO-1398), which has no greeting but still needs the bell: the notice of last week's unmarked dishes
 * usually falls on the Monday she has not made this week's menu.
 */
export function MenuHeaderActions({ hasUnseenNotifications }: { hasUnseenNotifications: boolean }) {
  return (
    <div className="flex gap-2">
      <Link href="/favorites" className={cn(buttonVariants({ variant: 'icon', size: 'sm' }))} aria-label="Favoritos" data-testid="favoritos_button">
        <Heart className="size-6" />
      </Link>
      <Link href="/notifications" className={cn(buttonVariants({ variant: 'icon', size: 'sm' }), 'relative')} aria-label="Notificaciones" data-testid="notificaciones_button">
        <Bell className="size-6" />
        {hasUnseenNotifications && (
          <span
            aria-hidden="true"
            data-testid="notificaciones_badge"
            className="absolute right-1.5 top-1.5 size-2 rounded-full bg-error"
          />
        )}
      </Link>
    </div>
  );
}

export function MenuHeader({ nombre, hasUnseenNotifications }: MenuHeaderProps) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-h2">{nombre ? `¡Hola, ${nombre}!` : '¡Hola!'}</h1>
        <p className="mt-1 text-body-md text-tertiary">
          Tu menú de hoy, listo.
          {/* FRESCO-972 (UX-26): without a name the greeting is a bare "¡Hola!", so invite her to set it. */}
          {!nombre && (
            <>
              {' '}
              <Link href="/profile#nombre" data-testid="menu_add_name_link" className="text-primary underline underline-offset-2">
                Dinos cómo te llamas
              </Link>
            </>
          )}
        </p>
      </div>
      <MenuHeaderActions hasUnseenNotifications={hasUnseenNotifications} />
    </div>
  );
}
