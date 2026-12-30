import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator, turn } from './targets';

/** F458 (MD-25, MJ-04) — a moderator's role ends: men don't see his name on his Fireside any more, he reads what happened to it, and another moderator takes it over. 320 px, light and dark. */
test('a Fireside whose moderator has gone says so until another one takes it over', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const tag = randomBytes(5).toString('hex'), room = 'c-' + tag, name = `Synthetic ${tag}`, was = `ft_${tag}`, db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' }); await db.connect();
  const clean = async (p: typeof page) => { expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  try {
    expect((await c.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: was, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    // he was a moderator and held it; his role has ended
    await db.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by) SELECT $1, $2, 'synthetic', 'open', true, id FROM operational.accounts WHERE handle = $3`, [room, name, was]);
    await db.query(`INSERT INTO operational.role_removals (account_id, was, reason, removed_by, kind) SELECT id, 'moderator', 'synthetic: left', NULL, 'ended' FROM operational.accounts WHERE handle = $1`, [was]);
    const his = await c.newPage(); await his.goto(`/firesides/rules?room=${room}`); await expect(his.getByText('No moderator holds this Fireside now.')).toBeVisible(); await expect(his.locator('main')).not.toContainText(was); await clean(his);
    await his.goto('/staff/ended'); await expect(his.locator('main')).toContainText('A Fireside or crew you held waits for another moderator'); await expect(his.locator('main')).toContainText('Shifts planned for you came off the plan.'); await clean(his);

    const me = (await (await page.request.get('/api/me')).json()).handle as string;
    await page.goto('/moderate?why=e2e'); const card = page.locator('article.item', { hasText: `${name} has no moderator.` }); await expect(card).toBeVisible(); await clean(page);
    await turn(page, 'dark'); await expect(card).toBeVisible(); await clean(page); await turn(page, 'light');
    await card.getByRole('button', { name: `Take over ${name}` }).click(); await expect(page.getByRole('status')).toContainText('You hold that Fireside now.'); await expect(card).toHaveCount(0);
    await expect(page.locator('article.item', { has: page.getByRole('heading', { name, exact: true }) })).toBeVisible(); // among the rooms he holds
    await page.goto('/staff/record'); await expect(page.locator('main')).toContainText('You took over a Fireside');
    await his.goto(`/firesides/rules?room=${room}`); await expect(his.getByText(`Held by ${me}.`)).toBeVisible();
  } finally { await db.query('DELETE FROM operational.rooms WHERE id = $1', [room]); await db.end(); await c.close(); }
});
