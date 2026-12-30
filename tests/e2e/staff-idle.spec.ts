import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsDemoModerator, signInAsSyntheticExpert } from './targets';

/** X-12 (L1156): the warning, "Stay signed in", what is left on the screen afterwards, and who never sees any of it. The limits themselves
 *  are in tests/tier1/staff-idle.test.ts; here the sign-in is made old in the database, so nothing waits 15 minutes. */
test.use({ viewport: { width: 320, height: 640 } });
async function sql(text: string, args: unknown[]) {
  const { default: pg } = await import('pg'); const c = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await c.connect();
  try { return (await c.query(text, args)).rows; } finally { await c.end(); }
}
const session = async (page: Page) => (await page.context().cookies()).find((c) => c.name === 'mcsa_session')!.value;
const quiet = async (page: Page, minutes: number) => { await sql('UPDATE operational.sessions SET seen_at = now() - make_interval(secs => $2) WHERE id = $1', [await session(page), minutes * 60]); };
const seenAgo = async (page: Page) => Number((await sql('SELECT extract(epoch FROM now() - seen_at) AS q FROM operational.sessions WHERE id = $1', [await session(page)]))[0].q);
/** the phone wakes up: the page asks the server how long is left */
const wake = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const bar = (page: Page) => page.locator('#staff-idle');

test('a moderator is warned, stays, and is signed out when nobody answers; help stays open', async ({ page, browser }) => {
  test.slow();
  test.skip(!(await signInAsDemoModerator(page, { fresh: true })), 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/moderate/decisions'); await quiet(page, 59); await wake(page);
  await expect(bar(page)).toContainText('Are you still there?');
  expect(await page.evaluate(() => document.activeElement === document.body), 'the warning took the focus').toBe(true);
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  await expect(bar(page)).toHaveCount(1);
  for (const dark of [false, true]) {
    await page.evaluate((d) => { if (d) document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme'); }, dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/idle-${dark ? 'dark' : 'light'}.png` });
  }
  await bar(page).getByRole('button', { name: 'Stay signed in' }).click(); await expect(bar(page)).toHaveCount(0); expect(await seenAgo(page)).toBeLessThan(20);

  await quiet(page, 61); await wake(page); await page.waitForURL('**/session-expired?next=%2Fmoderate%2Fdecisions'); // the page they left is off the screen
  await expect(page.locator('main')).toContainText('Nobody used this page for a while'); await expect(page.getByRole('link', { name: 'Sign in again' })).toHaveAttribute('href', '/signin?next=%2Fmoderate%2Fdecisions');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/idle-ended.png' });
  expect((await page.request.get('/help')).status()).toBe(200); expect((await page.request.get('/moderate/decisions', { headers: { accept: 'application/json' }, maxRedirects: 0 })).status()).toBe(403);
  // the same with no scripts: the next page they open says so
  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await page.context().cookies(), origins: [] } })).newPage();
  await off.goto('/moderate/decisions'); await expect(off).toHaveURL(/session-expired\?next=%2Fmoderate%2Fdecisions/); await off.goto('/help'); await expect(off).toHaveURL(/\/help$/);
});

test('a professional on call is never signed out for it; off call the limit is back', async ({ page }) => {
  test.slow();
  const handle = await signInAsSyntheticExpert(page); test.skip(!handle, 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const call = (on: boolean) => sql(`INSERT INTO operational.on_call (account_id, is_backup, active) SELECT account_id, false, $2 FROM operational.sessions WHERE id = $1 ON CONFLICT (account_id) DO UPDATE SET active = EXCLUDED.active`, [session_, on]);
  const session_ = await session(page);
  await call(true); await quiet(page, 300); await page.goto('/expert'); await expect(page).toHaveURL(/\/expert$/); expect(await page.content()).not.toContain('staff-idle.js');
  await call(false); await page.goto('/expert'); expect(await page.content()).toContain('staff-idle.js');
  await quiet(page, 13.5); await wake(page); await expect(bar(page)).toBeVisible();
  await call(true); await wake(page); await expect(bar(page)).toHaveCount(0); // went on call in another tab
  await call(false); await quiet(page, 16); await page.goto('/expert'); await expect(page).toHaveURL(/session-expired\?next=%2Fexpert/);
});

test('a member\'s pages never carry it', async ({ request }) => { for (const p of ['/', '/help', '/signin']) expect(await (await request.get(p)).text(), p).not.toContain('staff-idle.js'); });
