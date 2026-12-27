import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F365 (GM-32, GM-29) — a man asks for another grootman; his old grootman opens the notice and reads what changed; and his pay page says what is true. Real screens. */
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null))));
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
test('the notice opens a page with no reason on it; nobody else can read it', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000);
  const tag = randomBytes(4).toString('hex'), names = [`ge_${tag}`, `gm_${tag}`, `gx_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all(names.map(() => browser.newContext({ viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block', reducedMotion: 'reduce', baseURL })));
  try {
    for (const [i, handle] of names.entries()) expect((await ctxs[i].request.post(baseURL + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBeTruthy();
    for (const m of [names[1], names[2]]) await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT x.id, y.id, 'e2e' FROM operational.accounts x, operational.accounts y WHERE x.handle = $1 AND y.handle = $2`, [m, names[0]]);
    const [groot, man, other] = await Promise.all(ctxs.map((c) => c.newPage()));
    await man.goto('/grootman/ask?another'); await man.getByRole('button', { name: 'End it and ask for another' }).click();
    await expect.poll(async () => (await db.query(`SELECT 1 FROM operational.notifications n JOIN operational.accounts a ON a.id = n.account_id WHERE a.handle = $1 AND n.text LIKE '%no longer walk together%'`, [names[0]])).rowCount).toBe(1);
    await groot.goto('/?screen=notifs'); await groot.getByText(`You and ${names[1]} no longer walk together`).first().click();
    await expect(groot.getByRole('heading', { level: 1 })).toHaveText(`You and ${names[1]} no longer walk together`); await expect(groot.locator('main')).toContainText('You walk with one man now.'); await expect(groot.locator('main')).not.toContainText(/reason|because/i); await clean(groot);
    await other.goto(new URL(groot.url()).pathname); await expect(other.getByRole('status')).toContainText('There is nothing here now.'); await expect(other.locator('main')).not.toContainText(names[1]);
    await groot.getByRole('link', { name: 'Your men' }).click(); await groot.getByRole('link', { name: 'Your pay' }).click(); await expect(groot.locator('main')).toContainText('Nothing is paid yet.'); await clean(groot);
    await other.goto('/grootman/pay'); await expect(other.getByRole('status')).toContainText('You don\'t walk with anyone as a grootman now');
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [names]); await db.end(); await Promise.all(ctxs.map((c) => c.close())); }
});
