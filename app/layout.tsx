import type { Metadata, Viewport } from 'next';
import type { ThemePreference } from '@/lib/theme/theme';
import { Figtree, Young_Serif } from 'next/font/google';
import { cookies } from 'next/headers';
import { Suspense } from 'react';
import { PostHogProvider } from '@/app/providers/posthog-provider';
import { SentryConsentGate } from '@/app/providers/sentry-consent-gate';
import { AnalyticsConsentSync } from '@/components/auth/analytics-consent-sync';
import { IdentityCookieSync } from '@/components/auth/identity-cookie-sync';
import { InstallPromptListener } from '@/components/layout/install-prompt-listener';
import { TopProgressBar } from '@/components/layout/top-progress-bar';
import { CookieConsentBanner } from '@/components/legal/cookie-consent-banner';
import { CookieConsentProvider } from '@/components/legal/cookie-consent-context';
import { CookieSettingsDialog } from '@/components/legal/cookie-settings-dialog';
import { JsonLd } from '@/components/seo/json-ld';
import { COOKIE_CONSENT_COOKIE, parseCookieConsent } from '@/lib/consent/cookie-consent';
import { getMetadataBase, pinSocialImageOrigin } from '@/lib/seo/canonical';
import { indexingRobots } from '@/lib/seo/indexing';
import { getSiteVerification } from '@/lib/seo/site-verification';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo/structured-data';
import { isThemePreference, THEME_COOKIE } from '@/lib/theme/theme';

import './globals.css';

// NOT `import '@/bones/registry'` here — confirmed live this session that a
// registry import in the root layout doesn't reach `<Skeleton>` usages in
// other route segments: Next.js App Router gives each 'use client' entry
// point (root layout vs. a route's own loading.tsx) its own client bundle
// under Turbopack, and boneyard-js's bone registry is a plain in-memory
// `Map` in module scope — two separate bundle instances of the same
// `boneyard-js/shared.js` module mean two separate Maps, so bones
// registered from one never show up when read from the other. Each file
// that renders `<Skeleton>` imports the registry itself instead — see
// `app/(app)/menu/loading.tsx` etc.

// DESIGN.md v2 Typography (FRESCO-438, display face swapped in FRESCO-1142):
// Young Serif (single-weight 400 display serif) for h1/h2 only. It replaced
// Fraunces after the Anti Web Slop score flagged the cream-and-serif default
// look; Young Serif keeps the warm editorial feel. It ships one weight, so the
// `display-light` (300) token renders at 400. Figtree (400/600/700) for body
// copy AND h3–h6, card titles, button labels. Exposed as CSS variables consumed
// by the `--font-heading` / `--font-sans` theme tokens and the split
// `h1,h2` / `h3..h6` rules in globals.css.
// FRESCO-496: `display: 'optional'` (not the default `'swap'`) — this is the
// large, above-the-fold h1/h2 display face on the guest landing page, and
// next/font's automatic fallback-metric override only approximates the real
// glyph widths, so a swap at this size can still measurably shift layout on a
// slow mobile connection (web.dev's own CLS guide recommends `optional` to
// eliminate font-swap CLS outright). `optional` means the browser keeps the
// fallback for the rest of the page's lifetime if the font isn't cached/fast
// enough, so the FIRST visit paints the fallback — an acceptable trade for a
// decorative headline face, unlike Figtree's body copy below, which keeps the
// default `swap` (small font size, so a swap there is a far smaller CLS
// contributor, and swap avoids invisible text on body copy).
const headingFont = Young_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-heading-face',
  display: 'optional',
});

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-body-face',
});

// FRESCO-475: shortened to fit within Google's ~60-char display budget
// (the previous 65-char title truncated in results) and reworked around the
// primary target keyword ("planificador de menús semanales") agreed with
// the PO. Only the landing ("/") actually renders this default — every other
// route already overrides `metadata.title` in its own layout.
const TITLE = 'Fresco — Planificador de menús semanales';
const DESCRIPTION
  = 'Fresco genera tu menú semanal en menos de 30 segundos y aprende de lo que realmente cocinas cada semana.';

// FRESCO-470: without `metadataBase`, the relative `opengraph-image.tsx`
// route below can't resolve into the absolute `og:image` URL that
// WhatsApp/LinkedIn/Facebook/X require — Next.js only emits a warning and
// falls back to `http://localhost:3000` in that case. `getMetadataBase()`
// (FRESCO-471, `lib/seo/canonical.ts`) is the single source of truth for
// this per-environment base — the previous local `resolveBaseUrl()` here
// duplicated it exactly.
pinSocialImageOrigin();

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: TITLE,
  description: DESCRIPTION,
  // Public marketing pages (login, signup, etc.) that don't declare their own
  // `openGraph`/`twitter` block inherit this one wholesale — coherent branded
  // sharing cards everywhere, with per-route override still available to any
  // page that sets its own `openGraph`/`twitter` metadata.
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: '/',
    siteName: 'Fresco',
    locale: 'es_ES',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
  // FRESCO-1102: no `alternates.canonical` here. A canonical set on the root layout is inherited by
  // every page without its own, so the legal pages, /sobre-nosotros and the 404 all declared the
  // home as their canonical. Each public page now declares its own (`app/page.tsx` for "/").
  // FRESCO-887: Search Console / Bing ownership tags; codes come from env.
  verification: getSiteVerification(),
  // FRESCO-1018: `noindex, nofollow` on every deployment but production, whatever the route. A route
  // that sets its own `robots` (the noindexed ones) overrides this, which is what it asks for.
  robots: indexingRobots(),
};

