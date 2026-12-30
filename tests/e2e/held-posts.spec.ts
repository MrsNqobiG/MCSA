import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** F196 (MD-04, MD-07, MJ-09) — a moderator turns a room rule on; a post with a link waits; its author reads that; a person decides. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a room rule makes a link wait; the man is told and can mend it; the moderator lets one through and removes one', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const headers = { origin: baseURL! }, tag = Math.random().toString(36).slice(2, 10), room = 'c-' + randomBytes(5).toString('hex'), name = `Synthetic ${tag}`;
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
  try {
    const me = (await (await page.request.get('/api/me')).json()).handle as string;
    await sql.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by) SELECT $1, $2, 'synthetic', 'open', true, id FROM operational.accounts WHERE handle = $3`, [room, name, me]);
    expect((await c.request.post('/api/auth/signup', { headers, data: { handle: `hp_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    const say = async (body: string) => { const r = await c.request.post('/api/posts', { headers, data: { roomId: room, body } }); expect(r.ok(), await r.text()).toBeTruthy(); return r.json(); };

    // the rule is off until its moderator turns it on
    expect((await say(`before www.example.com ${tag}`)).held).toBeUndefined();
    await page.goto('/moderate?why=e2e');
    const card = page.locator('article.item', { has: page.getByRole('heading', { name, exact: true }) });
    await card.getByLabel('Hold posts with a web link').check(); await card.getByLabel('Hold posts with these phrases').fill(`easy money ${tag}`);
    await card.getByRole('button', { name: `Save what waits in ${name}` }).click();
    await expect(page.getByRole('status')).toContainText('It holds from the next post on');
    await expect(card.getByLabel('Hold posts with a web link')).toBeChecked(); // read back from the server

    const one = await say(`first www.example.com ${tag}`), two = await say(`EASY  money ${tag}`);
    expect([one.held, two.held]).toEqual([true, true]); expect(one.message).toContain('Waiting for a person');
    const his = await c.newPage(); await his.goto('/posts/held');
    const mine = his.locator('main[data-screen-code="MJ-09"]');
    await expect(mine.locator('[data-held]')).toHaveCount(2); await expect(mine).toContainText('It has a web link'); await expect(mine).toContainText('scam phrases'); await clean(his);
    await mine.locator('[data-held="link"] summary').click(); await mine.locator('[data-held="link"] textarea').fill(`second www.example.com ${tag}`);
    await mine.locator('[data-held="link"]').getByRole('button', { name: 'Save my words' }).click(); await expect(mine.getByRole('status')).toContainText('still waits for a person');
    // F260 (X-11): his other phone changed it while this page was open. He is shown those words, and his own stay in the box
    const held = mine.locator('[data-held="link"]'), other = await c.request.patch(`/api/posts/${one.postId}`, { headers, data: { body: `other phone www.example.com ${tag}` } }); expect(other.ok()).toBeTruthy();
    if (!(await held.locator('textarea').isVisible())) await held.locator('summary').click();
    await held.locator('textarea').fill(`third www.example.com ${tag}`); await held.getByRole('button', { name: 'Save my words' }).click();
    await expect(mine.getByRole('alert')).toContainText('maybe on your other phone'); await expect(held.locator('blockquote')).toContainText('other phone'); await expect(held.locator('textarea')).toHaveValue(`third www.example.com ${tag}`);
    await held.getByRole('button', { name: 'Save my words' }).click(); await expect(mine.getByRole('status')).toContainText('still waits for a person'); await expect(held.locator('blockquote')).toContainText('third');
    await his.goto(`/firesides/rules?room=${room}`); await expect(his.locator('main')).toContainText('wait for a person'); await clean(his);

    await page.goto('/moderate/held?why=e2e'); const link = page.locator('[data-held="link"]', { hasText: tag }), scam = page.locator('[data-held="scam_word"]', { hasText: tag });
    await expect(link).toContainText(`third www.example.com ${tag}`); await clean(page);
    await link.getByRole('button', { name: /Let it through/ }).click(); await expect(page.getByRole('status')).toContainText('The other men can see it now');
    await scam.locator('summary').click(); await scam.getByRole('button', { name: /Remove it/ }).click(); await expect(page.getByRole('alert')).toContainText('pick a rule');
    await scam.getByLabel('The rule he broke').selectOption('other'); await scam.getByLabel('A line to him').fill('This is an advert.'); await scam.getByRole('button', { name: /Remove it/ }).click();
    await expect(page.getByRole('status')).toContainText('He is told why'); await clean(page);
    expect((await sql.query(`SELECT id::text, hidden FROM operational.posts WHERE id::text = ANY($1)`, [[one.postId, two.postId]])).rows.sort((a, b) => Number(a.hidden) - Number(b.hidden)).map((r) => [r.id, r.hidden])).toEqual([[one.postId, false], [two.postId, true]]);

    await his.goto('/posts/held'); await expect(mine).toContainText('Nothing of yours is waiting.');
    await his.goto('/messages/notices'); await expect(his.locator('[data-notice="removal"]')).toHaveCount(1);
    expect((await c.request.get('/moderate/held?why=me')).status()).toBe(403);
    await page.goto('/moderate/held?ask'); await expect(page).toHaveURL(/\/moderate$/); // no reason given: he is asked for one first
  } finally { await c.close(); await sql.query('DELETE FROM operational.rooms WHERE id = $1', [room]).catch(() => {}); await sql.end(); }
});
