'use client';

import type { InstallStatus } from '@/lib/pwa/install-status';
import { useSyncExternalStore } from 'react';
import { readAppleMobile, readStandalone, resolveInstallStatus } from '@/lib/pwa/install-status';
import { useInstallStore } from '@/lib/store/install-store';

function subscribeNever() {
  return () => {};
}

/**
 * FRESCO-1388: how this browser can install Fresco (`lib/pwa/install-status.ts`). The server render and
 * hydration say `unsupported`, since the device is not known yet; the real value follows right after.
 */
export function useInstallStatus(): InstallStatus {
  const offered = useInstallStore(state => state.offered);
  const installed = useInstallStore(state => state.installed);
  const standalone = useSyncExternalStore(subscribeNever, () => readStandalone(window), () => false);
  const appleMobile = useSyncExternalStore(subscribeNever, () => readAppleMobile(window), () => false);

  return resolveInstallStatus({ standalone, appleMobile, offered, installed });
}
