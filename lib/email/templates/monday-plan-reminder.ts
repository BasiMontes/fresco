import { LOGO_BASE64 } from './email-logo';

/*
  impeccable-disable design-system-font design-system-font-size design-system-color design-system-radius
  Reason: standalone HTML email, not an app design surface; email clients do not load Tailwind/DESIGN.md
  tokens, so every colour, font, size and radius is a literal inline value (same constraint as
  `subscription-confirmation.ts`, whose layout this one follows).
*/

export interface MondayPlanReminderEmailParams {
  /** Absolute URL of `/menu`, where the person plans the week. */
  menuUrl: string
  /** Absolute URL of `/baja-avisos` carrying the person's unsubscribe token (FRESCO-1392). */
  unsubscribeUrl: string
}

/** The subject the story fixes (FRESCO-1393 closing criterion). */
export const MONDAY_PLAN_REMINDER_SUBJECT = 'Tu menú de la semana está sin hacer';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * FRESCO-1393 — the Monday notice email: it goes to whoever got the Sunday push, has not opened Fresco since
 * and still has no menu for the week. The layout is the subscription email's (logo band, Young Serif title,
 * Figtree text, one button); there is no mockup, by the owner's choice (route (b), ratified in the design plan).
 * The body copy is the owner's (2026-12-07). It does not mention the push, so it reads the same to someone who
 * never saw it. The footer says why it arrives and carries the "Darme de baja" link that needs no login.
 */
export function renderMondayPlanReminderEmailHtml({ menuUrl, unsubscribeUrl }: MondayPlanReminderEmailParams): string {
  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${MONDAY_PLAN_REMINDER_SUBJECT}</title>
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
    Todavía no has planificado el menú de esta semana.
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
                    Tu semana aún no tiene menú
                  </td>
                </tr>
                <tr>
                  <td align="center" class="body-text" style="font-size:15px; line-height:1.55; color:#524A3D; padding-bottom:8px;">
                    Todavía no has planificado el menú de esta semana. En un par de minutos lo tienes listo y sabrás qué comprar.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding: 24px 0 8px;">
                    <a href="${escapeHtml(menuUrl)}" class="cta-button body-text" target="_blank" style="background-color:#DF8C26; color:#FFFFFF; font-size:16px; font-weight:600; line-height:1; padding:16px 36px; border-radius:999px; display:inline-block; box-shadow: 0 1px 2px rgba(47,40,28,0.14);">
                      Planificar mi semana
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>

        <table role="presentation" class="email-container" width="600" cellpadding="0" cellspacing="0" style="width:600px; max-width:600px;">
          <tr>
            <td align="center" class="body-text fluid-padding" style="padding: 20px 24px 0; font-size:12px; line-height:1.6; color:#8A8172;">
              Te escribimos porque activaste «Avisos por correo» en Fresco. Como mucho, un correo de avisos a la semana.
              <a href="${escapeHtml(unsubscribeUrl)}" target="_blank" style="color:#524A3D; text-decoration:underline;">Darme de baja</a>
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
