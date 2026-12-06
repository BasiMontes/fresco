'use client';

import type { BeforeInstallPromptEvent } from '@/lib/store/install-store';
import { useEffect } from 'react';
import { useInstallStore } from '@/lib/store/install-store';

/**
 * FRESCO-1388 — catches the browser's install offer for every signed-in user (mounted once, in
 * `app/(app)/layout.tsx`, next to `ServiceWorkerRegistrar`). The offer comes once per page load, so it has
 * to be held until the first-visit tour or Configuración asks for it. Holding it (`preventDefault`) also
 * keeps Chrome's own install bar off the screen: Fresco only offers installation in those two places.
 *
 * Renders nothing.
 */
export function InstallPromptListener() {
  useEffect(() => {
    function onOffer(event: Event) {
      event.preventDefault();
      useInstallStore.getState().receiveOffer(event as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      useInstallStore.getState().markInstalled();
    }

    window.addEventListener('beforeinstallprompt', onOffer);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onOffer);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  return null;
}
