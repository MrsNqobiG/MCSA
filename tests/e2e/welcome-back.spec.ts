import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import AxeBuilder from './axe';

/** ON-24 (L1109): a man who comes back on another day is greeted once, and never made to feel he was away. */
test.use({ viewport: { width: 320, height: 760 }, serviceWorkers: 'block' });
const DAY = 'mcsa.day.v1', bar = (page: Page) => page.locator('[data-notice="back"]');
const signUp = async (page: Page, h: string) => {
  await page.goto('/help');
  expect(await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h)).toBe(200);
};
const lastHere = (page: Page, day: string) => page.evaluate(([k, d]) => localStorage.setItem(k, d), [DAY, day]);

test('greeted by name once that day, told something waits, and led to it; a man who joined today is not "back"', async ({ page }) => {
  test.skip(!process.env.PG_URL_OPERATIONAL || !(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const me = 'back_' + Math.random().toString(36).slice(2, 10), db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await signUp(page, me);
  await lastHere(page, 'Mon Dec 01 2025');
  const asked = page.waitForResponse('**/api/me');
  await page.goto('/?screen=home'); await asked;
  await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), DAY), { timeout: 15_000 }).toBe(await page.evaluate(() => new Date().toDateString()));
  await page.waitForTimeout(1500); await expect(bar(page)).toHaveCount(0);

  await db.connect();
  const id = (await db.query(`UPDATE operational.accounts SET created_at = now() - interval '9 days' WHERE handle = $1 RETURNING id`, [me])).rows[0].id;
  await db.query(`INSERT INTO operational.notifications (account_id, kind, text) VALUES ($1, 'Rooms', 'Synthetic: something new')`, [id]);
  await db.end();
  await lastHere(page, 'Mon Dec 01 2025');
  await page.goto('/?screen=home');
  await expect(bar(page)).toContainText(`Welcome back, @${me}. There's something new for you.`, { timeout: 15_000 });
  await expect(bar(page)).not.toContainText(/miss|day|away|while/i);
  expect((await new AxeBuilder({ page }).include('[data-notice="back"]').analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.locator('.phone').getByRole('button', { name: /help/i }).first().click();
  await expect(bar(page)).toBeHidden(); // never over the numbers
  await page.goto('/?screen=home'); await page.waitForTimeout(5000);
  await expect(bar(page)).toHaveCount(0); // once that day

  await lastHere(page, 'Mon Dec 01 2025'); await page.goto('/?screen=home');
  await bar(page).getByRole('link', { name: 'See what' }).click({ timeout: 15_000 });
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'notifs');
});

test('signed out, nobody is greeted', async ({ page }) => {
  await page.goto('/help'); await lastHere(page, 'Mon Dec 01 2025');
  await page.goto('/?screen=home'); await page.waitForTimeout(5000);
  await expect(bar(page)).toHaveCount(0);
});
