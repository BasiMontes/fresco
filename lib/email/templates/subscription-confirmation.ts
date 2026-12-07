import { CONTACT_EMAIL, LEGAL_ENTITY } from '@/lib/legal/entity';
import { LOGO_BASE64 } from './email-logo';

/*
  impeccable-disable design-system-font design-system-font-size design-system-color design-system-radius
  Reason: the rendered string in this file is a standalone HTML email, not an app design
  surface — email clients don't load Tailwind/DESIGN.md tokens, so every color, font, size,
  and radius must be a literal, inline value (same constraint `supabase/templates/confirmation.html`
  and `recovery.html` already ship under, mirrored here for visual parity with them).
*/

export interface SubscriptionConfirmationEmailParams {
  /** Price of one billing period, already formatted (e.g. "4,99 €"). No separate VAT line is computed — Stripe doesn't break one out here (no `automatic_tax`), so this is the real total, presented as such. */
  priceFormatted: string
  /** Billing period of the plan (FRESCO-1005): the email says "mensual" or "anual" instead of always "mensual". */
  interval: 'month' | 'year'
  /** Next charge date, already formatted in Spanish (e.g. "7 de octubre de 2026"). On a trial it is the first charge. */
  nextRenewalDateFormatted: string
  /** Set while the subscription is in its free trial: nothing is charged today (FRESCO-1005). */
  trialDays?: number
  /** FRESCO-1004: true only when Stripe declares the Price tax-inclusive, and then the email says "IVA incluido". It never claims it otherwise. */
  taxIncluded?: boolean
  /** Absolute URL to `/profile`, where the user manages/cancels the subscription. */
  manageSubscriptionUrl: string
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * FRESCO-429 (TRLGDCU art. 98.7 / Directiva 2019/770) — the durable-support
 * confirmation email a consumer must receive after contracting a paid
 * digital-service subscription. NOT a Supabase Auth template (those live in
 * `supabase/templates/`) — this is a transactional email sent by application
 * code from the Stripe webhook, so it renders as a plain TS function instead
 * of a static file.
 *
 * Covers the five mandatory points from the Jira AC: provider identity,
 * object + total price, duration + automatic monthly renewal, how to cancel,
 * and the confirmation of consent to immediate performance + loss of the
 * withdrawal right (art. 103.m TRLGDCU). The immediate-execution consent
 * itself is captured via the already-accepted Terms of Service, not a
 * separate per-purchase checkbox — that capture UI is explicitly out of
 * scope for this ticket (tracked separately).
 */
export function renderSubscriptionConfirmationEmailHtml(params: SubscriptionConfirmationEmailParams): string {
  const { priceFormatted, interval, nextRenewalDateFormatted, trialDays, taxIncluded, manageSubscriptionUrl } = params;
  const taxNote = taxIncluded ? ' (IVA incluido)' : '';
  const intervalLabel = interval === 'year' ? 'anual' : 'mensual';
  const priceLine = trialDays
    ? `Importe cobrado hoy: <strong>0 €</strong> (prueba gratuita de ${trialDays} días). Primer cobro de <strong>${escapeHtml(priceFormatted)}</strong> el <strong>${escapeHtml(nextRenewalDateFormatted)}</strong>${taxNote}.`
    : `Importe total cobrado: <strong>${escapeHtml(priceFormatted)}</strong>${taxNote}.`;

  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Confirmación de tu suscripción a Fresco Pro</title>
<!--[if mso]>
<noscript>
<xml>
<o:OfficeDocumentSettings>
<o:PixelsPerInch>96</o:PixelsPerInch>
</o:OfficeDocumentSettings>
</xml>
</noscript>
<![endif]-->
<style>
  @font-face {
    font-family: 'Young Serif';
    font-style: normal;
    font-weight: 400;
    font-display: swap;
    src: url(https://fresco-pro.vercel.app/fonts/young-serif-v2-latin-400.woff2) format('woff2');
  }
  @font-face {
    font-family: 'Figtree';
    font-style: normal;
    font-weight: 400 700;
    font-display: swap;
    src: url(https://fresco-pro.vercel.app/fonts/figtree-v9-latin-wght.woff2) format('woff2');
  }

  body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
  table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
  img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
  body { margin: 0; padding: 0; width: 100% !important; height: 100% !important; background-color: #FAF3E3; }
  a { text-decoration: none; }

  /* FRESCO-1198 (DESIGN.md v2): Young Serif for titles only, Figtree for everything else, buttons included. The
     fonts are hosted by us (public/fonts, SIL OFL), never loaded from Google. Gmail and other clients ignore web
     fonts: Georgia and the system sans carry the brand there. */
  .heading { font-family: 'Young Serif', Georgia, 'Times New Roman', serif; font-weight: 400; color: #201E1D; }
  .body-text { font-family: Figtree, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #201E1D; }

  @media only screen and (max-width: 600px) {
    .email-container { width: 100% !important; }
    .fluid-padding { padding-left: 20px !important; padding-right: 20px !important; }
    .card-padding { padding: 28px 20px !important; }
    .headline { font-size: 26px !important; }
    .cta-button { display: block !important; width: 100% !important; box-sizing: border-box; }
  }
</style>
</head>
<body style="margin:0; padding:0; background-color:#FAF3E3;">
  <div style="display:none; max-height:0; overflow:hidden; mso-hide:all; font-size:1px; line-height:1px; color:#FAF3E3;">
    Confirmación de tu suscripción a Fresco Pro — precio, renovación y cómo cancelar.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAF3E3;">
    <tr>
      <td align="center" style="padding: 40px 16px;">

        <table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" style="width:600px; max-width:600px; background-color:#F1E3C6; border-radius:32px; overflow:hidden; box-shadow: 0 3px 10px rgba(47,40,28,0.16);">

          <tr>
            <td align="center" style="background-color:#0F4E0E; padding: 36px 24px;">
              <img src="${LOGO_BASE64}" width="176" height="54" alt="Fresco" style="display:block; width:176px; height:54px; border:0;">
            </td>
          </tr>

          <tr>
            <td class="card-padding fluid-padding" style="padding: 40px 44px 36px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" class="headline heading" style="font-size:30px; line-height:1.15; letter-spacing:-0.015em; padding-bottom:18px;">
                    Tu Fresco Pro ya está activo
                  </td>
                </tr>
                <tr>
                  <td class="body-text" style="font-size:15px; line-height:1.6; color:#524A3D; padding-bottom:24px;">
                    Este correo confirma tu contratación de <strong>Fresco Pro</strong>, en cumplimiento del artículo 98.7 del Texto Refundido de la Ley General para la Defensa de los Consumidores y Usuarios (TRLGDCU) y la Directiva (UE) 2019/770.
                  </td>
                </tr>

                <tr>
                  <td class="body-text" style="font-size:14px; line-height:1.7; color:#201E1D; padding-bottom:8px;">
                    <strong>Identidad del prestador</strong><br>
                    ${escapeHtml(LEGAL_ENTITY)}. Contacto: ${escapeHtml(CONTACT_EMAIL)}.
                  </td>
                </tr>

                <tr>
                  <td class="body-text" style="font-size:14px; line-height:1.7; color:#201E1D; padding-bottom:8px; padding-top:16px;">
                    <strong>Objeto y precio</strong><br>
                    Suscripción al Plan Fresco Pro. ${priceLine}
                  </td>
                </tr>

                <tr>
                  <td class="body-text" style="font-size:14px; line-height:1.7; color:#201E1D; padding-bottom:8px; padding-top:16px;">
                    <strong>Duración y renovación</strong><br>
                    Suscripción ${intervalLabel} con <strong>renovación automática</strong>. Próximo cobro previsto: <strong>${escapeHtml(nextRenewalDateFormatted)}</strong>.
                  </td>
                </tr>

                <tr>
                  <td class="body-text" style="font-size:14px; line-height:1.7; color:#201E1D; padding-bottom:8px; padding-top:16px;">
                    <strong>Cómo cancelar</strong><br>
                    Puedes cancelar en cualquier momento desde tu perfil, sin coste adicional ni permanencia.
                  </td>
                </tr>

                <tr>
                  <td align="center" style="padding: 20px 0 24px;">
                    <a href="${escapeHtml(manageSubscriptionUrl)}" class="cta-button body-text" target="_blank" style="background-color:#DF8C26; color:#FFFFFF; font-size:16px; font-weight:600; line-height:1; padding:16px 36px; border-radius:999px; display:inline-block; box-shadow: 0 1px 2px rgba(47,40,28,0.14);">
                      Gestionar mi suscripción
                    </a>
                  </td>
                </tr>

                <tr>
                  <td class="body-text" style="font-size:13px; line-height:1.7; color:#524A3D; padding-top:8px; border-top:1px solid rgba(32,30,29,0.16);">
                    <strong>Ejecución inmediata y derecho de desistimiento</strong><br>
                    Al contratar un servicio digital de ejecución inmediata, según los Términos de Servicio que aceptaste, solicitaste expresamente que la prestación comenzara antes de que finalizara el plazo legal de desistimiento de 14 días, y reconociste que perderás tu derecho de desistimiento en el momento en que el servicio haya sido completamente ejecutado (art. 103, letra m, TRLGDCU).
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" class="fluid-padding" style="padding: 24px 44px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="middle" style="padding-right:8px; font-size:16px;">🍃</td>
                  <td valign="middle" class="body-text" style="font-size:13px; color:#8A8172;">
                    Fresco — menús semanales pensados para ti
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>

        <table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" style="width:600px; max-width:600px;">
          <tr>
            <td align="center" class="body-text fluid-padding" style="padding: 20px 24px 0; font-size:12px; line-height:1.6; color:#8A8172;">
              Recibiste este correo porque contrataste Fresco Pro con esta dirección de cuenta.
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>
</body>
</html>
`;
}
