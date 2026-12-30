import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { waitsHere } from './jobs-kept';

/** F11 (N100) through the real screens: he sees his card first, shares it, a brother welcomes him, he hears of it, he takes it back. */
test.use({ viewport: { width: 320, height: 640 } });
const rnd = () => Math.random().toString(36).slice(2, 9);
const signup = async (page: Page, handle: string) => {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
};
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('his card: seen first, shared by his tap, welcomed, taken back', async ({ page: a, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const b = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
  const ha = 'na_' + rnd(), hb = 'nb_' + rnd();
  await signup(a, ha); await signup(b, hb);
  await a.evaluate(() => fetch('/api/rooms/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father' }) }));
  const his = b.getByRole('listitem').filter({ hasText: ha });

  await a.goto('/?screen=settings');
  await a.locator('a[data-door="/welcome/card"]').click(); // a new man is led to it
  await expect(a.locator('.welcome-card')).toContainText(ha);
  await expect(a.locator('main')).toContainText('Nobody can see this card.');
  await clean(a);
  await b.goto('/majita/new-brothers');
  await expect(b.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(his).toHaveCount(0); // not before his tap

  // a share that fails says so and shows him as not shared
  await a.route('**/api/welcome', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await a.locator('[data-action="n100.share"]').click();
  await expect(a.locator('main [data-waiting="1"]')).toContainText('that you share your card'); // F500: it waits on his phone
  await expect(a.locator('main')).toHaveAttribute('data-shared', 'false');
  await a.getByRole('button', { name: /^Take it back/ }).click(); await expect(a.locator('main [data-waiting="0"]')).toHaveCount(1);
  await a.unroute('**/api/welcome');
  await a.getByRole('switch', { name: /Show my Firesides/ }).click();
  await expect(a.locator('.welcome-card')).toContainText('Fatherhood');
  // the share arrives but its answer and the next read are both lost: the page says it can't tell, then finds out
  await a.route('**/api/welcome**', async (r) => { if (r.request().method() === 'POST') await r.fetch(); await r.abort(); });
  await a.locator('[data-action="n100.share"]').click();
  await expect(a.locator('main')).toHaveAttribute('data-shared', 'unknown');
  await expect(a.locator('main')).not.toContainText('Nobody can see this card.');
  await a.unroute('**/api/welcome**');
  await a.locator('[data-action="n100.check"]').click();
  await expect(a.locator('main')).toHaveAttribute('data-shared', 'true');
  // a change that isn't saved says so
  await a.getByRole('switch', { name: /Show my Firesides/ }).click();
  await expect(a.locator('main')).toContainText('Not saved yet.');
  await a.getByRole('switch', { name: /Show my Firesides/ }).click();
  await a.locator('[data-action="n100.takeBack"]').click();
  await expect(a.locator('main')).toHaveAttribute('data-shared', 'false');
  await a.reload(); await expect(a.locator('main')).toHaveAttribute('data-state', 'ok'); expect(await waitsHere(a)).toEqual([]); await expect(a.locator('main')).toHaveAttribute('data-shared', 'false'); // F501: the share that waited never lands after he took it back
  await a.locator('[data-action="n100.share"]').click();
  await expect(a.locator('#n100-said')).toBeFocused();
  await a.reload();
  await expect(a.locator('main')).toHaveAttribute('data-shared', 'true');

  await b.goto('/?screen=home');
  await b.getByRole('link', { name: 'New majita' }).click();
  await expect(his).toContainText('Fatherhood');
  await clean(b);
  // F500: with no signal his welcome waits, and is said once
  await b.route('**/api/welcome', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await his.getByRole('button', { name: /^Aweh, welcome/ }).click(); await expect(b.locator('main [data-waiting="1"]')).toContainText('your welcome to'); await clean(b);
  await b.unroute('**/api/welcome'); await b.getByRole('button', { name: 'Send what waits' }).click();
  await expect(his.getByRole('button', { name: /^You welcomed him/ })).toBeVisible();
  await b.reload();
  await expect(his.getByRole('button', { name: /^You welcomed him/ })).toBeVisible();
  await a.goto('/?screen=notifs');
  await expect(a.locator('main, body').first()).toContainText(`${hb} says: Aweh, welcome.`);

  await a.goto('/welcome/card');
  await a.locator('[data-action="n100.takeBack"]').click();
  await expect(a.locator('main')).toHaveAttribute('data-shared', 'false');
  await b.reload();
  await expect(b.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(his).toHaveCount(0);
});
