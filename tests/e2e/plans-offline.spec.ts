import { appSaved } from './offline';
import AxeBuilder from './axe';
import { test, expect, openFresh } from './signal';

// F54 (N91, N92, BM-09): his Plans live on his phone, so they open and work with no signal. Signal is really cut (GC17).
test.use({ serviceWorkers: 'allow', viewport: { width: 320, height: 640 } });
const tap = (page: import('@playwright/test').Page, href: string) => page.evaluate((h) => { const a = document.createElement('a'); a.href = h; a.textContent = 'go'; document.body.append(a); a.click(); a.remove(); }, href);
const kept = (page: import('@playwright/test').Page, path: string) => page.evaluate(async (p) => { for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-') && (await (await caches.open(k)).match(p))) return true; return false; }, path);

test('no signal: he opens his Plans, starts one, marks it done, and finds it there after a cold open', async ({ page, signal }) => {
  await page.goto('/better-man');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  for (const p of ['/better-man/plans', '/better-man/plans/new']) await expect.poll(() => kept(page, p), p).toBe(true);
  await page.waitForLoadState('networkidle');
  await signal.cut(page);

  await tap(page, '/better-man/plans'); // a page this browser has never opened
  await expect(page.locator('main[data-screen-code="N91"]')).toBeVisible();
  await expect(page.getByText('No Plans yet. Want a small one?')).toBeVisible();
  await expect(page.getByText("The co-sign news can't load right now. Your Plans are fine.")).toBeVisible();

  await tap(page, '/better-man/plans/new');
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+\?started=1$/);
  await expect(page.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
  // the co-signer part says what it does not know; it never says "sign in" or "nobody" as a guess
  const cosign = page.locator('section[aria-labelledby="bm09-cosign"]');
  await expect(cosign).toContainText("The co-sign news can't load right now.");
  await expect(cosign).not.toContainText('Sign in');
  await expect(cosign).not.toContainText('Nobody co-signs');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText('Done today. Respect.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);

  // a cold open, still with no signal: the list comes from the phone, with the Plan and no badge that guesses
  await openFresh(page, '/better-man/plans');
  await expect(page.locator('main[data-screen-code="N91"]')).toBeVisible();
  const item = page.locator('a.plan', { hasText: 'Walk every morning' });
  await expect(item).toBeVisible();
  await expect(item).not.toContainText('Not co-signed');
  await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
});

test('no signal: deleting a Plan keeps him in the app and says a copy he shared may remain', async ({ page, signal }) => {
  await page.goto('/better-man/plans/new');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Sleep by ten');
  await page.getByLabel('When…').fill('at nine');
  await page.getByLabel('I will…').fill('put the phone down');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { name: 'Sleep by ten' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await appSaved(page); // G63: the card comes first, the app after it
  await signal.cut(page);
  await tap(page, '/better-man/plans'); // opened with no signal, so whether he is signed in, or shared it, is not known
  await page.locator('a.plan', { hasText: 'Sleep by ten' }).click();
  await expect(page.locator('section[aria-labelledby="bm09-cosign"]')).toContainText("The co-sign news can't load right now.");
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\?left=1$/);
  await expect(page.getByRole('alert')).toContainText('That Plan is deleted from this phone.');
  await expect(page.getByText('No Plans yet. Want a small one?')).toBeVisible();
});

test.describe('while the co-sign news is on its way', () => {
  test.use({ serviceWorkers: 'block' });
  test('nothing is claimed: no "sign in", no "nobody", no badge; and a signed-out man who deletes at once stays in his Plans', async ({ page }) => {
    let let_go = () => {};
    const held = new Promise<void>((r) => { let_go = r; });
    await page.route('**/api/cosign/news', async (r) => { await held; await r.continue(); });
    await page.goto('/better-man/plans/new');
    await page.getByLabel('Body & fitness').check();
    await page.getByLabel('Your goal, in your own words').fill('Call my brother');
    await page.getByLabel('When…').fill('on Sunday');
    await page.getByLabel('I will…').fill('phone him');
    await page.getByRole('button', { name: 'Start' }).click();
    const cosign = page.locator('section[aria-labelledby="bm09-cosign"]');
    await expect(cosign.getByRole('status')).toHaveText('Checking the co-sign news…');
    await expect(cosign).not.toContainText('Sign in');
    await expect(cosign).not.toContainText('Nobody co-signs');
    await expect(cosign.getByRole('link')).toHaveCount(0);
    const id = /plans\/(\d+)/.exec(page.url())![1];
    await page.goto(`/better-man/plans/cosign/choose?plan=${id}`);
    await expect(page.locator('main').getByRole('status')).toHaveText('Checking the co-sign news…');
    await expect(page.locator('main form')).toHaveCount(0);
    await page.goto('/better-man/plans');
    const item = page.locator('a.plan', { hasText: 'Call my brother' });
    await expect(item).toBeVisible();
    await expect(item.locator('.badge')).toHaveCount(0);
    await item.click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByText('If you shared a copy, we try to take it back too, and tell you if that did not work.')).toBeVisible(); // F131: no promise before the answer
    await page.getByRole('button', { name: 'Yes, delete it' }).click();
    await expect(page).toHaveURL(/\/better-man\/plans$/); // he is signed out: nobody has a copy, and he is not sent to sign in
    await expect(page.getByText('No Plans yet. Want a small one?')).toBeVisible();
    let_go();
  });

  test('signal back: the news is asked for again without a reload', async ({ page }) => {
    let down = true;
    await page.route('**/api/cosign/news', (r) => (down ? r.abort() : r.continue()));
    await page.goto('/better-man/plans');
    await expect(page.getByText("The co-sign news can't load right now. Your Plans are fine.")).toBeVisible();
    down = false;
    await page.evaluate(() => dispatchEvent(new Event('online')));
    await expect(page.getByText("The co-sign news can't load right now. Your Plans are fine.")).toHaveCount(0);
  });
});

test('the Plans page as served holds nothing of his, signed in or not', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const h = 'pl_' + Math.random().toString(36).slice(2, 10);
  expect(await page.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h)).toBe(200);
  const strip = (s: string) => s.replace(/nonce="[^"]*"/g, '').replace(/__sveltekit_\w+/g, '');
  const mine = strip(await (await page.request.get('/better-man/plans')).text());
  const anon = strip(await (await (await page.context().browser()!.newContext({ ignoreHTTPSErrors: true })).request.get(new URL('/better-man/plans', page.url()).href)).text());
  expect(mine).toBe(anon);
  expect(mine).not.toContain(h);
  const news = await (await page.request.get('/api/cosign/news')).json();
  expect(news).toMatchObject({ signedIn: true, sharesFailed: false, shares: [] });
  expect((await (await (await page.context().browser()!.newContext({ ignoreHTTPSErrors: true })).request.get(new URL('/api/cosign/news', page.url()).href)).json()).signedIn).toBe(false);
});
