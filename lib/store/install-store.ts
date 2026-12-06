import { create } from 'zustand';

/** Chromium's install offer. Not in the DOM typings: only Chromium browsers fire it. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
}

interface InstallState {
  /** The offer held until the person asks for it. `null` before it arrives and once it has been used. */
  deferredPrompt: BeforeInstallPromptEvent | null
  /** The browser reported the install in this visit. */
  installed: boolean
  receiveOffer: (event: BeforeInstallPromptEvent) => void
  markInstalled: () => void
  promptInstall: () => Promise<void>
  clear: () => void
}

/**
 * FRESCO-1388: the browser's install offer, caught by `InstallPromptListener` in the root layout and used by
 * the last stop of the first-visit tour and by the Configuración row. A store because the offer arrives once
 * per page load, often on a page before either of them is on screen.
 *
 * An offer opens its dialog once. After that the button goes away until the browser sends a new offer, so it
 * never stays on screen doing nothing.
 */
export const useInstallStore = create<InstallState>((set, get) => ({
  deferredPrompt: null,
  installed: false,
  receiveOffer: event => set({ deferredPrompt: event }),
  markInstalled: () => set({ deferredPrompt: null, installed: true }),
  promptInstall: async () => {
    const event = get().deferredPrompt;
    if (!event) { return; }
    set({ deferredPrompt: null });
    // An offer can only open its dialog once; a failure here (already used, no user gesture) changes nothing.
    await event.prompt().catch(() => undefined);
  },
  clear: () => set({ deferredPrompt: null, installed: false }),
}));
