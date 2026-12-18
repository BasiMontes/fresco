import type { Metadata } from 'next';
import { BrandVideo } from '@/components/landing/brand-video';
import { Faq } from '@/components/landing/faq';
import { FAQS } from '@/components/landing/faq-data';
import { FinalCta } from '@/components/landing/final-cta';
import { Hero } from '@/components/landing/hero';
import { HowItWorks } from '@/components/landing/how-it-works';
import { LearnsPro } from '@/components/landing/learns-pro';
import { PainPoints } from '@/components/landing/pain-points';
import { Pricing } from '@/components/landing/pricing';
import { SiteFooter } from '@/components/landing/site-footer';
import { SiteNav } from '@/components/landing/site-nav';
import { JsonLd } from '@/components/seo/json-ld';
import { getProPrices } from '@/lib/billing/pro-prices';
import { canonicalUrl } from '@/lib/seo/canonical';
import { faqJsonLd, softwareApplicationJsonLd } from '@/lib/seo/structured-data';

// FRESCO-471 / FRESCO-1102: the landing's own self-referencing canonical ("/"). It used to live in the
// root layout and leaked to every page without one.
export const metadata: Metadata = {
  alternates: { canonical: canonicalUrl('/') },
};

// FRESCO-871: the landing shows the Pro prices read from Stripe. The hourly refresh lives in
// `getProPrices` (`unstable_cache`, `lib/billing/pro-prices.ts`), so a price change reaches the page within
// the hour without a deploy. There is deliberately no `revalidate` here: `proxy.ts` puts a per-request CSP
// nonce on every page, so the page is rendered on each request and a page-level hint would do nothing
// (FRESCO-1258; measured on production: `cache-control: no-store`, a different nonce per request).

/**
 * Guest landing ("/") — EPIC-FRESCO-6 (Guest Mode). Content and structure
 * merged from the approved static mockup (fresco_landing.html) onto this
 * repo's real design tokens and components; every CTA routes into
 * `/onboarding` (signup-free) per user-journeys.md Journey 1, with
 * `/signup` kept as the returning-user escape hatch in the nav.
 */
export default async function GuestLandingPage() {
  const prices = await getProPrices();

  return (
    <div className="min-h-screen bg-background">
      {/* FRESCO-472: SoftwareApplication + FAQPage JSON-LD. The FAQPage block
          is derived from the same `FAQS` array the visible accordion below
          maps over, so it can never drift from the rendered content. */}
      <JsonLd data={softwareApplicationJsonLd(prices)} />
      <JsonLd data={faqJsonLd(FAQS)} />
      <SiteNav />
      {/* FRESCO-315: `<main>` wraps only the content sections — SiteNav
          (`<header>`) and SiteFooter (`<footer>`) stay siblings so the
          landmark structure is header / main / contentinfo. */}
      <main id="main">
        {/* FRESCO-1134: the order is see it (video), how it works, why it
            matters (pain), what Pro adds (timeline), price, questions. The
            usual hero → problem → three features → pricing order is one of
            the template signals Anti Web Slop counts. The page-wide scroll
            reveal of FRESCO-446 is gone. FRESCO-1450 brought back entries
            only where they follow the content: the Pro timeline nodes
            (`LearnsPro`), the pain points, the steps and the two plans in
            order (`Reveal stagger`), plus the menu capture that settles once.
            FRESCO-1452 (mockup `landing-depth`) adds the section titles, the
            FAQ rows, the line of the Pro timeline and the closing piece by
            piece, all with the same `Reveal`. No uniform fade on every section; all of it
            is disabled under prefers-reduced-motion. */}
        <Hero />
        <BrandVideo />
        <HowItWorks />
        <PainPoints />
        <LearnsPro />
        <Pricing prices={prices} />
        <Faq />
        <FinalCta prices={prices} />
      </main>
      <SiteFooter />
    </div>
  );
}
