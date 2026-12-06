import { describe, expect, test } from 'bun:test';
import { canOfferInstall, readAppleMobile, readStandalone, resolveInstallStatus } from './install-status';

// FRESCO-1388: how this browser can add Fresco to the home screen decides whether the tour gets its install
// stop and what the Configuración row says.

const NONE = { standalone: false, appleMobile: false, offered: false, installed: false };

function fakeWindow({ userAgent = '', maxTouchPoints = 0, standaloneQuery = false, iosStandalone }: {
  userAgent?: string
  maxTouchPoints?: number
  standaloneQuery?: boolean
  iosStandalone?: boolean
}) {
  return {
    matchMedia: (query: string) => ({ matches: query === '(display-mode: standalone)' && standaloneQuery }),
    navigator: { userAgent, maxTouchPoints, standalone: iosStandalone },
  } as unknown as Window;
}

describe('resolveInstallStatus', () => {
  test('running from the home screen icon is installed, whatever else the browser says', () => {
    expect(resolveInstallStatus({ ...NONE, standalone: true, offered: true, appleMobile: true })).toBe('installed');
  });

  test('an install reported in this visit is installed', () => {
    expect(resolveInstallStatus({ ...NONE, installed: true, offered: true })).toBe('installed');
  });

  test('a browser that offered installation is available', () => {
    expect(resolveInstallStatus({ ...NONE, offered: true })).toBe('available');
  });

  test('an iPhone or iPad without the app is ios', () => {
    expect(resolveInstallStatus({ ...NONE, appleMobile: true })).toBe('ios');
  });

  test('anything else is unsupported', () => {
    expect(resolveInstallStatus(NONE)).toBe('unsupported');
  });
});

describe('canOfferInstall', () => {
  test('only a browser that can still install Fresco gets the offer', () => {
    expect(canOfferInstall('available')).toBe(true);
    expect(canOfferInstall('ios')).toBe(true);
    expect(canOfferInstall('installed')).toBe(false);
    expect(canOfferInstall('unsupported')).toBe(false);
  });
});

describe('readStandalone', () => {
  test('the standalone display mode means Fresco runs as an app', () => {
    expect(readStandalone(fakeWindow({ standaloneQuery: true }))).toBe(true);
  });

  test('iOS reports a home screen launch through navigator.standalone', () => {
    expect(readStandalone(fakeWindow({ iosStandalone: true }))).toBe(true);
  });

  test('a browser tab is not standalone', () => {
    expect(readStandalone(fakeWindow({}))).toBe(false);
  });
});

describe('readAppleMobile', () => {
  test('an iPhone is an Apple mobile device', () => {
    expect(readAppleMobile(fakeWindow({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' }))).toBe(true);
  });

  test('an iPad asking for the desktop site gives itself away by its touch screen', () => {
    expect(readAppleMobile(fakeWindow({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', maxTouchPoints: 5 }))).toBe(true);
  });

  test('a Mac and an Android phone are not', () => {
    expect(readAppleMobile(fakeWindow({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', maxTouchPoints: 0 }))).toBe(false);
    expect(readAppleMobile(fakeWindow({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36', maxTouchPoints: 5 }))).toBe(false);
  });
});
