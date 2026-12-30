import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters } from './made-up';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F404 (X-36, X-37) — a grootman's own choices and what works for him; F403 (N52) — what waits on him shows on his Home, by nobody's name. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
};

test('a grootman says yes and no, makes it work for him, and finds what waits on his Home', async ({ browser, page: admin, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const tag = letters(), [hg, hm, ho] = [`qg_${tag}`, `qm_${tag}`, `qo_${tag}`], db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const ctx = await Promise.all([0, 1, 2].map(() => browser.newContext({ viewport: { width: 320, height: 760 }, ignoreHTTPSErrors: true, serviceWorkers: 'block', reducedMotion: 'reduce', baseURL })));
  try {
    const out = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block', baseURL }); const stranger = await out.newPage(); await stranger.goto('/grootman/choices'); expect(new URL(stranger.url()).pathname).toBe('/signin'); await out.close();
    for (const [i, handle] of [hg, hm, ho].entries()) expect((await ctx[i].request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBe(true);
    const m = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    const [g, , o] = await Promise.all(ctx.map((x) => x.newPage())), rows = async () => (await db.query('SELECT c.yes FROM operational.staff_choices c JOIN operational.accounts a ON a.id = c.account_id WHERE a.handle = $1 AND c.what = \'pilot_contact\' ORDER BY c.id', [hg])).rows.map((r) => r.yes);
    for (const p of ['choices', 'comfort']) { await o.goto(`/grootman/${p}`); await expect(o.getByRole('status')).toContainText("You don't walk with anyone as a grootman now"); await expect(o.getByRole('checkbox')).toHaveCount(0); }

    await g.goto('/grootman'); await g.getByRole('link', { name: 'Your choices' }).click(); await g.waitForURL('**/grootman/choices'); const box = g.getByRole('checkbox', { name: 'Ask me how the pilot is going' }), save = g.getByRole('button', { name: 'Save' }), said = g.locator('.said');
    await expect(box).not.toBeChecked(); await clean(g); await box.check(); await save.click(); await expect(said).toHaveText('Saved.'); await expect(g.locator('main')).toContainText('You said yes on'); await expect(box).toBeChecked(); expect(await rows()).toEqual([true]);
    const me = await signInAsSyntheticAdmin(admin); expect(me, 'the list is for admins').toBeTruthy(); await admin.goto('/admin/pilot'); const mine = admin.locator('li', { hasText: hg }); await expect(mine).toContainText('Grootman');
    await box.uncheck(); await g.route('**/grootman/choices*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await save.click(); await expect(said).toContainText('may not have been saved'); await g.unroute('**/grootman/choices*'); await expect(box).not.toBeChecked(); expect(await rows()).toEqual([true]);
    await save.click(); await expect(said).toHaveText('Saved.'); expect(await rows()).toEqual([true, false]); await admin.goto('/admin/pilot'); await expect(admin.getByRole('heading', { level: 1 })).toBeVisible(); await expect(mine).toHaveCount(0);
    expect((await ctx[0].request.get('/staff/choices')).status(), 'never a staff page').toBe(403);

    await g.getByRole('link', { name: 'Make it work for you' }).click(); await g.waitForURL('**/grootman/comfort'); await clean(g);
    for (const [name, to] of [['Choose your language', '/settings/language'], ['Change how it looks and reads', '/access'], ['Notifications', '/settings/notifications']]) { await g.getByRole('link', { name }).click(); await g.waitForURL(`**${to}`); await expect(g.getByRole('heading', { level: 1 }).first()).toBeVisible(); await g.goto('/grootman/comfort'); }

    await db.query(`INSERT INTO operational.grootman_check_ins (mentorship_id, proposed_by, starts_at, accepted_at) SELECT id, member_id, now() + interval '20 hours', now() FROM operational.mentorship WHERE id = $1`, [m]);
    await g.goto('/?screen=home'); const line = g.locator('#today-list a', { hasText: 'Your time to talk' }); await expect(line).toBeVisible(); await expect(g.locator('.today-card')).not.toContainText(hm); await line.click(); await g.waitForURL(`**/grootman/check-in/${m}`); await expect(g.locator('main')).toContainText(hm);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[hg, hm, ho]]); await db.end(); for (const x of ctx) await x.close(); }
});
