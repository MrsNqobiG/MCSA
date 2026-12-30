import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { settled, signInAsSyntheticExpert, turn } from './targets';

/** F445 (ST-18) — a professional asks for a man's name and area; he shares less, says no, or says it feels off. Real screens at 320 px, checked in the database. Synthetic names only. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
test('asked, allowed in part, refused, and "something feels off": the professional sees only what he shared', async ({ page, browser }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(240_000);
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), tag = Math.random().toString(36).slice(2, 9), ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true, serviceWorkers: 'block', reducedMotion: 'reduce', viewport: { width: 320, height: 640 } }), ex = await ctx.newPage(), men = ['a', 'b', 'c'].map((x) => `ka_${tag}${x}`);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const clean = async (p: Page) => { for (const theme of ['light', 'dark'] as const) { await turn(p, theme); await settled(p); expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), p.url()).toBe(true); expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${p.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); } await turn(p, 'light'); };
  const kept = new Map<string, Awaited<ReturnType<ReturnType<Page['context']>['cookies']>>>(); // each man's own sign-in
  const as = async (h: string) => { await page.context().clearCookies(); expect((await page.request.post('/api/auth/signup', { data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).ok()).toBe(true); kept.set(h, await page.context().cookies()); };
  const row = (h: string) => ex.locator('li[data-booking]', { hasText: h }), said = page.locator('main .said');
  const ask = async (h: string) => { await ex.goto('/expert/bookings'); await row(h).getByText('Ask for his name and area').click(); await row(h).getByRole('radio', { name: /^So they know which area/ }).check(); await row(h).getByRole('button', { name: `Ask him: ${h}` }).click(); await expect(ex.locator('main')).toContainText('Asked. He can say yes, share less, or say no.'); };
  const answer = async (h: string) => (await db.query(`SELECT k.answer FROM operational.detail_asks k JOIN operational.accounts m ON m.id = k.member_account_id WHERE m.handle = $1`, [h])).rows.map((r) => r.answer);
  try {
    const pro = await signInAsSyntheticExpert(ex); test.skip(!pro, 'NO VERIFIED PROFESSIONAL — this test DID NOT RUN');
    for (const [i, h] of men.entries()) { await as(h); await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Video', 'Mon', '09:00', now() + make_interval(days => 5, hours => $3, mins => $4), 'confirmed' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2`, [h, pro, i, Math.floor(Math.random() * 50)]); }
    await ex.goto('/expert/bookings'); await row(men[0]).getByText('Ask for his name and area').click(); await clean(ex); for (const h of men) await ask(h); await expect(row(men[0]).locator('[data-asked]')).toContainText("He isn't sharing it now."); await clean(ex);

    const back = async (h: string) => { await page.context().clearCookies(); await page.context().addCookies(kept.get(h)!); await page.goto('/privacy/details'); };
    // he allows less: only his area
    await back(men[0]); const card = page.getByRole('region', { name: `${pro} asks for your name and area` }); await expect(card).toContainText('So they know which area you are in'); await clean(page);
    const sizes = await Promise.all([card.getByRole('link', { name: 'Allow', exact: true }), card.getByRole('button', { name: 'Say no' })].map((x) => x.boundingBox())); expect(sizes[0]!.width).toBeCloseTo(sizes[1]!.width, 0); expect(sizes[0]!.height).toBeCloseTo(sizes[1]!.height, 0);
    await card.getByRole('link', { name: 'Allow less' }).click(); await expect(page.getByRole('radio', { name: 'Only my name' })).toBeChecked(); await page.getByRole('radio', { name: 'Only my area' }).check(); await expect(page.getByLabel('Your real name')).toHaveCount(0); await clean(page);
    await page.getByRole('button', { name: 'Share', exact: true }).click(); await expect(page.getByText('Type your area, or skip.')).toBeVisible(); await page.getByLabel('Your area').fill('Testville'); await page.getByRole('button', { name: 'Share', exact: true }).click(); await expect(page.locator('[data-shared]')).toContainText(`You share what you typed with ${pro}`); expect(await answer(men[0])).toEqual(['shared']);
    await ex.goto('/expert/bookings'); await row(men[0]).getByRole('link', { name: /shared something with you: open it/ }).click(); await ex.getByRole('button', { name: 'Open what he shared' }).click(); await expect(ex.locator('[data-area]')).toHaveText('Testville'); await expect(ex.locator('[data-name]')).toHaveCount(0); await expect(ex.locator('main')).toContainText('He chose not to share his name.'); await clean(ex);

    // he says no: first with no answer from MCSA, then for real
    await back(men[1]); await page.route('**/api/share-details/ask', (r) => r.abort()); await page.getByRole('button', { name: 'Say no' }).click(); await expect(page.locator('main [data-waiting="1"]')).toContainText('your answer about your name and area'); await expect(page.locator('main [data-waiting="1"]')).not.toContainText(String(pro)); await clean(page); await expect(page.locator('[data-ask]')).toHaveCount(1); expect(await answer(men[1])).toEqual([null]);
    await page.unroute('**/api/share-details/ask'); await page.getByRole('button', { name: 'Send what waits' }).click(); await expect(page.locator('[data-ask]')).toHaveCount(0); expect(await answer(men[1])).toEqual(['no']);
    // something feels off: a moderator gets it
    await back(men[2]); await page.getByRole('button', { name: 'Something feels off' }).click(); await page.getByRole('textbox').fill('synthetic: we never spoke about this'); await clean(page); await page.getByRole('button', { name: 'Send it, and share nothing' }).click(); await expect(said).toContainText('A moderator will read it.'); expect(await answer(men[2])).toEqual(['off']);
    expect((await db.query(`SELECT r.reason FROM operational.reports r JOIN operational.accounts m ON m.id = r.reporter_account_id WHERE m.handle = $1`, [men[2]])).rows[0].reason).toContain('synthetic: we never spoke about this');
    // to the professional both look the same
    await ex.goto('/expert/bookings'); const lines = await Promise.all([men[1], men[2]].map(async (h) => (await row(h).locator('[data-asked]').innerText()).replace(/ on .*?\. He/, ' He'))); expect(lines[0]).toBe(lines[1]); for (const h of men.slice(1)) await expect(row(h).getByText('Ask for his name and area')).toHaveCount(0);
  } finally {
    await db.query(`DELETE FROM operational.reports WHERE reporter_account_id IN (SELECT id FROM operational.accounts WHERE handle = ANY($1))`, [men]); await db.query(`DELETE FROM operational.bookings WHERE member_account_id IN (SELECT id FROM operational.accounts WHERE handle = ANY($1))`, [men]); await db.end(); await ctx.close();
  }
});
