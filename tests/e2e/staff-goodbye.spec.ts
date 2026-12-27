import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F190 (PR-45, N105, N106) — a professional steps back, changes his mind, steps back again; when the window closes he is thanked. What the sweep does is proven in tests/tier1/staff-step-back.test.ts. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('one tap, undo, one tap again, and the goodbye', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 });
  const ac = await browser.newContext({ ignoreHTTPSErrors: true, baseURL });
  try {
    const expert = await signInAsSyntheticExpert(page); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const a = await ac.newPage(); expect(await signInAsSyntheticAdmin(a)).toBeTruthy();
    await page.goto('/expert/pause'); await page.getByRole('link', { name: 'Step back for good' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Step back from the team'); await clean(page);
    await page.getByRole('button', { name: 'Step back' }).click(); await expect(page.getByRole('status')).toContainText('You stop as professional on'); await clean(page);
    await a.goto('/admin/access'); await expect(a.locator('li', { hasText: expert as string }).first()).toContainText('Steps back on');
    await page.getByRole('button', { name: 'Undo: I stay' }).click(); await expect(page.getByRole('status')).toContainText('You stay.'); await page.reload(); expect((await page.request.get('/expert/bookings')).status()).toBe(200);
    await page.goto('/staff/goodbye'); await page.getByRole('button', { name: 'Step back' }).click(); await expect(page.getByRole('status')).toContainText('You stop as professional on');

    // the window closes: ended here in the database the way the sweep ends it, because the sweep itself runs only every few minutes (its own test: tests/tier1/staff-step-back.test.ts)
    const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), sid = randomBytes(32).toString('base64url'); await db.connect();
    try {
      await db.query(`UPDATE operational.staff_step_backs SET done_at = now() WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [expert]); await db.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE handle = $1`, [expert]);
      await db.query(`INSERT INTO operational.sessions (id, account_id, expires_at) SELECT $1, id, now() + interval '1 hour' FROM operational.accounts WHERE handle = $2`, [sid, expert]);
    } finally { await db.end(); }
    const kept = (await page.context().cookies()).find((c) => c.httpOnly)!; await page.context().addCookies([{ ...kept, value: sid }]);
    await page.goto('/staff/goodbye'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you'); await expect(page.locator('main')).toContainText('You stopped as professional on'); await clean(page);
    // F349 (N105): a letter with the name he types; printed, it stands alone; nothing of it is kept
    const nm = page.getByLabel(/^The name for the letter/), make = page.getByRole('button', { name: 'Make the letter' }); await nm.fill('<b>1</b>'); await make.click(); await expect(page.getByRole('alert')).toContainText('letters only'); await expect(nm).toHaveValue('<b>1</b>');
    await nm.fill('Synthetic Person'); await make.click(); const letter = page.locator('[data-letter]'); await expect(letter).toContainText('To Synthetic Person'); await expect(letter).toContainText('as professional'); await clean(page);
    await page.emulateMedia({ media: 'print' }); await expect(letter).toBeVisible(); await expect(page.getByRole('heading', { level: 1 })).toBeHidden(); await page.emulateMedia({ media: 'screen' }); await page.goto('/staff/goodbye'); await expect(page.locator('main')).not.toContainText('Synthetic Person');
    expect((await page.request.get('/expert/bookings')).status()).toBe(403);
  } finally { await ac.close(); }
});
