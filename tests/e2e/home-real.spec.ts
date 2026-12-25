import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BASE } from './base';
import { settled } from './targets';

/** F25 (A4, A11, A16): signed in, Home, the room list and Search hold only what men really wrote. Needs the database. */
const call = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) =>
  (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
const uniq = () => Math.random().toString(36).slice(2, 9);
async function man(browser: Browser, p: string) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 700 } });
  const page = await ctx.newPage(); const handle = p + '_' + uniq();
  await page.goto('/');
  expect(await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
  return { ctx, page, handle };
}
const home = (p: Page) => p.locator('[data-screen-label="A4 Home feed"]');
const SAMPLE = /Three weeks sober|My son asked me why|Sleep is the first thing|Got the job\. Start Monday/;

test('Home: no sample man; what he shares is saved, and Respect on it at once is saved too', async ({ browser }) => {
  const a = await man(browser, 'ha'), text = 'Fixed the gate ' + uniq();
  await a.page.goto('/?screen=composer');
  await a.page.locator('textarea').first().fill(text);
  await a.page.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click();
  const fed = a.page.waitForResponse(async (r) => r.url().endsWith('/api/feed') && (await r.text()).includes(text));
  await a.page.locator('[data-action="share"]').click();
  await expect(home(a.page)).toContainText(text);
  await fed;
  const post = home(a.page).locator('.post', { hasText: text });
  await expect(post).toHaveCount(1); // the saved one took the place of the one shown while it saved
  await expect(home(a.page)).not.toContainText(SAMPLE);
  await expect(a.page.locator('.demo-chip')).toHaveCount(0);
  const kept = a.page.waitForResponse((r) => r.url().endsWith('/react'));
  await post.locator('[data-action="p.respect"]').click();
  expect((await kept).ok()).toBe(true);
  await a.page.goto('/?screen=home');
  await expect(home(a.page).locator('.post', { hasText: text }).locator('[data-action="p.respect"]')).toHaveAttribute('aria-pressed', 'true');
  await settled(a.page); // F118: the screen as it stands, not part-way through its 180 ms ease-in (Safari on CI read the sub-heading at 84%)
  expect((await new AxeBuilder({ page: a.page }).include('[data-screen-label="A4 Home feed"]').analyze()).violations).toEqual([]);
  expect(await a.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await a.ctx.close();
});

test('Home: while it saves it says Sending; when it does not go it says so, and he can take his words back into the box', async ({ browser }) => {
  const a = await man(browser, 'hs'), text = 'Not lost ' + uniq();
  let let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; });
  await a.page.goto('/?screen=home');
  await expect(a.page.locator('.demo-chip')).toHaveCount(0);
  await expect(home(a.page).locator('.today .mood')).toHaveCount(0); // no mood he did not pick
  await expect(home(a.page).locator('.learn i')).not.toHaveCount(0);
  await a.page.route('**/api/posts', async (r) => { await held; await r.abort(); });
  await a.page.locator('[data-action="goComposer"]').click();
  await a.page.locator('textarea').first().fill(text);
  await a.page.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click();
  const trusted = a.page.locator('.phone[data-screen="composer"]').getByRole('button', { name: 'Trusted' }); await trusted.click();
  await a.page.locator('[data-action="share"]').click();
  const post = home(a.page).locator('.post', { hasText: text });
  await expect(post).toContainText('Sending…');
  await expect(post).toContainText('You');
  await expect(post.locator('button', { hasText: 'Respect' })).toHaveCount(0);
  let_go();
  await expect(post).toContainText('MCSA has not answered yet.'); // F32: it waits on his phone
  const told = a.page.locator('[data-host-screen="queued"]');
  await expect(told).toContainText('Saved on this phone, not sent yet');
  await told.getByRole('button').first().click();
  await post.getByRole('button', { name: 'Take it back' }).click();
  await expect(a.page.locator('textarea').first()).toHaveValue(text);
  await expect(trusted).toHaveAttribute('aria-pressed', 'true'); // F26: sending it again must not show it to more men than he chose
  await a.page.unroute('**/api/posts');
  const again = a.page.waitForRequest((r) => r.url().endsWith('/api/posts') && r.method() === 'POST');
  await a.page.locator('[data-action="share"]').click();
  expect((await again).postDataJSON()).toMatchObject({ body: text, visibility: 'trusted' });
  await a.ctx.close();
});

