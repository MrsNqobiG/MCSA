import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin } from './targets';

/** F65 through the real screens (ST-20 and the admins' desk): added, issued, typed wrong, typed right, pool empty, no signal, removed. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = (p: Page, h: string) => p.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);

test('signed out: the page asks him to sign in, help first; the code and the desk are closed to him', async ({ page }) => {
  await page.goto('/settings/sponsor-code');
  await expect(page.locator('main[data-state="signed_out"]')).toBeVisible();
  await expect(page.getByLabel('Sponsor code')).toHaveCount(0);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await clean(page);
  expect((await page.goto('/admin/sponsors'))?.status()).toBe(403);
  await page.goto('/help');
  expect(await page.evaluate(async () => Promise.all(['POST', 'DELETE', 'GET'].map(async (method) => (await fetch('/api/sponsor-code', { method, headers: { 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify({ code: 'ABCD-EFGH-JKMN' }) } : {}) })).status)))).toEqual([401, 401, 401]);
});

test('an admin adds a sponsor and issues a code; he types it and it is saved; no signal and Remove are each said as they are', async ({ page: a, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  const tag = randomBytes(4).toString('hex'), name = `Synthetic Works ${tag}`, name2 = `Synthetic Mine ${tag}`;
  const day = (n: number) => new Date(Date.now() + 2 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10), dates = async (p: Page, what: string, from = -1, to = 365) => { await p.getByLabel(`First day of ${what}`, { exact: true }).fill(day(from)); await p.getByLabel(`Last day of ${what}`, { exact: true }).fill(day(to)); };
  const mine = async () => (await db.query('SELECT s.name FROM operational.sponsor_members m JOIN operational.sponsors s ON s.id = m.sponsor_id JOIN operational.accounts a ON a.id = m.account_id WHERE a.handle = $1', [`sa_${tag}`])).rows.map((r) => r.name);
  try {
    await a.goto('/help'); expect(await join(a, `sa_${tag}`)).toBe(200);
    expect((await a.goto('/admin/sponsors'))?.status()).toBe(403); // a member
    await a.goto('/help');
    expect(await a.evaluate(async (n) => (await fetch('/admin/sponsors?/add', { method: 'POST', headers: { accept: 'text/html' }, body: new URLSearchParams([['name', n], ['perYear', '6'], ['sessions', '40']]) })).status, name)).toBe(403);
    expect((await db.query('SELECT 1 FROM operational.sponsors WHERE name = $1', [name])).rowCount).toBe(0);

    const ad = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO ADMIN — this test DID NOT RUN');
    await ad.goto('/admin');
    await ad.getByRole('link', { name: /Sponsors/ }).click();
    await expect(ad.getByLabel("Sponsor's name (men see it on their Sponsor code page)")).toBeVisible(); // F91: the Sponsors page itself, not the moment between two pages
    await clean(ad);
    await ad.getByLabel("Sponsor's name (men see it on their Sponsor code page)").fill(name);
    await ad.getByLabel('Sessions a man a year (1 to 52)').fill('99');
    await ad.getByLabel('Sessions paid for').fill('40'); await dates(ad, 'the contract');
    await ad.getByRole('button', { name: 'Add sponsor' }).click();
    await expect(ad.getByRole('alert')).toContainText('Nothing changed.');
    expect((await db.query('SELECT 1 FROM operational.sponsors WHERE name = $1', [name])).rowCount).toBe(0);
    await ad.getByLabel("Sponsor's name (men see it on their Sponsor code page)").fill(name);
    await ad.getByLabel('Sessions a man a year (1 to 52)').fill('6');
    await ad.getByLabel('Sessions paid for').fill('40'); await dates(ad, 'the contract');
    await ad.getByRole('button', { name: 'Add sponsor' }).click();
    await expect(ad.locator('#desk-said')).toContainText(`${name} is added.`);
    await expect(ad.locator('#desk-said')).toBeFocused();
    expect((await db.query('SELECT sessions_per_year, sessions_left FROM operational.sponsors WHERE name = $1', [name])).rows).toEqual([{ sessions_per_year: 6, sessions_left: 40 }]);
    await expect(ad.getByRole('heading', { name })).toBeVisible();
    await expect(ad.locator('main')).toContainText('Fewer than 10 men have joined, so no number is shown.');
    await ad.getByLabel(`Days a new code for ${name} works (1 to 730)`).fill('30');
    await ad.getByRole('button', { name: `Issue a code for ${name}` }).click();
    await expect(ad.locator('#desk-said')).toContainText('shown this once');
    const code = (await ad.locator('[data-new-code]').textContent())!;
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    await clean(ad);
    await ad.reload(); // shown once: it cannot be read again
    await expect(ad.locator('main')).not.toContainText(code);
    await expect(ad.locator('main')).toContainText('Code 1: live, until');
    // a second sponsor, for "one at a time" and for the take-back
    await ad.getByLabel("Sponsor's name (men see it on their Sponsor code page)").fill(name2);
    await ad.getByLabel('Sessions a man a year (1 to 52)').fill('4');
    await ad.getByLabel('Sessions paid for').fill('10'); await dates(ad, 'the contract');
    await ad.getByRole('button', { name: 'Add sponsor' }).click();
    await expect(ad.locator('#desk-said')).toContainText(`${name2} is added.`);
    await ad.getByLabel(`Days a new code for ${name2} works (1 to 730)`).fill('30');
    await ad.getByRole('button', { name: `Issue a code for ${name2}` }).click();
    const code2 = (await ad.locator('[data-new-code]').textContent())!;
    expect(code2).not.toBe(code);

    // F136: he already has bookings of his own this year. The sponsor had nothing to do with them, and no page may say it had.
    await db.query("INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status) SELECT id, id, 'Call', 'Mon', '10:00', 'confirmed' FROM operational.accounts, generate_series(1, 6) WHERE handle = $1", [`sa_${tag}`]);
    // the man: from Settings, wrong code, then no signal, then the right one
    await a.goto('/?screen=settings');
    await a.locator('[data-sponsor-link]').click();
    await expect(a.locator('main[data-screen-code="ST-20"][data-sponsor="none"]')).toBeVisible();
    await expect(a.locator('main')).toContainText('Your sponsor never learns who joined. They only get group totals.');
    await expect(a.locator('main')).not.toContainText('opens their free sessions');
    await expect(a.locator('[data-totals]')).toContainText('or came to a crew huddle'); // F399: read before he types the code
    await clean(a);
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.getByRole('alert')).toContainText('Type the code you were given.');
    await a.getByLabel('Sponsor code').fill('ABCD-EFGH-JKMN');
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.getByRole('alert')).toContainText('That code is not one of ours.');
    await expect(a.locator('#sc-said')).toBeFocused();
    expect(await mine()).toEqual([]);
    await clean(a);
    await a.route('**/api/sponsor-code', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
    await a.getByLabel('Sponsor code').fill(code.toLowerCase());
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.getByRole('alert')).toContainText("Needs signal. MCSA didn't answer, so we can't say if your code was saved.");
    await expect(a.getByLabel('Sponsor code')).toHaveValue(code.toLowerCase());
    expect(await mine()).toEqual([]);
    await a.unroute('**/api/sponsor-code');
    const tab = await a.context().newPage(); // a second tab, opened while he has no code yet
    await tab.goto('/settings/sponsor-code');
    await expect(tab.getByLabel('Sponsor code')).toBeVisible();
    // an answer that is not ours (a gateway's 502) is not said as "did not save"
    await a.route('**/api/sponsor-code', (r) => (r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 502, contentType: 'text/html', body: '<h1>Bad gateway</h1>' })));
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.getByRole('alert')).toContainText("we can't say if your code was saved");
    await expect(a.getByRole('alert')).not.toContainText('Needs signal');
    await a.unroute('**/api/sponsor-code');
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.locator('#sc-done')).toHaveText('Code accepted.');
    await expect(a.locator('#sc-done')).toBeFocused();
    await expect(a.locator('main[data-sponsor="on"]')).toContainText(name);
    await expect(a.locator('main')).toContainText('6 a year for each man');
    await expect(a.locator('main')).toContainText('When you book, the session comes from your sponsor first.');
    await expect(a.locator('main')).not.toContainText(/Paid by|of 6|used up|left this year/);
    expect(await mine()).toEqual([name]);
    await clean(a);
    // the other tab: the same code again is said as on (a lost answer, tried again); another sponsor's is refused, and his own is shown
    await tab.getByLabel('Sponsor code').fill(code);
    await tab.getByRole('button', { name: 'Use this code' }).click();
    await expect(tab.locator('#sc-done')).toHaveText('Code accepted.');
    const refused = await tab.evaluate(async (c) => { const r = await fetch('/api/sponsor-code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: c }) }); return [r.status, (await r.json()).reason]; }, code2);
    expect(refused).toEqual([409, 'already']);
    expect(await mine()).toEqual([name]);
    await tab.close();
    await a.reload(); // it comes back from the server, not from the page
    await expect(a.locator('main[data-sponsor="on"]')).toContainText(name);
    await expect(a.getByLabel('Sponsor code')).toHaveCount(0);
    await expect(a.locator('main')).not.toContainText('used up');

    // the pool runs out: the desk says so; free services are one step away for him, as before
    await ad.getByLabel(`Sessions left for ${name}`).fill('0');
    await ad.getByRole('button', { name: `Save sessions left for ${name}` }).click();
    await expect(ad.locator('#desk-said')).toHaveText('Saved. Sessions left: 0.');
    await a.reload();
    await expect(a.locator('main')).toContainText('6 a year for each man'); // the count is the admins' own: nothing is said to him about it
    await expect(a.locator('main')).not.toContainText('used up');
    await expect(a.getByRole('link', { name: 'See free services near you' })).toHaveAttribute('href', '/directory');
    await clean(a);

    // Remove: asked first; with no signal nothing is claimed; then it is gone from the database
    await a.getByRole('button', { name: 'Remove code' }).click();
    await expect(a.locator('#sc-ask')).toBeFocused();
    await a.getByRole('button', { name: 'Keep my code' }).click();
    expect(await mine()).toEqual([name]);
    await a.getByRole('button', { name: 'Remove code' }).click();
    await a.route('**/api/sponsor-code', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
    await a.getByRole('button', { name: 'Remove code' }).click();
    await expect(a.getByRole('alert')).toContainText("we can't say if your code was removed");
    expect(await mine()).toEqual([name]);
    await a.unroute('**/api/sponsor-code');
    await clean(a);
    await a.getByRole('button', { name: 'Remove code' }).click();
    await expect(a.locator('#sc-done')).toHaveText('Code removed.');
    await expect(a.locator('main[data-sponsor="none"]')).toBeVisible();
    expect(await mine()).toEqual([]);

    // "one at a time", on the screen: with the other sponsor's code on in another tab, this one is refused and his own is shown
    const other = await a.context().newPage();
    await other.goto('/settings/sponsor-code');
    await other.getByLabel('Sponsor code').fill(code2);
    await other.getByRole('button', { name: 'Use this code' }).click();
    await expect(other.locator('main[data-sponsor="on"]')).toContainText(name2);
    await other.close();
    await a.getByLabel('Sponsor code').fill(code);
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.locator('#sc-done')).toHaveText('You already have a sponsor code. Remove it first to use another.');
    await expect(a.locator('main[data-sponsor="on"]')).toContainText(name2);
    expect(await mine()).toEqual([name2]);
    await clean(a);
    await a.getByRole('button', { name: 'Remove code' }).click();
    await a.getByRole('button', { name: 'Remove code' }).click();
    await expect(a.locator('main[data-sponsor="none"]')).toBeVisible();

    // F377 (SP-02): the admin ends the contract. A new man can't join, and one already in is told that its sessions are over
    await a.getByLabel('Sponsor code').fill(code); await a.getByRole('button', { name: 'Use this code' }).click(); await expect(a.locator('main[data-sponsor="on"]')).toContainText(name);
    await dates(ad, `the contract with ${name}`, -9, -1); await ad.getByRole('button', { name: `Save the dates for ${name}` }).click(); await expect(ad.locator('#desk-said')).toHaveText('The dates are saved.'); await expect(ad.locator('section', { hasText: name }).locator('[data-contract="ended"]')).toBeVisible(); await expect(ad.getByRole('button', { name: `Issue a code for ${name}` })).toHaveCount(0); await clean(ad);
    await a.reload(); await expect(a.locator('[data-over]')).toContainText("Your sponsor's sessions ended on"); await expect(a.locator('main')).not.toContainText('Sessions they offer'); await clean(a);
    await a.getByRole('button', { name: 'Remove code' }).click(); await a.getByRole('button', { name: 'Remove code' }).click(); await expect(a.locator('main[data-sponsor="none"]')).toBeVisible();
    await a.getByLabel('Sponsor code').fill(code); await a.getByRole('button', { name: 'Use this code' }).click(); await expect(a.getByRole('alert')).toContainText('That code has run out.'); expect(await mine()).toEqual([]);
    await dates(ad, `the contract with ${name}`, 1, 9); await ad.getByRole('button', { name: `Save the dates for ${name}` }).click(); await expect(ad.locator('[data-contract="coming"]')).toBeVisible(); await a.getByRole('button', { name: 'Use this code' }).click(); await expect(a.getByRole('alert')).toContainText("That code doesn't work yet.");
    await dates(ad, `the contract with ${name}`); await ad.getByRole('button', { name: `Save the dates for ${name}` }).click(); await expect(ad.locator('[data-contract="coming"]')).toHaveCount(0);

    // a code past its date says so; one taken back at the desk reads as not one of ours
    await db.query("UPDATE operational.sponsor_codes c SET expires_at = now() - interval '1 minute' FROM operational.sponsors s WHERE s.id = c.sponsor_id AND s.name = $1", [name]);
    await a.getByLabel('Sponsor code').fill(code);
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.getByRole('alert')).toContainText('That code has run out.');
    await ad.reload();
    await expect(ad.locator('main')).toContainText('Code 1: expired on');
    await ad.getByRole('button', { name: `Take back code 1 of ${name2}` }).click();
    await expect(ad.locator('#desk-said')).toContainText('no longer works for new men');
    await expect(ad.locator('main')).toContainText('Code 1: taken back');
    await a.getByLabel('Sponsor code').fill(code2);
    await a.getByRole('button', { name: 'Use this code' }).click();
    await expect(a.getByRole('alert')).toContainText('That code is not one of ours.');
    expect(await mine()).toEqual([]);
  } finally {
    await db.query('DELETE FROM operational.sponsors WHERE name = ANY($1)', [[name, name2]]);
    await db.end();
  }
});
