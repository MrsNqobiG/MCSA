import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** F255 (MD-04) — a moderator sees his rules as men read them, puts his pins in order, and a man reads both in that order. 320 px, real screens. */
test('rules previewed, pins moved, read by a man in that order', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 });
  const tag = randomBytes(5).toString('hex'), room = 'c-' + tag, name = `Synthetic ${tag}`, db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }); await db.connect();
  try {
    const me = (await (await page.request.get('/api/me')).json()).handle as string; await db.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by) SELECT $1, $2, 'synthetic', 'open', true, id FROM operational.accounts WHERE handle = $3`, [room, name, me]);
    await page.goto('/moderate?why=e2e'); const card = page.locator('article.item', { has: page.getByRole('heading', { name, exact: true }) }), men = card.locator('[data-preview]');
    await card.getByLabel('Rules, one per line').fill('Phones down.\n\nSay it straight.'); await men.locator('summary').click(); await expect(men.getByRole('listitem')).toHaveText(['Phones down.', 'Say it straight.']); await expect(men).toContainText('The house rules always stand under these.');
    await card.getByLabel('Rules, one per line').fill('Say it straight.\nPhones down.\n' + 'x'.repeat(201)); await expect(card).toContainText('It will not save like this.'); await card.getByLabel('Rules, one per line').fill('Say it straight.\nPhones down.'); await expect(card).not.toContainText('It will not save');
    await card.getByRole('button', { name: `Save rules for ${name}` }).click(); await expect(page.getByRole('status')).toContainText('Rules saved.');
    for (const t of ['First thing', 'Second thing']) { await card.getByLabel('Pin a resource: title').fill(t); await card.getByRole('button', { name: `Pin to ${name}` }).click(); await expect(card.getByRole('button', { name: `Unpin "${t}"` })).toBeVisible(); }
    await expect(card.getByRole('button', { name: 'Move "First thing" up' })).toHaveCount(0); await card.getByRole('button', { name: 'Move "Second thing" up' }).click(); await expect(page.getByRole('status')).toContainText('Moved up.'); await expect(card.getByRole('button', { name: 'Move "First thing" up' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect((await c.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: `rp_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    const man = await c.newPage(); await man.goto(`/firesides/rules?room=${room}`); await expect(man.getByRole('region', { name: 'Rules of this Fireside' }).getByRole('listitem')).toHaveText(['Say it straight.', 'Phones down.']); await expect(man.getByRole('region', { name: 'Pinned' }).getByRole('listitem')).toHaveText([/^Second thing/, /^First thing/]);
    await page.goto('/staff/record'); await expect(page.locator('main')).toContainText('You changed the order of the pins in a Fireside');
  } finally { await db.query('DELETE FROM operational.rooms WHERE id = $1', [room]); await db.end(); await c.close(); }
});
