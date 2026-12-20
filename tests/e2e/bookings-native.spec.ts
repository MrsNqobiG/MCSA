import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/**
 * N29 /bookings, HP-26 /bookings/confirmation, HP-28 /bookings/change on the real /api/bookings (reviewed from
 * Gemini batch 02). Signed out: an honest line, help first. With the database: a member's real booking shows on
 * N29, opens on HP-26, and is really cancelled from HP-28 (confirmed by the API). axe + 320 px on each page.
 */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}

test('N29 signed out says so and sends nothing but the read', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`); });
  await page.goto('/bookings');
  await expect(page.locator('main[data-screen-code="N29"]')).toHaveAttribute('data-state', 'signed_out');
  await expect(page.locator('main')).toContainText('Help never needs an account');
  await shell(page, 'N29');
  expect(writes).toEqual([]);
});

test('N29 → HP-26 → HP-28: a real booking is listed, opened and cancelled', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const exCtx = await browser.newContext();
  const expertHandle = await signInAsSyntheticExpert(await exCtx.newPage());
  await exCtx.close();
  expect(expertHandle).toBeTruthy();

  await page.setViewportSize({ width: 320, height: 640 });
  const member = 'bn_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][Math.floor(Math.random() * 6)];
  const time = `${10 + Math.floor(Math.random() * 8)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`;
  const made = await page.evaluate(async ({ h, ex, day, time }) => {
    const su = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
    const bk = await fetch('/api/bookings', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expertHandle: ex, mode: 'Text', day, time }) });
    return { su: su.status, bk: bk.status, body: await bk.json() };
  }, { h: member, ex: expertHandle as string, day, time });
  expect(made.su).toBe(200);
  expect(made.bk, JSON.stringify(made.body)).toBe(200);

  await page.goto('/bookings');
  await expect(page.locator('main[data-screen-code="N29"]')).toHaveAttribute('data-state', 'ok');
  await expect(page.locator('main')).toContainText(expertHandle as string);
  await shell(page, 'N29');

  await page.locator(`a[href="/bookings/confirmation?id=${made.body.id}"]`).click();
  await expect(page.locator('main[data-screen-code="HP-26"]')).toHaveAttribute('data-booking-status', 'requested');
  await shell(page, 'HP-26');

  await page.locator(`a[href="/bookings/change?id=${made.body.id}"]`).first().click();
  await shell(page, 'HP-28');
  await page.locator('main').getByRole('button', { name: 'Cancel session' }).click();
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel session' }).click();
  expect((await sent).status()).toBe(200);
  await expect(page.locator('main')).toContainText('Cancelled. No penalty.');

  const mine = await (await page.request.get('/api/bookings')).json();
  expect(mine.bookings.find((b: { id: string }) => b.id === made.body.id)?.status).toBe('cancelled');
});
