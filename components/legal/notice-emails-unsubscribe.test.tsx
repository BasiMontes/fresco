import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as noticeApi from '@/lib/client-api/notice-emails';
import { renderWithProviders, screen, setupUser } from '@/tests/component-render';
import { NoticeEmailsUnsubscribe } from './notice-emails-unsubscribe';

/** FRESCO-1392 — the button behind the "Darme de baja" link: nothing happens until it is pressed, then it says what happened. */

describe('NoticeEmailsUnsubscribe', () => {
  let unsubscribeSpy: ReturnType<typeof spyOn<typeof noticeApi, 'unsubscribeFromNoticeEmails'>>;

  beforeEach(() => {
    unsubscribeSpy = spyOn(noticeApi, 'unsubscribeFromNoticeEmails');
  });

  afterEach(() => {
    unsubscribeSpy.mockRestore();
  });

  test('doing nothing sends nothing: a scanner that only loads the page unsubscribes nobody', () => {
    renderWithProviders(<NoticeEmailsUnsubscribe token="tok" />);
    expect(unsubscribeSpy).not.toHaveBeenCalled();
  });

  test('pressing "Darme de baja" sends the token and confirms it', async () => {
    unsubscribeSpy.mockResolvedValue('done');
    const user = setupUser();
    renderWithProviders(<NoticeEmailsUnsubscribe token="tok" />);

    await user.click(screen.getByTestId('notice_emails_unsubscribe_button'));

    expect(await screen.findByTestId('notice_emails_unsubscribe_done')).toHaveTextContent('Ya no te enviaremos avisos por correo.');
    expect(unsubscribeSpy).toHaveBeenCalledWith('tok');
  });

  test('a token that matches no account says the link is not valid and points to the profile', async () => {
    unsubscribeSpy.mockResolvedValue('invalid');
    const user = setupUser();
    renderWithProviders(<NoticeEmailsUnsubscribe token="tok" />);

    await user.click(screen.getByTestId('notice_emails_unsubscribe_button'));

    expect(await screen.findByTestId('notice_emails_unsubscribe_invalid')).toHaveTextContent('Este enlace no es válido. Puedes desactivar los avisos desde tu perfil.');
  });

  test('a failure keeps the button so the person can try again', async () => {
    unsubscribeSpy.mockResolvedValue('error');
    const user = setupUser();
    renderWithProviders(<NoticeEmailsUnsubscribe token="tok" />);

    await user.click(screen.getByTestId('notice_emails_unsubscribe_button'));

    expect(await screen.findByTestId('notice_emails_unsubscribe_error')).toBeInTheDocument();
    expect(screen.getByTestId('notice_emails_unsubscribe_button')).toBeEnabled();
  });
});
