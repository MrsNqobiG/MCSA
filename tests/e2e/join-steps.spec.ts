import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { openGate } from './gate';

/** N2 and N3 (L1107): his handle and passphrase, then his five codes. */
test.use({ viewport: { width: 320, height: 760 }, serviceWorkers: 'block' });
const PASS = 'correct horse battery', name = () => 'join_' + Math.random().toString(36).slice(2, 10);
const joinForm = (page: Page) => page.locator('[data-host-screen="join"]');
async function toJoin(page: Page) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await openGate(page);
  await page.goto('/?screen=popia');
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'popia');
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click();
  await page.locator('[data-action="goAvatar"]').click();
  await expect(joinForm(page)).toBeVisible();
}
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await page.waitForTimeout(300);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};

test('N2: he hears at once if a name is taken or not allowed, sees what he typed, and help stays', async ({ page, browser }) => {
  const taken = name();
  const other = await browser.newContext({ baseURL: new URL(test.info().project.use.baseURL!).origin, ignoreHTTPSErrors: true }), p2 = await other.newPage();
  await p2.goto('/help');
  expect(await p2.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, [taken, PASS])).toBe(200);
  await other.close();
  await toJoin(page);
  const said = page.locator('#join-name'), box = page.getByLabel('Handle');
  await box.fill('no spaces'); await expect(said).toContainText('No spaces.');
  await box.fill(taken.toUpperCase()); await expect(said).toHaveText(`@${taken.toUpperCase()} is taken. Try another one.`);
  await box.fill(name()); await expect(said).toContainText('is free.');
  const pass = page.locator('input[name="passphrase"]');
  await pass.fill('short'); await expect(page.locator('#join-strong')).toHaveText('3 more characters.');
  await pass.fill(PASS); await expect(page.locator('#join-strong')).toHaveText('Good and long.');
  await expect(pass).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show passphrase' }).click(); await expect(pass).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide passphrase' }).click(); await expect(pass).toHaveAttribute('type', 'password');
  await expect(page.getByRole('button', { name: /^Help/ })).toBeVisible();
  await clean(page);
});

test('N3: the answer is lost as his account is made; he taps again and gets five codes that work', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await toJoin(page);
  const me = name();
  await page.getByLabel('Handle').fill(me); await page.locator('input[name="passphrase"]').fill(PASS);
  let lost = 0;
  await page.route('**/api/auth/signup', async (r) => { if (lost++) return r.continue(); await r.fetch(); await r.abort(); }); // the server made it; his phone never heard
  const go = joinForm(page).locator('button.primary');
  await go.click(); await expect(joinForm(page).getByRole('alert')).toContainText('Could not reach us. Try again');
  await go.click();
  const panel = page.locator('[data-host-screen="codes"]'), rows = panel.locator('.codes li');
  await expect(rows).toHaveCount(5);
  const codes = await rows.allTextContents();
  await panel.getByRole('button', { name: 'Copy all' }).click();
  await expect(panel).toContainText('Copied. Paste them somewhere only you can open.');
  expect((await page.evaluate(() => navigator.clipboard.readText())).split('\n')).toEqual(codes);
  await expect(panel.getByRole('button', { name: 'Read my codes aloud' })).toBeVisible();
  await expect(panel.locator('button.primary')).toBeDisabled();
  await clean(page);
  await panel.locator('input[type="checkbox"]').check(); await panel.locator('button.primary').click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'avatar');
  await page.goto('/recover');
  await page.getByLabel('Handle').fill(me); await page.getByLabel('Recovery code').fill(codes[2]); await page.getByLabel('New passphrase').fill('another good passphrase');
  await page.getByRole('button', { name: 'Change my passphrase' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("You're back in.");
});

test('N3: when the phone refuses to copy, it says so', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }));
  await toJoin(page);
  await page.getByLabel('Handle').fill(name()); await page.locator('input[name="passphrase"]').fill(PASS);
  await joinForm(page).locator('button.primary').click();
  await page.getByRole('button', { name: 'Copy all' }).click();
  await expect(page.locator('[data-host-screen="codes"]')).toContainText("Your phone didn't let us copy.");
});

test('the joining page cannot load: he is told, help is there, and Try again brings it', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await openGate(page); await page.goto('/?screen=popia'); await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'popia');
  await page.waitForLoadState('networkidle');
  let block = true;
  await page.route('**/_app/**/*.js', (r) => (block ? r.abort() : r.continue()));
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await expect(page.getByRole('alert').filter({ hasText: "This page didn't load." })).toBeVisible();
  await expect(page.locator('.help-badge')).toBeVisible();
  block = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(joinForm(page)).toBeVisible();
});
