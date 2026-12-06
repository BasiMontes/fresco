'use client';

import type { UserProfile } from '@schemas';
import { ChevronsUpDown, CircleHelp, LogOut, Settings, Sparkles, User as UserIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { GuestLogoutDialog } from '@/components/layout/guest-logout-dialog';
import { ProCheckoutSummary } from '@/components/profile/pro-checkout-summary';
import { useProCheckout } from '@/components/profile/use-pro-checkout';
import { Popover } from '@/components/ui/popover';
import { signOut } from '@/lib/client-api/auth';
import { PLAN_LABELS } from '@/lib/plan-labels';
import { useAccountModalStore } from '@/lib/store/account-modal-store';
import { useOnboardingStore } from '@/lib/store/onboarding-store';
import { cn } from '@/lib/utils';

/**
 * FRESCO-510 — public-facing app version, deliberately NOT read from
 * `package.json`. The internal semver (`0.1.0`) doesn't match this
 * marketing-facing string, and coupling them would surprise whoever bumps
 * the package version expecting it to stay internal.
 */
const APP_VERSION_LABEL = 'FRESCO APP V1.0';

/**
 * FRESCO-1339 — one row shape for every entry of the account menu, so icons and
 * labels share a left edge and a height. Kept as plain strings, not `cn()`,
 * which drops `text-label` next to a text colour.
 */
const MENU_ROW = 'flex min-h-[44px] w-full items-center gap-3 rounded-card px-3 py-2 text-left text-label transition-colors hover:bg-neutral-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary';
const MENU_ICON = 'size-4 shrink-0';

/**
 * Shared shape for the signed-in user's account info (FRESCO-82), threaded
 * through `layout → AppShell → Sidebar → SidebarAccount`. Defined here and
 * re-exported so the 3 consumers don't each redeclare the same object type.
 */
export interface AccountUser {
  /** Display name from `user_profiles.nombre` — `null` when not set yet. */
  nombre: string | null
  /** The signed-in user's email, from `auth.getUser()`. */
  email: string
  /** The signed-in user's subscription tier (FRESCO-84), from `getUserPlan()`. */
  plan: UserProfile['plan']
  /** Whether this is a guest session (`user.is_anonymous`), from `auth.getUser()`. */
  isAnonymous: boolean
}

interface IdentityLinesProps {
  nombre: string | null
  email: string
  plan: UserProfile['plan']
  /** On the green sidebar (`trigger`) the text is light; on the popover panel it is dark. */
  tone: 'trigger' | 'panel'
  /** Test ids differ per surface so each line stays addressable. */
  testIds?: { name?: string, email?: string, plan?: string }
}

/**
 * FRESCO-849 — the three identity lines (name, email, plan), shared by the
 * pill trigger and the popover header. The email line is dropped when there
 * is none (a guest session has no email).
 */
// Static class strings on purpose, NOT `cn()`: tailwind-merge does not know the
// project's custom font sizes (`text-label`, `text-caption`), reads them as a
// text colour and drops them when a real colour follows, so every line fell
// back to the 16px default (FRESCO-849 review).
const IDENTITY_CLASSES = {
  trigger: {
    name: 'truncate text-label text-background',
    // /85 on purpose: 11px text needs 4.5:1 (WCAG AA). Measured on the pill, hover
    // included, /70 gave 4.32 (light) and 4.05 (dark); /85 gives 4.93 and 4.95.
    email: 'mt-0.5 truncate text-caption text-background/85',
    plan: 'mt-0.5 truncate text-caption',
  },
  panel: {
    name: 'truncate text-label text-text',
    email: 'mt-0.5 truncate text-caption text-tertiary',
    plan: 'mt-0.5 truncate text-caption text-tertiary',
  },
} as const;

function IdentityLines({ nombre, email, plan, tone, testIds = {} }: IdentityLinesProps) {
  const classes = IDENTITY_CLASSES[tone];
  return (
    <span className="min-w-0 flex-1">
      <p data-testid={testIds.name} className={classes.name}>
        {/* FRESCO-972 (UX-26): no name yet reads as an invitation, not as a hole. */}
        {nombre || 'Añade tu nombre'}
      </p>
      {email && (
        <p data-testid={testIds.email} className={classes.email}>
          {email}
        </p>
      )}
      <p data-testid={testIds.plan} className={classes.plan}>
        {PLAN_LABELS[plan]}
      </p>
    </span>
  );
}

export interface SidebarAccountProps extends AccountUser {
  /**
   * FRESCO-485 — collapsed rail: drop the upsell card, name / plan label,
   * and version text, keep just the avatar and the logout control, stacked
   * and centred.
   */
  collapsed?: boolean
}

/**
 * Sidebar footer account block (FRESCO-82). FRESCO-514 collapsed the
 * previously-flat footer row into a popover-triggered menu: the identity
 * row (avatar/initial + name + plan) is the trigger, and clicking it opens
 * a `Popover` panel — repeating the identity row for context (the trigger
 * itself only shows the avatar in `collapsed` mode), then "Mejorar plan"
 * (FRESCO-513, `plan === 'free'` only), "Perfil", "Configuración" (opens
 * `/profile`'s Configuración modal, FRESCO-1074), "FAQ" (opens its FAQ
 * modal), and "Cerrar sesión" last. `Perfil` no
 * longer lives as its own top-nav item (`sidebar.tsx`) — this popover is
 * now its only entry point from the sidebar. Sits at the bottom of the
 * desktop sidebar inside the `mt-auto` footer group (`sidebar.tsx`) — the
 * theme toggle that used to live above it moved to `/profile`'s
 * `AppearanceCard` (FRESCO-510 amendment), so this is now the sidebar
 * footer's only content. Only ever mounted
 * inside `app/(app)/layout.tsx` — `/login` and `/signup` live outside that
 * route group and never render `AppShell`, so no `/login`/`/signup` route
 * can render this component. `Sidebar` additionally skips mounting it when
 * `user` is `null` (no active session — AC scenario 3), so the "no session
 * → no component" guarantee holds even for routes under `(app)/` that
 * somehow render without a resolved user.
 *
 * Logout reuses the exact call sequence already shipped and working in
 * `components/profile/danger-zone.tsx` (`createClient()` browser client →
 * `auth.signOut()` → `router.push('/login')`), duplicated locally rather
 * than extracted into a shared hook — matching this codebase's existing
 * convention of independent local copies of this same 3-line pattern
 * (`danger-zone.tsx`, `app/update-password/page.tsx`).
 */
export function SidebarAccount({ nombre, email, plan, isAnonymous, collapsed = false }: SidebarAccountProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  // FRESCO-90: a guest's logout is functionally "delete my generated menu"
  // (the anonymous session IS the account) — gated behind a confirmation
  // dialog instead of firing immediately, unlike a real account's logout
  // (100% safe/reversible, no gate needed).
  const [showGuestConfirm, setShowGuestConfirm] = useState(false);
  // FRESCO-514: the account footer is now the trigger for a popover menu.
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // FRESCO-514 fix-and-iterate — handed to `Popover` as `triggerRef` so its
  // click-outside check can exclude this button; without it, re-clicking
  // the trigger while open closed then immediately reopened the panel.
  const triggerRef = useRef<HTMLButtonElement>(null);

  async function handleLogout() {
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      await signOut();
      // FRESCO-150: sessionStorage isn't scoped per-account — clear any
      // onboarding draft so it doesn't leak into whoever logs in next on
      // this browser tab.
      useOnboardingStore.getState().reset();
      // FRESCO-946: drop the client router cache — it keeps this session's
      // shared (app) layout, so the next account on this tab would see this
      // name and email in the sidebar.
      router.refresh();
      router.push('/login');
    }
    catch (error) {
      // Same fallback as `danger-zone.tsx`'s `handleLogout` — a real
      // sign-out failure surfaces inline rather than leaving the user
      // stuck with no feedback.
      console.error('[SidebarAccount] signOut failed', error);
      setLogoutError('No se pudo cerrar sesión. Inténtalo de nuevo.');
      setIsLoggingOut(false);
    }
  }

  // FRESCO-850: the Pro summary dialog is owned HERE, outside the popover. It is
  // portalled to <body>, so a click inside it reads as an "outside click" to the
  // popover; rendered as the popover's child, that closed the menu and unmounted
  // the dialog mid-use. The menu entry only opens it (and the menu closes).
  const checkout = useProCheckout();
  const initial = nombre?.trim().charAt(0).toUpperCase();
  // FRESCO-510 — the trial upsell only makes sense for a user who isn't
  // already paying; pro/family are already the outcome this card sells.
  const showProUpsell = plan === 'free' && !isAnonymous;

  function closeMenuThen(action: () => void) {
    setIsMenuOpen(false);
    action();
  }

  return (
    <div
      data-testid="sidebarAccount"
      data-tour="account-plan"
      className={cn('flex flex-col gap-5 border-t pt-5', collapsed && 'items-center')}
    >
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          data-testid="sidebar_account_trigger"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen(current => !current)}
          className={cn(
            'flex items-center gap-3 text-left transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-background focus-visible:ring-offset-2 focus-visible:ring-offset-primary',
            // FRESCO-849: expanded, the trigger is a pill (translucent fill +
            // hairline border on the green sidebar); collapsed it stays a bare avatar.
            collapsed ? 'rounded-full p-0' : 'w-full rounded-2xl border border-background/20 bg-background/10 p-2 hover:bg-background/15',
          )}
        >
          <span
            data-testid="user_avatar"
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-background text-body-md font-semibold text-primary"
          >
            {initial || <UserIcon className="size-4" />}
          </span>
          {!collapsed && (
            <>
              <IdentityLines
                nombre={nombre}
                email={email}
                plan={plan}
                tone="trigger"
                testIds={{ name: 'user_name', email: 'user_email', plan: 'plan_label' }}
              />
              <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-background/70" />
            </>
          )}
        </button>

        <Popover
          open={isMenuOpen}
          onOpenChange={setIsMenuOpen}
          aria-label="Menú de cuenta"
          data-testid="sidebar_account_popover"
          triggerRef={triggerRef}
          // Expanded: match the trigger's own rendered width, so the panel
          // gets the identical left/right margin to the sidebar edges as
          // the trigger row itself (a fixed 256px panel was ~32px wider
          // than the ~224px trigger column it used to anchor inside,
          // visibly spilling past the sidebar's right edge — reported in
          // review). Collapsed: the trigger is a ~36px avatar, too narrow
          // for a usable panel — `matchTriggerWidth={false}` keeps the
          // panel's own `w-64`, and since `Popover` now portals to
          // `document.body` at fixed viewport coordinates (second
          // fix-and-iterate), it correctly renders outside the collapsed
          // rail's `overflow-x-hidden` clip instead of being cut off.
          matchTriggerWidth={!collapsed}
          className={collapsed ? 'w-64' : undefined}
        >
          {/* Identity row, repeated — in `collapsed` mode the trigger above
              shows only the avatar, so this is the only place name/plan are
              visible until the panel is opened. */}
          <div className="flex items-center gap-3 px-3 py-2">
            <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-body-md font-semibold text-on-brand">
              {initial || <UserIcon className="size-4" />}
            </span>
            <IdentityLines nombre={nombre} email={email} plan={plan} tone="panel" testIds={{ email: 'popover_user_email' }} />
          </div>

          <div role="separator" className="my-1 border-t border-border" />

          {showProUpsell && (
            <button
              type="button"
              data-testid="upgrade_to_pro_button"
              className={`${MENU_ROW} text-text`}
              onClick={() => closeMenuThen(checkout.openSummary)}
            >
              <Sparkles aria-hidden="true" className={`${MENU_ICON} text-accent-2-700`} />
              Mejorar plan
            </button>
          )}

          <Link
            href="/profile"
            data-testid="popover_item_perfil"
            onClick={() => setIsMenuOpen(false)}
            className={`${MENU_ROW} text-text`}
          >
            <UserIcon aria-hidden="true" className={MENU_ICON} />
            Perfil
          </Link>

          <Link
            href="/profile"
            data-testid="popover_item_configuracion"
            onClick={() => closeMenuThen(() => useAccountModalStore.getState().request('configuracion'))}
            className={`${MENU_ROW} text-text`}
          >
            <Settings aria-hidden="true" className={MENU_ICON} />
            Configuración
          </Link>

          <div role="separator" className="my-1 border-t border-border" />

          <Link
            href="/profile"
            data-testid="popover_item_faq"
            onClick={() => closeMenuThen(() => useAccountModalStore.getState().request('faq'))}
            className={`${MENU_ROW} text-text`}
          >
            <CircleHelp aria-hidden="true" className={MENU_ICON} />
            FAQ
          </Link>

          <button
            type="button"
            aria-label={isAnonymous ? 'Cerrar sesión (perderás tu menú generado)' : 'Cerrar sesión'}
            data-testid="sidebar_logout_button"
            disabled={isLoggingOut}
            aria-busy={isLoggingOut}
            onClick={() => closeMenuThen(() => (isAnonymous ? setShowGuestConfirm(true) : void handleLogout()))}
            className={`${MENU_ROW} text-error disabled:pointer-events-none disabled:opacity-65`}
          >
            <LogOut aria-hidden="true" className={MENU_ICON} />
            Cerrar sesión
          </button>
        </Popover>
      </div>

      <ProCheckoutSummary
        open={checkout.summaryOpen}
        onOpenChange={checkout.setSummaryOpen}
        onConfirm={interval => void checkout.confirm(interval)}
        isSubmitting={checkout.isRedirecting}
        error={checkout.error}
      />

      {logoutError && (
        <p data-testid="sidebar_logout_error_message" role="alert" aria-live="assertive" className="text-body-sm text-error">
          {logoutError}
        </p>
      )}
      {!collapsed && (
        <p data-testid="sidebar_app_version" className="text-center text-caption">
          {APP_VERSION_LABEL}
        </p>
      )}
      {isAnonymous && (
        <GuestLogoutDialog
          open={showGuestConfirm}
          onOpenChange={setShowGuestConfirm}
          isLoggingOut={isLoggingOut}
          onConfirm={() => {
            setShowGuestConfirm(false);
            void handleLogout();
          }}
        />
      )}
    </div>
  );
}
