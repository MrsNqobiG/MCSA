import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';

/**
 * M3.6/M3.7 through the real screens: a member finds a VERIFIED expert on A22, opens A23, books a
 * slot on A24; the expert confirms on the native claim view; the member sees "confirmed". The
 * expert also flips the on-call switch. Needs the database and SEED_MOD_PASSPHRASE (CI).
 */
test('a member books a verified expert; the expert confirms and goes on call', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');

  // a verified, MFA-enrolled expert in its own context
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  const expertHandle = await signInAsSyntheticExpert(ex);
  expect(expertHandle).toBeTruthy();

  // the member
  const member = 'bk_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, member)).toBe(200);
  await page.goto('/?screen=experts');
  const card = page.locator('[data-screen-label="A22 Find an expert"] button', { hasText: expertHandle as string });
  await expect(card).toBeVisible({ timeout: 10000 });
  await card.click();
  await expect(page.locator('[data-screen-label="A23 Expert profile"]')).toContainText(expertHandle as string);
  await expect(page.locator('[data-screen-label="A23 Expert profile"]')).not.toContainText(/HPCSA|SYNTHETIC 0000/); // never the registration
  await page.getByRole('button', { name: 'Book a session' }).click();
  await page.getByRole('button', { name: 'Text' }).click();
  // L611: the days are the expert's real next five days (the design's 'Mon 15 … Fri 19' were sample dates); the fourth is booked
  const dayBtn = page.locator('[data-action="bd.pick"]').nth(3);
  await expect(dayBtn).toBeVisible(); // L1003: since L967 there is no day at all until his calendar is there
  const shownDay = (await dayBtn.locator('span').allInnerTexts()).map((t) => t.trim()).join(' '); // weekday, then the date
  expect(shownDay).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2}$/);
  await dayBtn.click();
  await page.getByRole('button', { name: '10:00' }).click();
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Confirm session' }).click();
  expect((await sent).status()).toBe(200);
  const mine = await (await page.request.get('/api/bookings')).json();
  expect(mine.bookings[0]).toMatchObject({ expertHandle, mode: 'Text', day: shownDay, time: '10:00', status: 'requested' }); // the day he saw is the day booked

  // the expert confirms on the native claim view, and switches on call
  await ex.goto('/expert');
  const row = ex.locator('li.booking', { hasText: member });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /^Confirm/ }).click();
  await expect(ex.getByRole('status').first()).toContainText(/confirmed/i);
  await ex.locator('form.oncall button').click();
  await expect(ex.locator('form.oncall')).toContainText(/On call/);
  const state = await (await ex.request.get('/api/expert/oncall')).json();
  expect(state.onCall).toMatchObject({ active: true });
  await exCtx.close();

  const after = await (await page.request.get('/api/bookings')).json();
  expect(after.bookings[0].status).toBe('confirmed');
});
