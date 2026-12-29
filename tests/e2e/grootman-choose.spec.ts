import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin, turn } from './targets';

/** F441 (GM-45) — his grootman is on a break: an admin lets each man choose; one waits, one asks for somebody else. Real screens at 320 px. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const };
const clean = async (page: Page) => {
  await page.waitForLoadState();
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await turn(page, 'light');
};

test('one man waits and one wants somebody else; the admin sees both, and nobody reads why he is away', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const tag = randomBytes(4).toString('hex'), [h1, h2, hg] = [`c1_${tag}`, `c2_${tag}`, `cg_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, baseURL })));
  try {
    for (const [i, handle] of [h1, h2, hg].entries()) expect((await ctxs[i].request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBe(true);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = ANY($1) AND g.handle = $2`, [[h1, h2], hg]);
    const [m1, m2] = await Promise.all([ctxs[0].newPage(), ctxs[1].newPage()]);
    await m1.goto('/grootman/choose'); await expect(m1.getByRole('status')).toContainText('nothing to choose here now'); await clean(m1);
    await db.query(`INSERT INTO operational.grootman_breaks (grootman_id) SELECT id FROM operational.accounts WHERE handle = $1`, [hg]);

    const boss = await ctxs[2].newPage(); await ctxs[2].clearCookies(); expect(await signInAsSyntheticAdmin(boss)).toBeTruthy(); await boss.goto('/admin/grootmen');
    const row = (h: string) => boss.locator(`li[data-man="${h}"]`); await expect(row(h1)).toContainText('not asked yet'); await clean(boss);
    for (const h of [h1, h2]) { await boss.getByRole('button', { name: `Let him choose: ${h}` }).click(); await expect(boss.getByRole('status').first()).toContainText(`Sent. ${h} can wait`); await expect(row(h)).toContainText('no answer yet'); await expect(row(h).getByRole('button')).toHaveCount(0); }

    await expect.poll(async () => (await db.query(`SELECT count(*)::int AS n FROM operational.notifications n JOIN operational.accounts a ON a.id = n.account_id WHERE a.handle = $1 AND n.why = 'grootChoice'`, [h1])).rows[0].n).toBe(1);
    await m1.goto('/?screen=notifs'); await m1.getByText(`${hg} can't walk with you right now.`).first().click(); await m1.waitForURL(/\/grootman\/choose$/); await expect(m1.locator('main')).toContainText('It is not about you.'); await expect(m1.locator('main')).not.toContainText(/break|report/i); await clean(m1);
    const said = m1.locator('#gc-said'), wait = m1.getByRole('button', { name: "I'll wait for him" });
    await m1.route('**/grootman/choose**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await wait.click(); await expect(said).toContainText("can't say if that was saved"); await m1.unroute('**/grootman/choose**');
    await wait.click(); await expect(said).toHaveText("You said you'll wait for him. The team knows."); await expect(said).toBeFocused(); await expect(wait).toHaveCount(0); await clean(m1);

    await m2.goto('/grootman/ask'); await m2.getByRole('link', { name: 'You can also wait for him' }).click(); await m2.waitForURL(/\/grootman\/choose$/);
    await m2.getByRole('link', { name: "I'd like somebody else" }).click(); await m2.waitForURL(/\/grootman\/ask$/); await expect(m2.locator('main')).toContainText(`you and ${hg} stop walking together now`); await clean(m2);
    await m2.getByRole('button', { name: 'End it and ask for another' }).click(); await expect(m2.getByRole('heading', { level: 1 })).toHaveText('We are looking');

    await boss.reload(); await expect(row(h1)).toContainText('he waits for him'); await expect(row(h2)).toHaveCount(0); await expect(boss.locator(`li[data-ask="${h2}"]`)).toBeVisible(); await clean(boss);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[h1, h2, hg]]); await db.end(); }
});
