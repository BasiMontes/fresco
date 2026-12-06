import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { useInstallStore } from '@/lib/store/install-store';
import { act, renderWithProviders } from '@/tests/component-render';
import { InstallPromptListener } from './install-prompt-listener';

// FRESCO-1388: the browser's install offer arrives once per page load and is held for the tour and Configuración.

function dispatchOffer() {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  Object.assign(event, { prompt: mock(async () => {}) });
  act(() => { window.dispatchEvent(event); });
  return event;
}

beforeEach(() => {
  useInstallStore.getState().clear();
});

describe('InstallPromptListener', () => {
  test('holds the offer and keeps the browser\'s own install bar away', () => {
    renderWithProviders(<InstallPromptListener />);

    const event = dispatchOffer();

    expect(useInstallStore.getState().deferredPrompt).toBe(event);
    expect(event.defaultPrevented).toBe(true);
  });

  test('records an install reported by the browser', () => {
    renderWithProviders(<InstallPromptListener />);

    act(() => { window.dispatchEvent(new Event('appinstalled')); });

    expect(useInstallStore.getState().installed).toBe(true);
  });

  test('stops listening once it is gone', () => {
    const { unmount } = renderWithProviders(<InstallPromptListener />);
    unmount();

    dispatchOffer();

    expect(useInstallStore.getState().deferredPrompt).toBeNull();
  });
});
