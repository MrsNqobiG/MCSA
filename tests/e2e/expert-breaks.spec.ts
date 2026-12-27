import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticExpert } from './targets';

/** F209 (PR-43) — a professional sees his own day, takes a break and comes back; the server has it, and he stays on call. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('his day, a break that keeps him on call, and back', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 });
  const me = await signInAsSyntheticExpert(page); test.skip(!me, 'no synthetic professional — this test DID NOT RUN');
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' });
  const row = async () => (await sql.query(`SELECT EXISTS (SELECT 1 FROM operational.expert_pauses z WHERE z.account_id = a.id) AS paused, (SELECT o.active FROM operational.on_call o WHERE o.account_id = a.id) AS on_call FROM operational.accounts a WHERE a.handle = $1`, [me])).rows[0];
  try {
    await sql.query(`INSERT INTO operational.on_call (account_id, active) SELECT id, true FROM operational.accounts WHERE handle = $1 ON CONFLICT (account_id) DO UPDATE SET active = true`, [me]);
    await page.goto('/expert'); await page.getByRole('link', { name: 'Your day, and a break' }).click();
    const main = page.locator('main[data-screen-code="PR-43"]');
    await expect(main).toContainText('Posts reviewed'); await expect(main).toContainText('A break does not take you off call.'); await expect(main).toContainText('after 8 hours on call or 10 posts reviewed in a day'); await expect(main).not.toContainText('That is a lot for one day'); await clean(page);
    await page.getByRole('button', { name: 'Take a break' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('You are on a break'); await clean(page); expect(await row()).toEqual({ paused: true, on_call: true });
    await page.getByRole('button', { name: "I'm back" }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your day, and a break'); expect(await row()).toEqual({ paused: false, on_call: true });
    expect((await c.request.get('/expert/breaks', { maxRedirects: 0 })).status()).not.toBe(200); // signed out: nothing
  } finally { await c.close(); await sql.end(); }
});
