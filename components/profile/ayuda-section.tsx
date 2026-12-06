'use client';

import { Download, HelpCircle, RotateCcw, Settings, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CaptchaField } from '@/components/auth/captcha-field';
import { useCaptcha } from '@/components/auth/use-captcha';
import { useInstallStatus } from '@/components/layout/use-install-status';
import { HelpRow } from '@/components/profile/help-row';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { sendPasswordReset } from '@/lib/client-api/auth';
import { canOfferInstall, INSTALL_IOS_STEPS } from '@/lib/pwa/install-status';
import { useAccountModalStore } from '@/lib/store/account-modal-store';
import { useInstallStore } from '@/lib/store/install-store';
import { useTourStore } from '@/lib/store/tour-store';

interface FaqItem {
  question: string
  answer: string
}

/**
 * Grounded in this session's own reading of the relevant code — no invented
 * features:
 * - Menu generation: `.context/ADR/ADR-0005-deterministic-menu-slot-selection.md`
 *   plus a follow-up commit (`ae3b560`, 2026-08-01) — a deterministic
 *   algorithm fills all 21 slots AND writes the learning-explanation text
 *   (Pro-tier). Gemini was fully removed from production; there is no LLM
 *   call anywhere in this path (FRESCO-121, QA sweep 2026-08-08 confirmed
 *   this FAQ item still claimed otherwise).
 * - Free vs. Pro: the exact sentence already shown in this page's own
 *   Pro-upsell `Card` below, quoted verbatim so this never contradicts it.
 * - Data deletion: the real, working `AccountActions`/`DangerZone` actions on
 *   this same page (`/api/profile/export`, `DeleteAccountDialog`).
 * - Allergen filtering: `get_filtered_recipes()` (latest definition in
 *   `supabase/migrations/20260901073555_allergen_filter_safety_net.sql`) —
 *   excludes any recipe whose `alergenos` overlaps the user's declared
 *   allergens (case-insensitive on both sides, FRESCO-361) structurally, at
 *   the SQL layer, before any menu is built. This is the ONLY structural
 *   food-safety enforcement point since the Gemini prompt-rule layer was
 *   removed (ADR-0005) — there is no "Layer 2".
 */
const FAQ_ITEMS: FaqItem[] = [
  {
    question: '¿Cómo genera Fresco mi menú semanal?',
    answer: 'Un algoritmo determinista rellena las 21 franjas de la semana combinando tu dieta, tus alergias y —si tienes Plan Pro— tu historial de calendario reciente. No es una IA la que elige receta a receta, ni la que redacta la explicación: todo el proceso es determinista, sin llamadas a ningún modelo de IA.',
  },
  {
    question: '¿Cómo cambio mis preferencias de dieta o alérgenos?',
    answer: 'Edítalas cuando quieras en "Preferencias", dentro de la tarjeta "Preferencias y ayuda" de tu perfil.',
  },
  {
    question: '¿Qué diferencia hay entre Plan Free y Plan Pro?',
    answer: 'En Free, cada menú se genera solo a partir de tu dieta y tus alergias. Con Pro, además, cada menú aprende de lo que cocinas y descartas la semana anterior — cuanto más lo uses, menos tienes que pensar.',
  },
  {
    question: '¿Puedo borrar mis datos?',
    answer: 'Sí. En la tarjeta "Cuenta" puedes descargar un backup en CSV de todos tus datos, y en "Zona de peligro", al final de esta página, borrar tu cuenta de forma definitiva.',
  },
  {
    question: '¿Las fotos de las recetas son reales?',
    answer: 'Algunas de las fotos de las recetas son ilustraciones generadas con inteligencia artificial, no fotografías reales del plato. Sirven para que te hagas una idea de la receta, y el resultado al cocinarla puede variar.',
  },
  {
    question: '¿Fresco filtra automáticamente mis alergias?',
    answer: 'Sí, de forma estructural: las recetas que contienen alguno de tus alérgenos declarados se excluyen directamente en la base de datos antes de que se genere el menú — no depende de que una IA "recuerde" evitarlas.',
  },
];

export interface AyudaSectionProps {
  /** Real logged-in email, header's own `'Invitada'` fallback for consistency. */
  email: string
  /** Already-resolved plan label (`PLAN_LABELS[plan]`) — no refetch here. */
  planLabel: string
  /** `user.created_at`, pre-formatted as a readable Spanish date, or `null` if unavailable. */
  memberSince: string | null
  /** FRESCO-1070: one line naming the saved diet and allergens, shown under the "Preferencias" row. */
  preferencesSummary: string
}

