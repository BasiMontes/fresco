import { create } from 'zustand';

/** Chromium's install offer. Not in the DOM typings: only Chromium browsers fire it. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

interface InstallState {
  /** The offer held until the person asks for it. `null` before it arrives and once it has been used. */
  deferredPrompt: BeforeInstallPromptEvent | null
  /** The browser offered installation at least once in this visit. */
  offered: boolean
  /** The browser reported the install in this visit. */
  installed: boolean
  receiveOffer: (event: BeforeInstallPromptEvent) => void
  markInstalled: () => void
  promptInstall: () => Promise<void>
  clear: () => void
}

/**
 * FRESCO-1388: the browser's install offer, caught by `InstallPromptListener` in the authenticated layout and
 * used by the last stop of the first-visit tour and by the Configuración row. A store because the offer
 * arrives once per page load, before either of them is on screen.
 *
 * `offered` stays true after the offer is used: when the person dismisses the browser's dialog, Chromium
 * sends a new offer right after, and until it lands the button should not turn into "your browser can't".
 */
export const useInstallStore = create<InstallState>((set, get) => ({
  deferredPrompt: null,
  offered: false,
  installed: false,
  receiveOffer: event => set({ deferredPrompt: event, offered: true }),
  markInstalled: () => set({ deferredPrompt: null, installed: true }),
  promptInstall: async () => {
    const event = get().deferredPrompt;
    if (!event) { return; }
    set({ deferredPrompt: null });
    // An offer can only open its dialog once; a failure here (already used, no user gesture) changes nothing.
    await event.prompt().catch(() => undefined);
  },
  clear: () => set({ deferredPrompt: null, offered: false, installed: false }),
}));
