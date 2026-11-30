import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert, submitForm } from './targets';

/**
 * L391/L394 (gate F4: the expert's close controls had no browser test). A verified expert claims a ticket, cannot close
 * it before first contact (told why), records contact, taps Close: supported, is asked to confirm (it cannot be undone),
 * confirms, and the ticket leaves his list. Works as plain form posts. The server is the real guard
 * (tests/tier1/ticket-close.test.ts).
 */
test.use({ serviceWorkers: 'block' });

test('claim, no close before contact, contact, close with a confirmation step: the ticket leaves his list', async ({ page, browser }) => {
  const handle = await signInAsSyntheticExpert(page, { enrolCode: true });
  test.skip(!handle, 'NO DATABASE / no staff sign-in — DID NOT RUN');
  const anon = await browser.newContext({ serviceWorkers: 'block' });
  expect((await anon.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: new URL(page.url()).origin } })).status()).toBeLessThan(300);
  await anon.close();

  await page.goto('/expert');
  const claim = page.locator('li.ticket form[action="?/claim"]').first();
  const ticketId = await claim.locator('input[name="ticketId"]').inputValue();
  await submitForm(page, claim.getByRole('button', { name: /^Claim/ }));
  await page.goto('/expert');
  const mine = page.locator(`li.ticket.mine:has(input[name="ticketId"][value="${ticketId}"])`);
  await expect(mine).toBeVisible();

  // before first contact: asked to confirm, then refused with the reason
  await submitForm(page, mine.getByRole('button', { name: /^Close: supported/ }));
  await expect(page.getByText(/cannot be undone/)).toBeVisible();
  await submitForm(page, page.getByRole('button', { name: 'Yes, close it' }));
  await expect(page.getByText(/Record first contact before closing/)).toBeVisible();

  await page.goto('/expert');
  await submitForm(page, page.locator(`li.ticket.mine:has(input[name="ticketId"][value="${ticketId}"])`).getByRole('button', { name: /^First contact made/ }));
  await page.goto('/expert');
  const again = page.locator(`li.ticket.mine:has(input[name="ticketId"][value="${ticketId}"])`);
  await submitForm(page, again.getByRole('button', { name: /^Close: supported/ }));
  // the first tap only asks: the ticket is still his
  await expect(page.getByRole('button', { name: 'Yes, close it' })).toBeVisible();
  await expect(again).toBeVisible();
  await submitForm(page, page.getByRole('button', { name: 'Yes, close it' }));
  await expect(page.getByText('Closed. It is no longer in your list or the queue.')).toBeVisible();
  await page.goto('/expert');
  await expect(page.locator(`input[name="ticketId"][value="${ticketId}"]`)).toHaveCount(0);
});
