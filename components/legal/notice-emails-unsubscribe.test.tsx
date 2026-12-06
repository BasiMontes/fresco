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

  test('the result takes the focus the button had, so it is announced and focus is not lost', async () => {
    unsubscribeSpy.mockResolvedValue('done');
    const user = setupUser();
    renderWithProviders(<NoticeEmailsUnsubscribe token="tok" />);

    await user.click(screen.getByTestId('notice_emails_unsubscribe_button'));

    expect(await screen.findByTestId('notice_emails_unsubscribe_done')).toHaveFocus();
  });

  test('a second press while the first is on its way sends nothing more', async () => {
    let answer: (value: 'done') => void = () => {};
    unsubscribeSpy.mockImplementation(async () => new Promise((resolve) => {
      answer = resolve;
    }));
    const user = setupUser();
    renderWithProviders(<NoticeEmailsUnsubscribe token="tok" />);

    await user.click(screen.getByTestId('notice_emails_unsubscribe_button'));
    await user.click(screen.getByTestId('notice_emails_unsubscribe_button'));
    answer('done');

    expect(await screen.findByTestId('notice_emails_unsubscribe_done')).toBeInTheDocument();
    expect(unsubscribeSpy).toHaveBeenCalledTimes(1);
  });

  test('too many attempts says to wait instead of retrying right away', async () => {
    unsubscribeSpy.mockResolvedValue('too-many');
    const user = setupUser();
    renderWithProviders(<NoticeEmailsUnsubscribe token="tok" />);

    await user.click(screen.getByTestId('notice_emails_unsubscribe_button'));

    expect(await screen.findByTestId('notice_emails_unsubscribe_error')).toHaveTextContent('Demasiados intentos. Inténtalo de nuevo más tarde.');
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
