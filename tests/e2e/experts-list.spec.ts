import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * L829: the list of verified experts. Fetched only when "Find an expert" or Search is opened; its buttons filter by language; it
 * says so when it can't load; and search never cuts its results without a word. The experts are made up and answered by the test.
 */
const LIST = '**/api/experts', EXPERTS = '[data-screen-label="A22 Find an expert"]', SEARCH = '[data-screen-label="A16 Search"]';
const made = (n: number) => Array.from({ length: n }, (_, i) => ({ handle: 'pro_' + String(i).padStart(3, '0'), profession: 'Counsellor', languages: i % 2 ? ['English', 'isiZulu'] : ['English'], verified: true }));
const answer = (page: Page, n: number) => page.route(LIST, (r) => r.fulfill({ json: { ok: true, experts: made(n) } }));
const asks = (page: Page) => { const seen: string[] = []; page.on('request', (r) => { if (new URL(r.url()).pathname === '/api/experts') seen.push(r.url()); }); return seen; };
const cards = (page: Page) => page.locator(EXPERTS + ' [data-action="ex.open"]');
const rows = (page: Page) => page.locator(SEARCH + ' [data-action="r.open"]');
const fits = async (page: Page, on: string) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include(on).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
async function signedIn(page: Page) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'xl_' + Math.random().toString(36).slice(2, 10))).toBe(200);
}
test.use({ viewport: { width: 320, height: 640 } });

test('opening the app, Home and the help screen never fetch it; opening the page does, once', async ({ page }) => {
  await answer(page, 3); const seen = asks(page);
  await page.goto('/?screen=help'); await page.waitForLoadState('networkidle');
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle');
  expect(seen).toEqual([]);
  await page.goto('/?screen=experts');
  await expect(cards(page)).toHaveCount(3);
  await cards(page).first().click(); await expect(page.locator('[data-screen-label="A23 Expert profile"]')).toContainText('pro_000');
  await page.locator('[data-action="back"]').first().click(); await expect(cards(page)).toHaveCount(3);
  expect(seen).toHaveLength(1);
});

test('the buttons: only the languages on the list, and they filter it', async ({ page }) => {
  await answer(page, 5); await page.goto('/?screen=experts'); await expect(cards(page)).toHaveCount(5);
  const pills = page.locator(EXPERTS + ' [data-action="f.pick"]');
  await expect(pills).toHaveText(['All', 'English', 'isiZulu']);
  await pills.nth(2).click();
  await expect(cards(page)).toHaveCount(2); await expect(pills.nth(2)).toHaveAttribute('aria-pressed', 'true'); await expect(pills.first()).toHaveAttribute('aria-pressed', 'false');
  await pills.first().click(); await expect(cards(page)).toHaveCount(5);
  await fits(page, EXPERTS);
});

test('it can not load: it says so and shows nobody, not the sample people; "Try again" brings it', async ({ page }) => {
  await page.route(LIST, (r) => r.abort()); const seen = asks(page);
  await page.goto('/?screen=experts');
  const says = page.locator(EXPERTS + ' [data-host="experts-say"]');
  await expect(says).toContainText('We could not load the experts'); await expect(cards(page)).toHaveCount(0); await fits(page, EXPERTS);
  await page.waitForTimeout(1500); expect(seen, 'asked once, never again by itself').toHaveLength(1);
  await page.unroute(LIST); await answer(page, 2);
  await page.locator(EXPERTS + ' [data-action="expertsAgain"]').click();
  await expect(cards(page)).toHaveCount(2); await expect(says).toHaveCount(0);
});

test('nobody is checked yet: it says so, shows no sample people, and the help numbers are one tap away', async ({ page }) => {
  await answer(page, 0); await page.goto('/?screen=experts');
  await expect(page.locator(EXPERTS + ' [data-host="experts-say"]')).toContainText('No checked experts yet.');
  await expect(cards(page)).toHaveCount(0); await expect(page.locator(EXPERTS)).not.toContainText('Mokoena'); await expect(page.locator(EXPERTS + ' [data-action="f.pick"]')).toHaveCount(0);
  await fits(page, EXPERTS);
  await page.locator(EXPERTS + ' a[href="/help"]').click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('search, signed in, nobody is checked yet: no sample expert, and no word that something failed', async ({ page }) => {
  await signedIn(page); await answer(page, 0); await page.goto('/?screen=search');
  await page.locator(SEARCH + ' input').fill('psychologist');
  await expect(rows(page).first()).toBeVisible(); await expect(page.locator(SEARCH + ' [data-host="experts-say"]')).toHaveCount(0);
  await expect(rows(page).filter({ hasText: 'Expert' })).toHaveCount(0);
});

test('while it is loading it says so, and shows nobody', async ({ page }) => {
  let go!: () => void; const held = new Promise<void>((ok) => { go = ok; });
  await page.route(LIST, async (r) => { await held; await r.fulfill({ json: { ok: true, experts: made(1) } }); });
  await page.goto('/?screen=experts');
  await expect(page.locator(EXPERTS + ' [data-host="experts-say"]')).toContainText('Loading'); await expect(cards(page)).toHaveCount(0);
  go(); await expect(cards(page)).toHaveCount(1);
});

test('search: more than 30 results are counted, and he can see the rest', async ({ page }) => {
  await signedIn(page); await answer(page, 75);
  await page.goto('/?screen=search'); const box = page.locator(SEARCH + ' input'); await box.fill('pro_');
  const more = page.locator(SEARCH + ' [data-action="searchMore"]'), count = page.locator(SEARCH + ' [data-host="search-count"]');
  await expect(rows(page)).toHaveCount(30); await expect(count).toContainText('30 of 75'); await fits(page, SEARCH);
  await more.click(); await expect(rows(page)).toHaveCount(60); await expect(rows(page).nth(30)).toBeFocused();
  await more.click(); await expect(rows(page)).toHaveCount(75); await expect(more).toHaveCount(0);
  await box.fill('pro_07'); await expect(rows(page)).toHaveCount(5); await expect(count).toHaveCount(0);
  await box.fill('pro_0'); await expect(rows(page)).toHaveCount(30); // other words with as many results start at the top
});

test('search says when the experts are missing from its results, and "Try again" brings them', async ({ page }) => {
  await signedIn(page); await page.route(LIST, (r) => r.abort());
  await page.goto('/?screen=search'); await page.locator(SEARCH + ' input').fill('pro_');
  const says = page.locator(SEARCH + ' [data-host="experts-say"]');
  await expect(says).toContainText('We could not load the experts'); await fits(page, SEARCH);
  await page.unroute(LIST); await answer(page, 2);
  await page.locator(SEARCH + ' [data-action="expertsAgain"]').click();
  await expect(rows(page)).toHaveCount(2); await expect(says).toHaveCount(0);
});
