import type { Metadata } from 'next';
import { SiteFooter } from '@/components/landing/site-footer';
import { SiteNav } from '@/components/landing/site-nav';
import { NOTICE_EMAILS_INVALID_LINK, NoticeEmailsUnsubscribe } from '@/components/legal/notice-emails-unsubscribe';
import { isUnsubscribeToken } from '@/lib/legal/notice-emails';

export const metadata: Metadata = {
  title: 'Avisos por correo · Fresco',
  robots: { index: false, follow: false },
};

/**
 * FRESCO-1392 — the page the "Darme de baja" link of every notice email opens, without a session. Same
 * shape as `/lista-de-espera` (FRESCO-1008): the unsubscribe is a button, not something the page does on
 * load, so a mail scanner that fetches the link unsubscribes nobody. The token travels in the query string
 * only to this page and the POST; `lib/observability/scrub-url-token.ts` keeps it out of analytics and errors.
 */
export default async function NoticeEmailsUnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <main id="main" className="mx-auto max-w-xl px-4 py-16 text-body-md text-text">
        <h1 className="text-h3 mb-6">Avisos por correo</h1>
        {isUnsubscribeToken(token)
          ? <NoticeEmailsUnsubscribe token={token} />
          : <p data-testid="notice_emails_link_invalid">{NOTICE_EMAILS_INVALID_LINK}</p>}
      </main>
      <SiteFooter />
    </div>
  );
}