test('Home: an old answer that comes late never takes his saved post away', async ({ browser }) => {
  const a = await man(browser, 'hl'), text = 'Still here ' + uniq();
  let first = true, let_go = () => {}; const held = new Promise<void>((ok) => { let_go = ok; });
  await a.page.route('**/api/feed', async (r) => { if (!first) return r.continue(); first = false; await held; await r.fulfill({ json: { ok: true, posts: [] } }); });
  await a.page.goto('/?screen=home');
  await expect(home(a.page)).toContainText('Getting the posts…');
  await a.page.locator('[data-action="goComposer"]').click();
  await a.page.locator('textarea').first().fill(text);
  await a.page.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click();
  await a.page.locator('[data-action="share"]').click();
  await expect(home(a.page).locator('.post', { hasText: text }).locator('[data-action="p.respect"]')).toBeVisible();
  const late = a.page.waitForResponse((r) => r.url().endsWith('/api/feed'));
  let_go(); await late; await a.page.waitForTimeout(300);
  await expect(home(a.page).locator('.post', { hasText: text })).toHaveCount(1);
  await a.ctx.close();
});

test('Home: he was here last and the server cannot be reached: no sample, and Try again finds him', async ({ browser }) => {
  const a = await man(browser, 'ho');
  await a.page.goto('/?screen=home');
  await expect(a.page.locator('.demo-chip')).toHaveCount(0); // the page knows him…
  await a.page.waitForTimeout(500); // …and has written that down on the phone (as offline-session-hint.spec.ts waits)
  await a.page.route('**/api/me', (r) => r.abort());
  await a.page.reload();
  // F31: it says so either way. With posts this phone last saw (other tests' posts reach his feed when they run beside this one, as on
  // WebKit in CI) it shows those and says they are old; with none it says it could not get the posts.
  await expect(home(a.page)).toContainText(/We could not get the posts\. Check your signal and try again\.|We could not get new posts\. These are the ones this phone last saw/);
  await expect(home(a.page)).not.toContainText(SAMPLE);
  await expect(a.page.locator('.demo-chip')).toHaveCount(0);
  await a.page.unroute('**/api/me');
  await home(a.page).getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(home(a.page)).not.toContainText('We could not get');
  await expect(home(a.page)).not.toContainText('Getting the posts…');
  await a.ctx.close();
});

test('Home: no answer says so with Try again; an empty wall says that and leads to the Firesides', async ({ browser }) => {
  const a = await man(browser, 'hb');
  let answer: 'cut' | 'none' = 'cut';
  await a.page.route('**/api/feed', (r) => (answer === 'cut' ? r.abort() : r.fulfill({ json: { ok: true, posts: [] } })));
  await a.page.goto('/?screen=home');
  await expect(home(a.page)).toContainText('We could not get the posts.');
  await expect(home(a.page)).not.toContainText(SAMPLE);
  await expect(home(a.page)).not.toContainText('No posts yet');
  answer = 'none';
  await a.page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(home(a.page)).toContainText('No posts yet.');
  await settled(a.page); // F118: the screen as it stands, not part-way through its 180 ms ease-in (Safari on CI read the sub-heading at 84%)
  expect((await new AxeBuilder({ page: a.page }).include('[data-screen-label="A4 Home feed"]').analyze()).violations).toEqual([]);
  await expect(a.page.locator('.phone')).toBeFocused(); // Try again is gone: his place on the page is kept
  await a.page.getByRole('button', { name: 'Find your Fireside' }).click();
  await expect(a.page.locator('[data-screen-label="A11 Room discovery"]')).toBeVisible();
  await a.ctx.close();
});

