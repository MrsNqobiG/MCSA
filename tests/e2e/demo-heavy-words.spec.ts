import { test, expect, type Page, type Browser } from '@playwright/test';
import fs from 'node:fs';
import pg from 'pg';
import AxeBuilder from '@axe-core/playwright';

/** G46: heavy words bring the way to help, and it stays after he presses Send. On this branch these pages really send, so each
 *  test also checks that his words went: the offer never stands in their way. */
const HEAVY = `Synthetic test: ${JSON.parse(fs.readFileSync('config/lexicon.v1.json', 'utf8')).categories.distress.en[0]}`;
const help = (page: Page) => page.getByRole('complementary', { name: 'Help is available' }).getByRole('link');
test.use({ viewport: { width: 320, height: 640 } });
async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage(), handle = 'hw_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
  return { page, handle, ctx };
}
test.beforeEach(async ({ request }) => { test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN'); });

test('wins: his win is on the wall, and so is the way to help; a reload clears it', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), words = `${HEAVY} ${a.handle}`;
  await a.page.goto('/wins/new');
  await a.page.getByLabel('Your win').fill('All good here.');
  await expect(help(a.page)).toHaveCount(0);
  await a.page.getByLabel('Your win').fill(words);
  await expect(help(a.page)).toHaveAttribute('href', '/help');
  await a.page.getByRole('button', { name: 'Steady habits' }).click();
  await a.page.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(a.page).toHaveURL(/\/wins$/);
  await expect(a.page.locator('[data-win]', { hasText: words })).toBeVisible();
  await expect(help(a.page)).toHaveAttribute('href', '/help');
  expect((await new AxeBuilder({ page: a.page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target} ${v.nodes[0]?.any[0]?.message}`)).toEqual([]);
  expect(await a.page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage), history.state]))).not.toMatch(/heavy|carr/i); // never kept on the phone
  await a.page.reload();
  await expect(a.page.locator('main[data-state="ok"]')).toBeVisible();
  await expect(help(a.page)).toHaveCount(0);
  await a.ctx.close();
});

test('shoutout: the offer goes with him to the next page', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  // he can only thank a man he knows: no page pairs them yet, so it is written here (as in walls.spec.ts)
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [b.handle, a.handle]); } finally { await db.end(); }
  await a.page.goto('/shoutouts/new');
  await a.page.getByRole('button', { name: b.handle }).click();
  await a.page.getByLabel('Your shoutout').fill(HEAVY);
  await expect(help(a.page)).toHaveAttribute('href', '/help');
  await a.page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(a.page).toHaveURL(/\/shoutouts$/);
  await expect(help(a.page)).toHaveAttribute('href', '/help');
  await a.ctx.close(); await b.ctx.close();
});

test('pass it down: a question, then an answer: both go, and the offer stays by each', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!), words = `${HEAVY} ${a.handle}`;
  await a.page.goto('/pass-it-down');
  await a.page.getByLabel('Ask: how did you').fill(words);
  await a.page.getByRole('button', { name: 'Post question' }).click();
  await expect(a.page.locator('[data-question]', { hasText: words })).toBeVisible();
  await expect(a.page.getByLabel('Ask: how did you')).toHaveValue('');
  await expect(help(a.page)).toHaveAttribute('href', '/help');
  await expect(a.page.getByRole('complementary', { name: 'Help is available' })).not.toContainText('You can still post them'); // they went
  await b.page.goto('/pass-it-down');
  const q = b.page.locator('[data-question]', { hasText: words });
  await q.locator('[data-action="n97.answer"]').click();
  await q.locator('textarea').fill(HEAVY);
  await q.getByRole('button', { name: 'Post answer' }).click();
  await expect(q).toContainText(HEAVY);
  await expect(help(b.page)).toHaveAttribute('href', '/help');
  await a.ctx.close(); await b.ctx.close();
});
