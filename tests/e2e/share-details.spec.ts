import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticExpert, settled, turn } from './targets';

/**
 * F155 — N28 "Share my details with this professional" and ST-18 "Who can see my details" (operator, 25 Dec: "Build it that
 * way"), through the real screens, each step checked in the database. Synthetic names only.
 */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme);
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${page.url()} fits at 320 px`).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await turn(page, 'light');
};
const join = (p: Page, h: string) => p.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', acks: [true, true, true], consents: [false, false, false, false] }) })).status, h);

test('signed out: both pages ask him to sign in, help first, and the professional\'s page is closed', async ({ page }) => {
  for (const path of ['/bookings/details?id=0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b', '/privacy/details']) {
    await page.goto(path);
    await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
    await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
    await expect(page.locator('input')).toHaveCount(0);
    await clean(page);
  }
  expect((await page.goto('/expert/bookings/0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b'))?.status()).toBeGreaterThanOrEqual(400);
});

test('he can skip; he shares; the one professional opens it once it is confirmed; he sees that; he stops and it is gone', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(240_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  const tag = randomBytes(4).toString('hex'), me = `sd_${tag}`, NAME = `Sipho Synthetic ${tag}`, AREA = `Testville ${tag}`;
  const rows = async () => (await db.query(`SELECT details_enc FROM operational.shared_details WHERE member_account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [me])).rows;
  const said = async () => (await db.query(`SELECT granted FROM operational.consent_records WHERE purpose = 'share_details' AND account_id = (SELECT id FROM operational.accounts WHERE handle = $1) ORDER BY id`, [me])).rows.map((r) => r.granted);
  const exCtx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
  try {
    const ex = await exCtx.newPage();
    const pro = await signInAsSyntheticExpert(ex);
    test.skip(!pro, 'NO VERIFIED PROFESSIONAL — this test DID NOT RUN');
    await page.goto('/help'); expect(await join(page, me)).toBe(200);
    const id = (await db.query(
      `INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status)
       SELECT m.id, e.id, 'Video', 'Mon', '09:00', now() + interval '3 days', 'requested' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2 RETURNING id`, [me, pro])).rows[0].id as string;

    // his way in, and Skip: as big as Share, nothing kept, the booking untouched
    await page.goto(`/bookings/confirmation?id=${id}`);
    await page.getByRole('link', { name: 'Share your name and area' }).click();
    const main = page.locator('main[data-screen-code="N28"]'), share = page.getByRole('button', { name: 'Share', exact: true }), skip = page.getByRole('link', { name: 'Skip', exact: true });
    await expect(main).toContainText("What the professional has already read can't be undone.");
    await clean(page);
    const [a, b] = [await share.boundingBox(), await skip.boundingBox()];
    expect(Math.abs(a!.width - b!.width)).toBeLessThan(2);
    expect(Math.abs(a!.height - b!.height)).toBeLessThan(2);
    await page.getByLabel('Your real name').fill(NAME);
    await skip.click();
    await expect(page.locator('main[data-screen-code="HP-26"]')).toHaveAttribute('data-booking-status', 'requested');
    expect([await rows(), await said()]).toEqual([[], []]);

    // an empty box is named; a server that does not answer is said as it is, and his words stay
    await page.goto(`/bookings/details?id=${id}`);
    await expect(page.getByLabel('Your real name')).toHaveValue(''); // nothing was kept on the phone
    await page.getByLabel('Your real name').fill(NAME);
    await share.click();
    await expect(page.getByLabel('Your area')).toBeFocused();
    await expect(main).toContainText('Type your area, or skip.');
    await page.getByLabel('Your area').fill(AREA);
    await page.route('**/api/share-details', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await share.click();
    await expect(page.getByRole('status')).toContainText("we can't say if it was shared");
    await expect(page.getByLabel('Your area')).toHaveValue(AREA);
    await page.unroute('**/api/share-details');
    expect(await rows()).toHaveLength(0);

    await share.click();
    await expect(page.getByRole('status')).toHaveText(`Shared with ${pro}.`);
    await expect(main).toContainText('They can open it once they confirm the booking.');
    await clean(page);
    expect(await rows()).toHaveLength(1);
    expect((await rows())[0].details_enc.toString('latin1')).not.toMatch(/Sipho|Testville/);
    expect(await said()).toEqual([true]);
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/Sipho|Testville/);

    // the professional: not before he confirms; then one deliberate opening
    await ex.goto(`/expert/bookings/${id}`);
    await expect(ex.locator('main')).toContainText('There is nothing you can open here.');
    await ex.goto('/expert');
    await expect(ex.getByRole('link', { name: `${me} shared his name and area: open it` })).toHaveCount(0);
    await ex.getByRole('button', { name: `Confirm ${me}` }).click();
    await ex.getByRole('link', { name: `${me} shared his name and area: open it` }).click();
    await expect(ex.locator('body')).not.toContainText(NAME);
    await clean(ex);
    await ex.getByRole('button', { name: 'Open what he shared' }).click();
    await expect(ex.locator('[data-name]')).toHaveText(NAME);
    await expect(ex.locator('[data-area]')).toHaveText(AREA);
    await clean(ex);

    // no other man, him included, gets into the professional's page
    expect((await page.goto(`/expert/bookings/${id}`))?.status()).toBe(403);

    // ST-18: from the privacy centre; the words are never on it; the opening is in his log
    await page.goto('/?screen=privacy');
    await page.getByRole('link', { name: /Who can see your details/ }).click();
    const st = page.locator('main[data-screen-code="ST-18"]');
    await expect(st).toContainText(pro as string);
    await expect(st).toContainText('Can open what you shared now.');
    await expect(st).not.toContainText(NAME);
    await clean(page);
    await page.goto('/privacy/access');
    await expect(page.locator('main')).toContainText('opened the name and area you shared, for your booking');

    // he stops: asked once, no signal said honestly, then gone from the store and closed to the professional
    await page.goto('/privacy/details');
    await page.getByRole('button', { name: `Stop sharing with ${pro}` }).click();
    await expect(st).toContainText("What they have already read can't be undone.");
    await clean(page);
    await page.route('**/api/share-details', (r) => (r.request().method() === 'DELETE' ? r.abort() : r.continue()));
    await page.getByRole('button', { name: 'Yes, stop sharing' }).click();
    await expect(page.locator('main .said')).toContainText('may still be able to open it');
    await page.unroute('**/api/share-details');
    await expect(page.locator('main [data-waiting="1"]')).toContainText('that you stop sharing'); await page.getByRole('button', { name: /^Take it back/ }).click(); // F500: it waits on his phone; here he takes it back and presses again
    await page.getByRole('button', { name: `Stop sharing with ${pro}` }).click(); await page.getByRole('button', { name: 'Yes, stop sharing' }).click();
    await expect(page.locator('main .said')).toContainText('Stopped. Our copy is deleted');
    await expect(st).toContainText("You don't share your name or area with anybody.");
    expect([await rows(), await said()]).toEqual([[], [true, false]]);
    await ex.goto(`/expert/bookings/${id}`);
    await expect(ex.locator('main')).toContainText('There is nothing you can open here.');
    await clean(page);
  } finally { await exCtx.close(); await db.end(); }
});

test('large text and the keyboard: the page still fits, and help is the first stop', async ({ page }) => {
  await page.goto('/privacy/details');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
});
