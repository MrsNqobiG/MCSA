import { randomBytes } from 'node:crypto';
import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin } from './targets';

/** F15 through the real screens (BM-45, BM-46, AD-17): closed while empty, he asks, an admin answers, he reads the answer. */
test.use({ viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const FUND = '/better-man/brothers-fund';

test('signed out: he is asked to sign in, and the desk is closed to him', async ({ page }) => {
  await page.goto(FUND);
  await expect(page.locator('main')).toContainText('Sign in to ask.');
  await clean(page);
  expect((await page.goto('/admin/fund'))?.status()).toBe(403);
});

test('empty, then money: he asks, an admin says yes, the balance drops, he reads it; a brother is named', async ({ page: a, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  const tag = randomBytes(4).toString('hex'), ha = `fa_${tag}`, hb = `fb_${tag}`, crew = `k-${randomBytes(5).toString('hex')}`;
  try {
    await db.query('DELETE FROM operational.fund_money');
    const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true })).newPage();
    for (const [p, handle] of [[a, ha], [b, hb]] as const) {
      await p.goto('/help');
      expect(await p.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
    }
    await a.goto(FUND);
    await expect(a.locator('main')).toContainText('asking is closed');
    await expect(a.getByRole('button', { name: 'Ask privately' })).toHaveCount(0);
    await clean(a);
    expect((await a.goto('/admin/fund'))?.status()).toBe(403); // a member
    await a.goto(FUND);
    for (const act of ['money', 'decide']) {
      expect(await a.evaluate(async (x) => (await fetch(`/admin/fund?/${x}`, { method: 'POST', headers: { accept: 'text/html' }, body: new URLSearchParams({ rand: '500', ref: crypto.randomUUID(), id: crypto.randomUUID(), outcome: 'declined', answer: 'x' }) })).status, act)).toBe(403);
    }

    const ad = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO ADMIN — this test DID NOT RUN');
    await ad.goto('/admin/fund');
    await ad.getByLabel('Add money a sponsor has paid, in whole rands').fill('five hundred');
    await ad.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(ad.getByRole('alert')).toContainText('Nothing changed.');
    await ad.getByLabel('Add money a sponsor has paid, in whole rands').fill('500');
    await ad.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(ad.locator('#desk-said')).toHaveText('Saved. The balance is now R500.');
    await expect(ad.locator('#desk-said')).toBeFocused();

    await a.goto(FUND);
    await a.getByRole('radio', { name: 'A conference or event ticket' }).check();
    await a.getByLabel('Why, in a line or two (optional)').fill('Payday is far.');
    const offer = (of: Locator) => of.getByRole('complementary', { name: 'Help is available' }); // F237
    await expect(offer(a.locator('main'))).toHaveCount(0);
    await a.getByLabel('Why, in a line or two (optional)').fill('Payday is far. Synthetic. I want to kill myself.');
    await expect(offer(a.locator('main'))).toContainText('You can still send them');
    await clean(a);
    await a.getByRole('button', { name: 'Ask privately' }).click();
    await expect(a.locator('#fund-said')).toHaveText('Sent. Only staff can see it.');
    await expect(a.locator('#fund-said')).toBeFocused();
    await expect(offer(a.getByRole('region', { name: 'Ask for yourself' }))).toContainText('A real person is one tap away'); // it stays, though the box is gone
    await clean(a);
    await a.reload();
    await expect(a.getByRole('region', { name: 'For you', exact: true })).toContainText('With staff');

    await ad.goto('/admin/fund');
    const item = ad.locator('li', { hasText: `${ha} asked for himself` });
    await expect(item).toContainText('Payday is far.');
    await clean(ad);
    await item.getByLabel(`What ${ha} should know`).fill('The ticket is yours. Collect it at the door.');
    await item.getByLabel('Cost in whole rands, for a yes').fill('900');
    await item.getByRole('button', { name: 'Fund it' }).click();
    await expect(ad.getByRole('alert')).toContainText('does not have that much');
    await expect(item.getByLabel(`What ${ha} should know`)).toHaveValue('The ticket is yours. Collect it at the door.'); // his words stay
    // more money goes in: the words he typed for the request are still there
    await ad.getByLabel('Add money a sponsor has paid, in whole rands').fill('100');
    await ad.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(ad.locator('.sum')).toHaveText('R600');
    await expect(item.getByLabel(`What ${ha} should know`)).toHaveValue('The ticket is yours. Collect it at the door.');
    // no answer from the server: said as such, and his words stay
    await item.getByLabel('Cost in whole rands, for a yes').fill('400');
    await ad.route('**/admin/fund?/decide', (r) => r.abort());
    await item.getByRole('button', { name: 'Fund it' }).click();
    await expect(ad.getByRole('alert')).toContainText("we can't say if that was saved");
    await ad.unroute('**/admin/fund?/decide');
    await expect(item.getByLabel(`What ${ha} should know`)).toHaveValue('The ticket is yours. Collect it at the door.');
    await item.getByRole('button', { name: 'Fund it' }).click();
    await expect(ad.locator('.sum')).toHaveText('R200');
    await expect(item).toHaveCount(0);

    await a.reload();
    await expect(a.getByRole('region', { name: 'For you', exact: true })).toContainText('Yes from the fund');
    await expect(a.getByRole('region', { name: 'For you', exact: true })).toContainText('Collect it at the door.');

    await db.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Fund crew', '', 'crew', true)`, [crew]);
    await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Fund crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1, 3, 8), '01', 'GH')), 't', 0, 960)`, [crew]);
    await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 't' FROM operational.accounts WHERE handle = ANY($2)`, [crew, [ha, hb]]);
    // F72: on a slow phone he picks, chooses and types before the page's code is here; none of it may be lost when it comes
    let release = () => {};
    const held = new Promise<void>((r) => { release = r; });
    await a.route('**/_app/immutable/**/*.js', async (route) => { await held; await route.continue(); });
    await a.reload({ waitUntil: 'commit' });
    const nom = a.getByRole('region', { name: 'Name a brother' });
    await nom.getByLabel('Which brother?').selectOption(hb);
    await nom.getByRole('radio', { name: 'An optional extra course, once there are any' }).check();
    await nom.getByLabel('Why, in a line or two (optional)').fill('He carries his crew.');
    release();
    await a.waitForLoadState('networkidle'); // the code has come and taken the page over
    await a.unroute('**/_app/immutable/**/*.js');
    await expect(nom.getByLabel('Which brother?')).toHaveValue(hb);
    await expect(nom.getByLabel('Why, in a line or two (optional)')).toHaveValue('He carries his crew.');
    await nom.getByLabel('Why, in a line or two (optional)').fill('He carries his crew. Synthetic. I want to kill myself.');
    await expect(offer(nom)).toContainText('You can still send them');
    await clean(a);
    // two quick taps: sent once, and it says so
    await nom.getByRole('button', { name: 'Nominate privately' }).evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
    await expect(a.locator('#fund-said')).toHaveText('Sent. Only staff can see it.');
    await expect(a.getByRole('region', { name: 'Brothers you named' })).toContainText(hb);
    await expect(offer(nom)).toContainText('A real person is one tap away');
    await a.getByRole('button', { name: `Take it back: your request for ${hb}` }).click();
    await expect(a.locator('#fund-said')).toHaveText('Taken back. The request is deleted.');
    await expect(a.getByRole('region', { name: 'Brothers you named' })).toHaveCount(0);

    // without JavaScript: naming a brother is never filed as his own request
    const plain = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, javaScriptEnabled: false, viewport: { width: 320, height: 640 }, storageState: { cookies: await a.context().cookies(), origins: [] } })).newPage(); // cookies only: Playwright fills localStorage with a script, and Firefox waits for ever on one with JavaScript off
    await plain.goto(FUND);
    const region = plain.getByRole('region', { name: 'Name a brother' });
    await region.getByLabel('Which brother?').selectOption(hb);
    await region.getByRole('radio', { name: 'A conference or event ticket' }).check();
    await region.getByRole('button', { name: 'Nominate privately' }).click();
    await expect(plain.locator('#fund-said')).toHaveText('Sent. Only staff can see it.');
    await expect(plain.getByRole('region', { name: 'Brothers you named' })).toContainText(hb);
    await expect(plain.getByRole('region', { name: 'For you', exact: true })).not.toContainText('With staff');
    await plain.getByRole('button', { name: `Take it back: your request for ${hb}` }).click();
    await expect(plain.locator('#fund-said')).toHaveText('Taken back. The request is deleted.');
  } finally {
    await db.query('DELETE FROM operational.rooms WHERE id = $1', [crew]);
    await db.query('DELETE FROM operational.fund_money');
    await db.end();
  }
});
