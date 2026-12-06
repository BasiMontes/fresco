import type { BeforeInstallPromptEvent } from './install-store';
import { beforeEach, describe, expect, mock, test } from 'bun:test';
import { useInstallStore } from './install-store';

// FRESCO-1388: the browser's install offer, held until the tour or Configuración asks for it.

function fakeOffer(prompt = mock(async () => {})) {
  return { event: { prompt } as unknown as BeforeInstallPromptEvent, prompt };
}

beforeEach(() => {
  useInstallStore.getState().clear();
});

describe('useInstallStore', () => {
  test('an offer is held until it is used', () => {
    const { event } = fakeOffer();

    useInstallStore.getState().receiveOffer(event);

    expect(useInstallStore.getState().deferredPrompt).toBe(event);
  });

  test('asking to install opens the browser dialog once and uses the offer up', async () => {
    const { event, prompt } = fakeOffer();
    useInstallStore.getState().receiveOffer(event);

    await useInstallStore.getState().promptInstall();
    await useInstallStore.getState().promptInstall();

    expect(prompt).toHaveBeenCalledTimes(1);
    expect(useInstallStore.getState().deferredPrompt).toBeNull();
  });

  test('a new offer after a used one can open the dialog again', async () => {
    const first = fakeOffer();
    const second = fakeOffer();
    useInstallStore.getState().receiveOffer(first.event);
    await useInstallStore.getState().promptInstall();

    useInstallStore.getState().receiveOffer(second.event);
    await useInstallStore.getState().promptInstall();

    expect(first.prompt).toHaveBeenCalledTimes(1);
    expect(second.prompt).toHaveBeenCalledTimes(1);
  });

  test('a dialog that fails to open changes nothing for the person', async () => {
    const { event } = fakeOffer(mock(async () => { throw new Error('already used'); }));
    useInstallStore.getState().receiveOffer(event);

    await expect(useInstallStore.getState().promptInstall()).resolves.toBeUndefined();
  });

  test('without an offer, asking to install does nothing', async () => {
    await useInstallStore.getState().promptInstall();

    expect(useInstallStore.getState().deferredPrompt).toBeNull();
  });

  test('a reported install drops the offer', () => {
    useInstallStore.getState().receiveOffer(fakeOffer().event);

    useInstallStore.getState().markInstalled();

    expect(useInstallStore.getState().installed).toBe(true);
    expect(useInstallStore.getState().deferredPrompt).toBeNull();
  });
});
