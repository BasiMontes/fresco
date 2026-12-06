/**
 * FRESCO-1388: whether Fresco can be added to the home screen from this browser, and how.
 *
 * - `installed`: Fresco is running from its home screen icon, or the browser reported the install in this visit.
 * - `available`: the browser offered installation (`beforeinstallprompt`), so "Instalar" can open its own dialog.
 * - `ios`: Safari and the other iPhone and iPad browsers have no such dialog; the person adds it from Compartir.
 * - `unsupported`: none of the above, for example Firefox on a desktop.
 */
export type InstallStatus = 'installed' | 'available' | 'ios' | 'unsupported';

/** iPhone and iPad browsers have no install dialog: the tour and Configuración explain the gesture instead. */
export const INSTALL_IOS_STEPS = 'Pulsa Compartir y luego «Añadir a la pantalla de inicio».';

export interface InstallSignals {
  /** The page runs as an installed app (`display-mode: standalone`, or `navigator.standalone` on iOS). */
  standalone: boolean
  /** iPhone, iPad or iPod, including an iPad that reports itself as a Mac. */
  appleMobile: boolean
  /** The browser fired `beforeinstallprompt` at least once in this visit. */
  offered: boolean
  /** The browser fired `appinstalled` in this visit. */
  installed: boolean
}

export function resolveInstallStatus(signals: InstallSignals): InstallStatus {
  if (signals.installed || signals.standalone) { return 'installed'; }
  if (signals.offered) { return 'available'; }
  if (signals.appleMobile) { return 'ios'; }
  return 'unsupported';
}

/** The browser can still install Fresco from this page: by its own dialog, or by the iOS Compartir menu. */
export function canOfferInstall(status: InstallStatus): boolean {
  return status === 'available' || status === 'ios';
}

export function readStandalone(win: Window): boolean {
  const standaloneQuery = win.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
  const iosStandalone = (win.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return standaloneQuery || iosStandalone;
}

export function readAppleMobile(win: Window): boolean {
  const { userAgent, maxTouchPoints } = win.navigator;
  if (/iPhone|iPad|iPod/.test(userAgent)) { return true; }
  // iPadOS 13+ asks for the desktop site by default and reports itself as a Mac; only the touch screen gives it away.
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}
