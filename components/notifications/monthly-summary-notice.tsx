import { CalendarCheck } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { monthName } from '@/lib/monthly-summary/month';
import { cn } from '@/lib/utils';

/**
 * Centro de Avisos "Resumen de noviembre" notice (FRESCO-1399). From the first day of a month until the person opens
 * the summary of the month that just ended (or the last day of the month, whichever comes first), it links to
 * `/resumen`. It has NO close button on purpose: the owner decided it stays until the summary is opened, and opening
 * it is what makes the database stop returning it and turns the bell dot off.
 *
 * A server component: there is nothing to remember on this card.
 */
export function MonthlySummaryNotice({ mes }: { mes: string }) {
  const name = monthName(mes);

  return (
    <Card className="mt-6" data-testid="notifications_monthly_summary_notice">
      <CardHeader className="mb-0">
        <div className="flex items-center gap-2">
          <CalendarCheck className="size-5 text-primary" aria-hidden="true" />
          <CardTitle as="h2">{`Resumen de ${name}`}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-body-sm text-tertiary" data-testid="notifications_monthly_summary_notice_text">
          {`Tu resumen de ${name} ya está listo.`}
        </p>
        <Link
          href={`/resumen?mes=${mes}`}
          className={cn(buttonVariants({ size: 'sm' }))}
          data-testid="notifications_monthly_summary_notice_link"
        >
          {`Ver mi resumen de ${name}`}
        </Link>
      </CardContent>
    </Card>
  );
}
