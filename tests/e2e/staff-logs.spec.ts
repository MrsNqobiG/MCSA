import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F425: AD-07 the log says by itself when it was changed; MD-15 a moderator opens what a reply said before. Real screens at 320 px. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test.use({ viewport: { width: 320, height: 640 } });

test('AD-07: the log says when it was last checked, and says it first when it was changed', async ({ page }) => {
  test.setTimeout(90_000); test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/admin/chain'); await page.getByRole('button', { name: 'Check the chain' }).click(); await expect(page.getByRole('status')).toContainText('Intact.');
  await page.goto('/admin/log'); await expect(page.locator('main')).toContainText(/Last checked .+: nothing in it was changed\./); await expect(page.getByRole('alert')).toHaveCount(0);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const id = (await db.query(`INSERT INTO monitor.incidents (opened_at, detector, class, severity, alert_summary) VALUES (now(), 'audit_chain_broken', 'critical', 'high', '{}') RETURNING id`)).rows[0].id;
  try {
    await page.reload(); await expect(page.getByRole('alert')).toContainText('The log was changed, or a line is missing.'); await expect(page.locator('main')).not.toContainText('nothing in it was changed'); await clean(page);
    await page.getByRole('link', { name: 'Open the chain check' }).click(); await expect(page.getByRole('heading', { name: 'Check the audit chain' })).toBeVisible();
  } finally { await db.query('DELETE FROM monitor.incidents WHERE id = $1', [id]); await db.end(); }
});

test('MD-15: a moderator opens the earlier words of a reported reply; its writer sees the read; the other men only see "edited"', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const headers = { origin: baseURL! }, tag = Math.random().toString(36).slice(2, 10);
  const men = await Promise.all(['a', 'b'].map(async (x) => { const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' });
    expect((await c.request.post('/api/auth/signup', { headers, data: { handle: `eh${x}_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); return c; }));
  try {
    const say = async (body: string) => { const r = await men[0].request.post('/api/posts', { headers, data: { roomId: 'father', body } }); expect(r.ok(), await r.text()).toBeTruthy(); return (await r.json()).postId as string; };
    const changed = await say(`synthetic first words ${tag}`), same = await say(`synthetic untouched ${tag}`);
    expect((await men[0].request.patch(`/api/posts/${changed}`, { headers, data: { body: `synthetic second words ${tag}` } })).ok()).toBeTruthy();
    for (const ref of [changed, same]) expect((await men[1].request.post('/api/reports', { headers, data: { kind: 'post', ref, roomId: 'father', reason: `synthetic reason ${tag}` } })).ok()).toBeTruthy();
    const open = async (words: string) => { await page.goto('/moderate?why=e2e%20earlier%20words'); await page.locator('article.item', { hasText: words }).getByRole('link', { name: 'Read it in its thread' }).click(); await expect(page.locator('[data-reported]').first()).toContainText(words); };
    await open(`synthetic second words ${tag}`); await expect(page.locator('main')).toContainText('Edited'); const first = page.getByText(`synthetic first words ${tag}`); await expect(first).toBeHidden();
    await page.getByText('Earlier versions (1)').click(); await expect(first).toBeVisible(); await expect(page.locator('details').filter({ has: first })).toContainText('Until he changed it,'); await clean(page);
    await page.getByRole('link', { name: 'Professionals who ask to read earlier versions' }).click(); await page.waitForURL('**/moderate/edits**');
    await open(`synthetic untouched ${tag}`); await expect(page.locator('main')).toContainText('It was never changed after it was written.');
    const b = await men[1].newPage(); await b.goto(`/posts/${changed}`); await expect(b.locator('body')).toContainText(`synthetic second words ${tag}`); await expect(b.locator('main')).toContainText(/edited/i); await expect(b.locator('body')).not.toContainText(`synthetic first words ${tag}`);
    const a = await men[0].newPage(); await a.goto('/privacy/access'); await expect(a.locator('main')).toContainText('read something of yours, while checking posts and profiles');
  } finally { await Promise.all(men.map((m) => m.close())); }
});
