import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { submitForm } from './targets';
import cfg from '../../config/net.v0.json' with { type: 'json' };

/** N15 to N18, HP-16 to HP-18 at 320 px, axe clean. Synthetic names only. The Net ships closed, so what is stored is put there by the test;
 * the invite and call forms themselves are covered in tests/tier1/net.test.ts, not here. */
async function fits(page: Page, what: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${what}: no sideways scroll`).toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}
const join = (page: Page, handle: string) => page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'net spec passphrase', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).ok, handle);

test('signed out and closed: the numbers are there, with nothing to send', async ({ page }) => {
  test.skip(cfg.on, 'the Net is switched on: the closed pages are not what ships');
  for (const [url, code] of [['/net', 'N15'], ['/net/call', 'N17, HP-17']]) {
    await page.goto(url);
    await expect(page.locator('main a[href^="tel:"]').first()).toBeVisible();
    await expect(page.locator('main form')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Sign in to/ })).toBeVisible();
    await fits(page, code);
  }
  await page.goto('/net/invite');
  await expect(page.locator('main form')).toHaveCount(0);
  await fits(page, 'HP-16');
});

test('his Net, an ask, a call to him, and leaving: each says only what is true', async ({ page, browser }) => {
  test.skip(!process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN');
  const [me, him] = ['net_me' + randomBytes(4).toString('hex'), 'net_him' + randomBytes(4).toString('hex')];
  const other = await browser.newContext(); const p2 = await other.newPage();
  await page.goto('/net'); await p2.goto('/net');
  expect(await join(page, me)).toBe(true); expect(await join(p2, him)).toBe(true);
  await other.close();
  const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await db.connect();
  const call = randomUUID();
  try {
    const id = async (h: string) => (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [h])).rows[0].id;
    const [a, b] = [await id(me), await id(him)];
    await db.query(`INSERT INTO operational.net_members (owner_id, member_id, status, answered_at) VALUES ($1, $2, 'yes', now())`, [b, a]);
    await db.query('INSERT INTO operational.net_members (owner_id, member_id) VALUES ($1, $2)', [a, b]);
    await db.query('INSERT INTO operational.net_calls (id, owner_id, client_ref) VALUES ($1, $2, $3)', [call, b, randomUUID()]);
    await db.query('INSERT INTO operational.net_call_to (call_id, member_id) VALUES ($1, $2)', [call, a]);
  } finally { await db.end(); }

  await page.goto(`/net/call/${call}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${him} asked for support`);
  await expect(page.locator('main a[href^="tel:"]').first()).toBeVisible();
  await fits(page, 'N18');
  await submitForm(page, page.getByRole('button', { name: "I can't right now" }));
  await expect(page.getByRole('status')).toContainText('is not told');

  await page.goto('/net');
  await expect(page.getByText(`${him}: not yet`)).toBeVisible();
  await fits(page, 'N15 with men');
  await page.getByRole('link', { name: `Leave ${him}'s Net` }).click();
  await expect(page.locator('main')).toHaveAttribute('data-screen-code', 'HP-18');
  await fits(page, 'HP-18');
  await submitForm(page, page.getByRole('button', { name: 'Leave' }));
  await expect(page.getByRole('status')).toContainText('Nobody is told');
  await expect(page.getByRole('heading', { name: "Nets you're in" })).toHaveCount(0);
  expect((await page.goto(`/net/call/${call}`))?.status(), 'he left, so the card is gone').toBe(404);
});
