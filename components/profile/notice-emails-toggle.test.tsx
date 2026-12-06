import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as noticeApi from '@/lib/client-api/notice-emails';
import { NOTICE_EMAILS_TEXT } from '@/lib/legal/notice-emails';
import { renderWithProviders, screen, setupUser, waitFor } from '@/tests/component-render';
import { NoticeEmailsToggle } from './notice-emails-toggle';

/**
 * FRESCO-1392 — the "Avisos por correo" switch of `/profile`. Each change is a consent row, so the switch
 * must show what the server recorded: it flips only on a confirmed save, keeps its state and says why on
 * a failure, and refuses to guess when the state could not be read. Only the client call is replaced.
 */

describe('NoticeEmailsToggle', () => {
  let saveSpy: ReturnType<typeof spyOn<typeof noticeApi, 'saveNoticeEmails'>>;

  beforeEach(() => {
    saveSpy = spyOn(noticeApi, 'saveNoticeEmails');
  });

  afterEach(() => {
    saveSpy.mockRestore();
  });

  test('starts off for a person who never switched it on, and shows the text they would accept', () => {
    renderWithProviders(<NoticeEmailsToggle initialEnabled={false} />);

    expect(screen.getByText('Avisos por correo')).toBeInTheDocument();
    expect(screen.getByTestId('notice_emails_switch')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('notice_emails_description')).toHaveTextContent(NOTICE_EMAILS_TEXT);
    expect(screen.getByTestId('notice_emails_switch')).toHaveAccessibleDescription(NOTICE_EMAILS_TEXT);
  });

  test('switching on saves it and shows the state the server recorded', async () => {
    saveSpy.mockResolvedValue({ ok: true, enabled: true });
    const user = setupUser();
    renderWithProviders(<NoticeEmailsToggle initialEnabled={false} />);

    await user.click(screen.getByTestId('notice_emails_switch'));

    await waitFor(() => expect(screen.getByTestId('notice_emails_switch')).toHaveAttribute('aria-checked', 'true'));
    expect(saveSpy).toHaveBeenCalledWith(true);
  });

  test('switching off saves the withdrawal', async () => {
    saveSpy.mockResolvedValue({ ok: true, enabled: false });
    const user = setupUser();
    renderWithProviders(<NoticeEmailsToggle initialEnabled />);

    await user.click(screen.getByTestId('notice_emails_switch'));

    await waitFor(() => expect(screen.getByTestId('notice_emails_switch')).toHaveAttribute('aria-checked', 'false'));
    expect(saveSpy).toHaveBeenCalledWith(false);
  });

  test('a failed save keeps the switch where it was and shows the reason', async () => {
    saveSpy.mockResolvedValue({ ok: false, error: 'Has cambiado esta opción muchas veces hoy. Inténtalo mañana.' });
    const user = setupUser();
    renderWithProviders(<NoticeEmailsToggle initialEnabled={false} />);

    await user.click(screen.getByTestId('notice_emails_switch'));

    expect(await screen.findByTestId('notice_emails_error_message')).toHaveTextContent('Inténtalo mañana');
    expect(screen.getByTestId('notice_emails_switch')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('notice_emails_switch')).toBeEnabled();
  });

  test('a second press while the first is saving sends nothing, and the switch keeps keyboard focus', async () => {
    let answer: (value: noticeApi.SaveNoticeEmailsResult) => void = () => {};
    saveSpy.mockImplementation(async () => new Promise((resolve) => { answer = resolve; }));
    const user = setupUser();
    renderWithProviders(<NoticeEmailsToggle initialEnabled={false} />);

    await user.click(screen.getByTestId('notice_emails_switch'));
    await user.click(screen.getByTestId('notice_emails_switch'));
    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('notice_emails_switch')).toHaveFocus();

    answer({ ok: true, enabled: true });
    await waitFor(() => expect(screen.getByTestId('notice_emails_switch')).toHaveAttribute('aria-checked', 'true'));
  });

  test('an unreadable state is not shown as on or off: the switch is disabled and says so', async () => {
    const user = setupUser();
    renderWithProviders(<NoticeEmailsToggle initialEnabled={null} />);

    expect(screen.getByTestId('notice_emails_switch')).toBeDisabled();
    expect(screen.getByTestId('notice_emails_description')).toHaveTextContent('No hemos podido cargar esta opción');
    expect(screen.getByTestId('notice_emails_switch')).toHaveAccessibleDescription(/No hemos podido cargar esta opción/);
    await user.click(screen.getByTestId('notice_emails_switch'));
    expect(saveSpy).not.toHaveBeenCalled();
  });
});
