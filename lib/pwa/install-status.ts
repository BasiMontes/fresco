/**
 * FRESCO-1388: whether Fresco can be added to the home screen from this browser, and how.
 *
 * - `installed`: Fresco is running from its home screen icon, or the browser reported the install in this visit.
 * - `available`: the browser holds an install offer (`beforeinstallprompt`), so "Instalar" can open its own dialog.
 * - `ios`: Safari and the other iPhone and iPad browsers have no such dialog; the person adds it from Compartir.
 * - `unsupported`: Firefox on a desktop, which cannot install web apps.
 * - `unknown`: anything else. Chromium sends its offer only after some use of the page (and never when Fresco is
 *   already installed but open in a tab), Safari on a Mac installs from its own menu. Nothing is promised or denied.
 */
export type InstallStatus = 'installed' | 'available' | 'ios' | 'unsupported' | 'unknown';

/** iPhone and iPad browsers have no install dialog: the tour and Configuración explain the gesture instead. */
export const INSTALL_IOS_STEPS = 'Pulsa Compartir y luego «Añadir a la pantalla de inicio».';

export interface InstallSignals {
  /** The page runs as an installed app (`display-mode: standalone`, or `navigator.standalone` on iOS). */
  standalone: boolean
  /** iPhone, iPad or iPod, including an iPad that reports itself as a Mac. */
  appleMobile: boolean
  /** Firefox on a desktop: no way to install a web app. */
  desktopFirefox: boolean
  /** The browser's install offer is held and not used yet. */
  offerHeld: boolean
  /** The browser fired `appinstalled` in this visit. */
  installed: boolean
}

export function resolveInstallStatus(signals: InstallSignals): InstallStatus {
  if (signals.installed || signals.standalone) { return 'installed'; }
  if (signals.offerHeld) { return 'available'; }
  if (signals.appleMobile) { return 'ios'; }
  if (signals.desktopFirefox) { return 'unsupported'; }
  return 'unknown';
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

export function readDesktopFirefox(win: Window): boolean {
  const { userAgent } = win.navigator;
  return /Firefox\//.test(userAgent) && !/Android|Mobile|Tablet/.test(userAgent);
}