type AyudaModal = 'configuracion' | 'faq' | null;

const ROWS = [
  { key: 'configuracion' as const, icon: Settings, label: 'Configuración' },
  { key: 'faq' as const, icon: HelpCircle, label: 'FAQ' },
];

/**
 * `/profile` Ayuda section — replaces the previous inert "Próximamente" rows
 * with real modals. `Configuración` and `FAQ` follow `LegalModal`'s exact
 * pattern (same `Dialog` primitive, same title + sectioned-body structure).
 * FRESCO-1070: `Privacidad`, `Términos de Servicio` and `Cookies` moved to
 * `LegalSection`, and the first row, "Preferencias", is a link to the
 * `/profile/preferences` page (the diet and allergen form no longer sits inline).
 */
export function AyudaSection({ email, planLabel, memberSince, preferencesSummary }: AyudaSectionProps) {
  const [openModal, setOpenModal] = useState<AyudaModal>(null);
  // FRESCO-161 — reuses the same `resetPasswordForEmail` call and
  // anti-enumeration posture (no error branching — Supabase's own API never
  // reveals whether the address has an account either) as
  // `app/forgot-password/page.tsx`'s step 1, rather than building a
  // current-password-verification form from scratch.
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState(false);
  // FRESCO-799: one Turnstile token per auth request; reset after each.
  const captcha = useCaptcha();
  // FRESCO-1388: the install row and the stop count of the tour both depend on what this browser can do.
  const install = useInstallStatus();

  // FRESCO-1074 — the sidebar account popover's "Configuración" / "FAQ" items ask for their
  // modal through the store: it opens straight away, whether this page was already open or is
  // only mounting after the navigation. The request is consumed so it never reopens.
  const requestedModal = useAccountModalStore(state => state.requested);
  useEffect(() => {
    if (!requestedModal) { return; }
    setOpenModal(requestedModal);
    useAccountModalStore.getState().clear();
  }, [requestedModal]);

  // FRESCO-1197: close the modal and ask the layout's tour to start again from the first stop.
  function startTour() {
    setOpenModal(null);
    useTourStore.getState().requestReplay();
  }

  async function handleSendPasswordReset() {
    setIsSendingReset(true);
    setResetError(false);
    try {
      const { error } = await sendPasswordReset({ email, captchaToken: captcha.token });
      // FRESCO-167: a real API failure (rate-limit, network, 5xx) must not
      // be silenced as success — only "email doesn't exist" stays hidden,
      // per the anti-enumeration posture this flow shares with
      // forgot-password/page.tsx. `error` here is a real API error, never
      // "unknown email" (Supabase doesn't distinguish that case in the
      // response either).
      if (error) {
        setResetError(true);
        return;
      }
      setResetSent(true);
    }
    finally {
      captcha.reset();
      setIsSendingReset(false);
    }
  }

  return (
    <>
      <div className="flex flex-col divide-y divide-border">
        <HelpRow
          icon={SlidersHorizontal}
          label="Preferencias"
          description={preferencesSummary}
          href="/profile/preferences"
          testId="profile_row_preferencias"
        />
        {ROWS.map(({ key, icon, label }) => (
          <HelpRow
            key={key}
            icon={icon}
            label={label}
            testId={`ayuda_row_${key}`}
            onClick={() => setOpenModal(key)}
          />
        ))}
      </div>

      <Dialog
        open={openModal === 'configuracion'}
        onOpenChange={open => setOpenModal(open ? 'configuracion' : null)}
        aria-label="Configuración"
        data-testid="settings_modal"
      >
        <h2 className="text-h4 pr-8">Configuración</h2>
        <div className="mt-4 flex flex-col gap-4 text-body-sm text-text">
          <div>
            <h3 className="text-label mb-1">Email</h3>
            {/* FRESCO-178: a guest session's email is '' (empty string, not
                null/undefined) — the page.tsx caller's `?? 'Invitada'`
                fallback never catches it, so it rendered blank here. */}
            <p className="text-tertiary">{email || 'Invitada'}</p>
          </div>
          <div>
            <h3 className="text-label mb-1">Plan actual</h3>
            <p className="text-tertiary">{planLabel}</p>
          </div>
          {memberSince && (
            <div>
              <h3 className="text-label mb-1">Miembro desde</h3>
              <p className="text-tertiary">{memberSince}</p>
            </div>
          )}
          <div>
            <h3 className="text-label mb-1">Contraseña</h3>
            {resetSent
              ? (
                  <p data-testid="password_reset_sent_message" role="status" aria-live="polite" className="text-tertiary">
                    Te enviamos un enlace a
                    {' '}
                    {email}
                    {' '}
                    para elegir una nueva contraseña.
                  </p>
                )
              : (
                  <>
                    <CaptchaField captcha={captcha} />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      data-testid="cambiar_contrasena_button"
                      disabled={isSendingReset || !captcha.ready}
                      onClick={() => void handleSendPasswordReset()}
                    >
                      {isSendingReset ? 'Enviando…' : 'Cambiar contraseña'}
                    </Button>
                    {resetError && (
                      <p data-testid="password_reset_error_message" role="alert" aria-live="assertive" className="mt-2 text-body-sm text-error">
                        No pudimos enviar el enlace. Inténtalo de nuevo.
                      </p>
                    )}
                  </>
                )}
          </div>
          {/* FRESCO-1197: replay the first-visit tour. Registered accounts only: a guest (empty email) never gets it. */}
          {email !== '' && (
            <div>
              <h3 className="text-label mb-1">Recorrido</h3>
              <p className="text-tertiary" data-testid="recorrido_description">
                {`Repasa en ${canOfferInstall(install) ? 'seis' : 'cinco'} paradas cómo funciona Fresco. No cambia ningún dato de tu cuenta.`}
              </p>
              <Button type="button" variant="secondary" size="sm" className="mt-2" data-testid="ver_recorrido_button" onClick={startTour}>
                <RotateCcw className="size-4" aria-hidden="true" />
                Ver el recorrido
              </Button>
            </div>
          )}
          {/* FRESCO-1388: add Fresco to the home screen without going through the tour. When this browser's
              ability is not known yet (`unknown`), the row stays out rather than promise or deny anything. */}
          {install !== 'unknown' && (
            <div data-testid="install_row">
              <h3 className="text-label mb-1">Instalar la app</h3>
              {install === 'available' && (
                <>
                  <p className="text-tertiary">Añade Fresco a tu pantalla de inicio para abrirla como una app.</p>
                  <Button type="button" variant="secondary" size="sm" className="mt-2" data-testid="instalar_fresco_button" onClick={() => void useInstallStore.getState().promptInstall()}>
                    <Download className="size-4" aria-hidden="true" />
                    Instalar Fresco
                  </Button>
                </>
              )}
              {install === 'ios' && (
                <p className="text-tertiary" data-testid="install_status_message">{`Añade Fresco a tu pantalla de inicio para abrirla como una app. ${INSTALL_IOS_STEPS}`}</p>
              )}
              {install === 'installed' && (
                <p className="text-tertiary" data-testid="install_status_message">Ya tienes Fresco en tu pantalla de inicio.</p>
              )}
              {install === 'unsupported' && (
                <p className="text-tertiary" data-testid="install_status_message">Tu navegador no permite instalar Fresco. Ábrela en Chrome, Edge o Safari.</p>
              )}
            </div>
          )}
          <p className="text-body-sm text-tertiary">
            ¿Quieres cambiar tu dieta o alérgenos? Edítalos en "Preferencias", en esta misma tarjeta.
          </p>
        </div>
      </Dialog>

      <Dialog
        open={openModal === 'faq'}
        onOpenChange={open => setOpenModal(open ? 'faq' : null)}
        aria-label="Preguntas frecuentes"
        data-testid="faq_modal"
        className="sm:max-w-2xl"
      >
        <h2 className="text-h4 pr-8">Preguntas frecuentes</h2>
        {/* FRESCO-162 — bumped from text-body-sm/text-tertiary (13px, muted)
            to text-body-md/text-text (15px, full-contrast): this is the
            primary content being read, not secondary metadata. */}
        <div className="mt-4 flex flex-col gap-4 text-body-md text-text">
          {FAQ_ITEMS.map(({ question, answer }) => (
            <div key={question}>
              <h3 className="text-label mb-1">{question}</h3>
              <p>{answer}</p>
            </div>
          ))}
        </div>
      </Dialog>
    </>
  );
}
