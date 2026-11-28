import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert, submitForm } from './targets';
import { findOpenTicket } from './expert-queue';

/**
 * L127 (worklist #7, E-133). The expert's Claim tap on a slow line: the button says what it is doing and cannot be
 * tapped twice; a resubmitted claim tells him the ticket is HIS, never "Another expert claimed this ticket first".
 * Works with JS off (a plain form POST); the server is the real guard (tests/tier1/claim-repeat.test.ts).
 */
test.use({ serviceWorkers: 'block' });

test('a double claim: the button waits with words, and the repeat says the ticket is his', async ({ page, browser }) => {
  const handle = await signInAsSyntheticExpert(page, { enrolCode: true });
  test.skip(!handle, 'NO DATABASE / no staff sign-in — DID NOT RUN');

  // a man asks for help (no account), so there is a ticket to claim
  const anon = await browser.newContext({ serviceWorkers: 'block' });
  const raised = await anon.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: new URL(page.url()).origin } });
  expect(raised.status()).toBeLessThan(300);
  // L322 (quality gate): claim THIS spec's own ticket, found through the queue's pages, never "the first row on page 1",
  // which in a shared queue is another spec's ticket (L320)
  const ticketId = (await raised.json()).ticketId as string;
  await anon.close();
  expect(ticketId).toMatch(/^[0-9a-f-]{36}$/);

  await page.clock.install(); // so the 15-second "never stuck" reset can be run forward
  await page.goto('/expert');
  const form = (await findOpenTicket(page, ticketId)).locator('form[action="?/claim"]');
  const button = form.getByRole('button', { name: /^Claim/ });

  // a slow line: the tap is held in the page (the real submission blocked) so the waiting state can be seen
  await page.evaluate(() => window.addEventListener('submit', (e) => e.preventDefault(), { capture: true, once: true }));
  await button.click();
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('Claiming…');
  // a second tap, or a script resubmitting the form, sends nothing more
  const resent = await page.evaluate((id) => {
    const f = document.querySelector(`li.ticket form[action="?/claim"] input[name="ticketId"][value="${id}"]`)!.closest('form') as HTMLFormElement;
    const ev = new SubmitEvent('submit', { cancelable: true }); f.dispatchEvent(ev); return !ev.defaultPrevented;
  }, ticketId);
  expect(resent, 'a second submit of a waiting claim goes through').toBe(false);
  await expect(button).toHaveAttribute('aria-busy', 'true'); // the waiting state is announced, not only shown

  // never stuck on a live ticket: a lost POST gives the button back after 15 s ...
  await page.clock.runFor(15_000);
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('Claim');
  // ... and so does coming back to the page from the back/forward cache
  await page.evaluate(() => window.addEventListener('submit', (e) => e.preventDefault(), { capture: true, once: true }));
  await button.click();
  await expect(button).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('Claim');

  // the real claim (fresh page, as after the slow line answers)
  await page.reload();
  await submitForm(page, (await findOpenTicket(page, ticketId)).locator('form[action="?/claim"]').getByRole('button', { name: /^Claim/ }));
  await expect(page.getByRole('status').filter({ hasText: 'Claimed. The ticket is yours' })).toBeVisible();

  // the same claim sent again (a resubmitted form, a second tap that got through on another page)
  const again = page.waitForEvent('load', { timeout: 30_000 });
  await page.evaluate((id) => {
    const f = document.createElement('form'); f.method = 'POST'; f.action = '?/claim';
    const i = document.createElement('input'); i.type = 'hidden'; i.name = 'ticketId'; i.value = id;
    f.append(i); document.body.append(f); f.submit();
  }, ticketId);
  await again;
  await expect(page.getByRole('status').filter({ hasText: 'You already claimed this ticket. It is yours' })).toBeVisible();
  await expect(page.getByText('Another expert claimed this ticket first')).toHaveCount(0);
  await expect(page.locator('li.ticket.mine input[name="ticketId"][value="' + ticketId + '"]').first()).toHaveCount(1);
});
