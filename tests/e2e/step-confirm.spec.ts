import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters, madeUpCrew } from './made-up';
import { settled } from './targets';

/** F402 (BM-32, BM-08, N117) through the real screens: a brother co-signs, the man says he did the step, the brother confirms it, and it earns him once. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const };
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
};

test('he says he did the step a brother co-signed; the brother confirms it, and it earns him once', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const origin = baseURL!, tag = letters(), [ha, hb] = [`sa_${tag}`, `sb_${tag}`], db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); let crew = '';
  const ctx = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    for (const [i, handle] of [ha, hb].entries()) expect((await ctx[i].request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } })).ok()).toBe(true);
    expect((await ctx[0].request.patch('/api/man-power', { data: { on: true }, headers: { origin } })).ok()).toBe(true);
    crew = await madeUpCrew(db); await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 't' FROM operational.accounts WHERE handle = ANY($2)`, [crew, [ha, hb]]);
    const [a, b] = await Promise.all(ctx.map((c) => c.newPage()));
    await a.goto('/better-man/plans/new'); await a.getByLabel('Body & fitness').check(); await a.getByLabel('Your goal, in your own words').fill('Walk more'); await a.getByLabel('When…').fill('Sunday comes'); await a.getByLabel('I will…').fill('walk to the shop'); await a.getByRole('button', { name: 'Start', exact: true }).click(); await a.waitForURL(/\/better-man\/plans\/\d+/);
    const plan = a.url().match(/plans\/(\d+)/)![1], answer = `/better-man/plans/cosign/answer?plan=${plan}`;
    await a.goto(`/better-man/plans/cosign/choose?plan=${plan}`); await a.getByRole('radio', { name: hb }).check(); await a.getByRole('checkbox').check(); await a.getByRole('button', { name: 'Send', exact: true }).click(); await expect(a.locator('main')).toContainText(`Sent to ${hb}.`);
    await b.goto('/better-man/tasks/confirm'); await expect(b.getByText('Nothing to confirm right now.')).toBeVisible();
    await b.goto('/cosign'); await b.getByRole('link', { name: /Walk more/ }).click(); await b.getByRole('button', { name: 'Co-sign', exact: true }).click(); await expect(b.locator('main')).toHaveAttribute('data-answer', 'cosigned'); await expect(b.getByRole('button', { name: 'Confirm he did it' })).toHaveCount(0);

    await a.goto(answer); const tell = a.getByRole('button', { name: `Tell ${hb} I did it` }); await expect(tell).toBeVisible(); await clean(a); await tell.click(); await expect(a.locator('main')).toContainText(`You told ${hb} you did it. He hasn't confirmed it yet.`); await expect(tell).toHaveCount(0); await clean(a);
    await b.goto('/better-man/tasks/confirm'); await expect(b.locator('main')).toContainText(`${ha} says he did the step you co-signed.`); await clean(b); await b.getByRole('link', { name: 'Look and confirm: Walk more' }).click(); await b.waitForURL(/\/cosign\/[0-9a-f-]{36}/);
    // the answer is lost on the way: nothing is claimed, and pressing again is safe
    await b.route('**/cosign/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback())); await b.getByRole('button', { name: 'Confirm he did it' }).click(); await expect(b.getByRole('alert')).toContainText("can't say if that went through"); await b.unroute('**/cosign/**');
    await clean(b); await b.getByRole('button', { name: 'Confirm he did it' }).click(); await expect(b.locator('#n117-said')).toContainText('Confirmed. He can see it.'); await expect(b.getByRole('button', { name: 'Confirm he did it' })).toHaveCount(0); await expect(b.locator('main')).not.toContainText('Man Power');

    await a.goto(answer); await expect(a.locator('main')).toContainText(`${hb} confirmed that you did it.`); await clean(a); await a.goto('/profile/man-power'); await expect(a.locator('[data-total]')).toHaveAttribute('data-total', '10');
    await b.goto('/better-man/tasks/confirm'); await expect(b.getByText('Nothing to confirm right now.')).toBeVisible();
    const row = (await db.query('SELECT p.done_told_at, p.done_confirmed_at FROM operational.plan_backers p JOIN operational.accounts o ON o.id = p.owner_id WHERE o.handle = $1', [ha])).rows; expect(row).toHaveLength(1); expect(row[0].done_confirmed_at).not.toBeNull();
  } finally { if (crew) await db.query('DELETE FROM operational.rooms WHERE id = $1', [crew]); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[ha, hb]]); await db.end(); for (const c of ctx) await c.close(); }
});
