import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F241 (GM-26) — "Not now" writes nothing; one press asks the team; the coordinator answers and he reads it. Real screens, synthetic men, 320 px. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const };
const clean = async (page: Page) => {
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null))));
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
test('he says not now, then asks, and gets an answer', async ({ browser, baseURL }) => {
  test.setTimeout(150_000); const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`hm_${tag}`, `hg_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), [a, g] = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    const admin = await a.newPage(), p = await g.newPage(); test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(admin)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    for (const handle of [hm, hg]) expect((await g.request.post('/api/auth/signup', { headers: { origin }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy(); // the last one is signed in
    await p.goto('/grootman/heavy'); await expect(p.getByRole('status')).toContainText('This page is for a man who walks with others');
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    const notes = async () => (await db.query('SELECT 1 FROM operational.contact_notes c JOIN operational.accounts a ON a.id = c.account_id WHERE a.handle = $1', [hg])).rowCount;
    await p.goto('/grootman'); await p.getByRole('link', { name: hm }).click(); await p.getByRole('link', { name: 'There is support for you too' }).click(); await expect(p.getByRole('heading', { level: 1 })).toHaveText('That was heavy.'); await clean(p);
    const [yes, no] = [await p.getByRole('button', { name: 'Talk to the team' }).boundingBox(), await p.getByRole('link', { name: 'Not now' }).boundingBox()]; const px = (b: typeof yes) => [Math.round(b!.width), Math.round(b!.height)]; expect(px(no), 'the same size, in whole pixels').toEqual(px(yes));
    await p.getByRole('link', { name: 'Not now' }).click(); await expect(p.locator('main[data-screen-code="N52"]')).toBeVisible(); expect(await notes()).toBe(0);
    await p.goto('/grootman/support'); await p.getByRole('link', { name: 'That was heavy: talk it through' }).click(); await p.getByRole('button', { name: 'Talk to the team' }).click(); await expect(p.getByRole('heading', { level: 1 })).toHaveText('The team knows.'); await clean(p); expect(await notes()).toBe(1);

    await admin.goto('/admin/grootmen/support'); const row = admin.locator(`[data-grootman="${hg}"]`); await expect(row).toContainText('He wrote to you and waits.'); await clean(admin); await row.getByRole('link', { name: 'Answer him' }).click();
    const li = admin.locator('li', { hasText: hg }); await expect(li).toContainText('That was heavy. I want to talk it through.'); await expect(admin.locator('main')).not.toContainText(hm);
    await li.getByRole('textbox').fill('synthetic: tonight at 7?'); await li.getByRole('button').first().click(); await expect(admin.locator('main')).not.toContainText(hg);
    await p.goto('/grootman/heavy'); await expect(p.getByRole('heading', { level: 1 })).toHaveText('That was heavy.'); await p.goto('/settings/contact?about=grootman'); await expect(p.locator('main')).toContainText('synthetic: tonight at 7?');
  } finally { await Promise.all([a.close(), g.close(), db.end()]); }
});