test('the room list: a face is a man who really posted there, never in the sensitive room; no sample faces', async ({ browser }) => {
  const a = await man(browser, 'hc'), b = await man(browser, 'hd');
  for (const roomId of ['money', 'bmj']) { await call(b.page, '/api/rooms/join', { roomId }); await call(a.page, '/api/rooms/join', { roomId }); expect(await call(b.page, '/api/posts', { roomId, body: 'Here ' + uniq() })).toBe(200); }
  const fed = a.page.waitForResponse((r) => r.url().endsWith('/api/feed'));
  await a.page.goto('/?screen=rooms');
  const { posts } = await (await fed).json();
  expect(posts.some((p: { roomId: string; handle: string }) => p.roomId === 'bmj' && p.handle === b.handle)).toBe(true); // he can read it there…
  for (const [id, name] of [['money', 'Money & Work'], ['bmj', 'Better Man Journey'], ['faith', 'Faith']]) {
    const real = id === 'bmj' ? 0 : new Set(posts.filter((p: { roomId: string; mine: boolean }) => p.roomId === id && !p.mine).map((p: { handle: string }) => p.handle)).size;
    await expect(a.page.locator('[data-action="r.open"]', { hasText: name }).locator('.faces img')).toHaveCount(Math.min(real, 4)); // …but no face says so
  }
  await expect(a.page.locator('.demo-chip')).toHaveCount(0);
  const tiles = a.page.locator('[data-screen-label="A11 Room discovery"] [data-action="r.open"]');
  await a.page.getByLabel('Search rooms').fill('faith');
  await expect(tiles).toHaveCount(1);
  await a.page.getByLabel('Search rooms').fill('zzz');
  await expect(a.page.getByText('No room matches “zzz”.')).toBeVisible();
  await settled(a.page); // F118: the screen as it stands, not part-way through its 180 ms ease-in (Safari on CI read the sub-heading at 84%)
  expect((await new AxeBuilder({ page: a.page }).include('[data-screen-label="A11 Room discovery"]').analyze()).violations).toEqual([]);
  await a.ctx.close(); await b.ctx.close();
});

test('Search: his own words from this visit, used again or cleared, and gone after a reload', async ({ browser }) => {
  const a = await man(browser, 'he');
  await a.page.goto('/?screen=home');
  await expect(a.page.locator('.demo-chip')).toHaveCount(0); // the page knows him
  await a.page.locator('[data-action="goSearch"]').click();
  const s = a.page.locator('[data-screen-label="A16 Search"]');
  await expect(s).not.toContainText(/custody|debt review|Recent searches/);
  await expect(s.getByRole('heading', { level: 1 })).toHaveText('Search');
  await s.locator('input').fill('money');
  await s.locator('[data-action="r.open"]').first().click();
  await expect(a.page.locator('[data-screen-label="A10 Room"]')).toBeVisible();
  await a.page.locator('[data-screen-label="A10 Room"] [data-action="back"]').first().click();
  await s.locator('input').fill('');
  await s.getByRole('button', { name: 'money', exact: true }).click();
  await expect(s.locator('input')).toHaveValue('money');
  await settled(a.page); // F118: the screen as it stands, not part-way through its 180 ms ease-in (Safari on CI read the sub-heading at 84%)
  expect((await new AxeBuilder({ page: a.page }).include('[data-screen-label="A16 Search"]').analyze()).violations).toEqual([]);
  await s.getByRole('button', { name: 'Clear recent searches' }).click();
  await expect(s).not.toContainText('Recent searches');
  await expect(s.locator('input')).toBeFocused();
  await s.locator('input').fill('money');
  await s.locator('[data-action="r.open"]').first().click();
  await expect(a.page.locator('[data-screen-label="A10 Room"]')).toBeVisible();
  expect(await a.page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain('money');
  await a.page.goto('/?screen=home');
  await a.page.locator('[data-action="goSearch"]').click();
  await expect(s).not.toContainText('Recent searches');
  await a.ctx.close();
});