// FRESCO-476 (SEO): `<meta name="theme-color">` for the mobile browser UI,
// keyed to `prefers-color-scheme` so it tracks the two DESIGN.md grounds —
// light `--color-background` #faf3e3, dark #011101 (accent-900). The `media`
// form is a static export (no request context) so it doesn't affect the
// cookie-driven `data-theme` SSR above; a `system`/first-visit user still
// paints the light palette, and the theme-color follows the OS the same way
// the app's own `@media (prefers-color-scheme: dark)` fallback does.
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf3e3' },
    { media: '(prefers-color-scheme: dark)', color: '#011101' },
  ],
};

// FRESCO-386 (A4-M10): the enforcing, nonce-based CSP (see `proxy.ts`) needs
// a per-request nonce stamped onto Next's inline bootstrap script. A page
// prerendered at build time has no request and therefore no nonce, so its
// bootstrap would be blocked by `script-src` (no `'unsafe-inline'`). Forcing
// dynamic rendering app-wide is the documented tradeoff of nonce CSP — no
// CDN caching, no PPR.
export const dynamic = 'force-dynamic';

// FRESCO-448 §Dark mode: the `theme` cookie (`light` | `dark` | `system`) is
// read per request — `dynamic = 'force-dynamic'` above already forces a
// request context — and stamped onto `<html>` server-side, so the correct
// palette paints on first byte with no flash and no inline script. `system`
// is an explicit user choice (follows `prefers-color-scheme`, no `data-theme`
// stamped). First visit — no cookie at all — defaults to `light`, not
// `system`: a clean, predictable first impression regardless of the visitor's
// OS setting.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const themeCookie = cookieStore.get(THEME_COOKIE)?.value as ThemePreference | undefined;
  const theme: ThemePreference = isThemePreference(themeCookie) ? themeCookie : 'light';
  // FRESCO-428: same server-read pattern as `theme` above — reading the
  // consent cookie per request avoids a banner flash on hydration for a
  // returning visitor who already decided.
  const initialConsentDecision = parseCookieConsent(cookieStore.get(COOKIE_CONSENT_COOKIE)?.value);

  return (
    <html
      lang="es"
      data-theme={theme === 'system' ? undefined : theme}
      className={`${headingFont.variable} ${figtree.variable}`}
    >
      <head>
        {/* FRESCO-722: preconnect candidate Lighthouse's network-dependency-tree
            audit flagged (~301ms LCP). `vercel.live` is Vercel's own
            preview/dev toolbar widget (static host, not a CORS fetch — no
            `crossOrigin`). FRESCO-1042: no preconnect to Sentry's ingest host any
            more, it opened a connection to a third party before the visitor chose. */}
        <link rel="preconnect" href="https://vercel.live" />
        {/* FRESCO-472: Organization + WebSite JSON-LD, site-wide. */}
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
      </head>
      <body>
        {/* FRESCO-495 (WCAG 2.4.1): first focusable element site-wide. Hidden
            until it receives keyboard focus, then jumps to `#main` — every
            page landmark below carries that id. */}
        <a
          href="#main"
          data-testid="skip_to_content_link"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-100 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-body-sm focus:text-on-brand focus:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          Saltar al contenido
        </a>
        {/* FRESCO-482: sweeps on every committed client navigation. */}
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        {/* FRESCO-486: keeps the `fresco_nombre` cookie in sync with the
            session so the landing nav can greet a returning user. Functional
            cookie — outside CookieConsentProvider on purpose. */}
        <IdentityCookieSync />
        {/* FRESCO-1388: holds the browser's install offer for the tour's last stop and Configuración. */}
        <InstallPromptListener />
        <CookieConsentProvider initialDecision={initialConsentDecision}>
          {/* FRESCO-919: mirrors the banner decision into the profile for server-side events. */}
          <AnalyticsConsentSync />
          {/* FRESCO-1042 / ADR-0065: the browser Sentry SDK starts only after "Aceptar". */}
          <SentryConsentGate />
          <PostHogProvider>{children}</PostHogProvider>
          <CookieConsentBanner />
          <CookieSettingsDialog />
        </CookieConsentProvider>
      </body>
    </html>
  );
}
