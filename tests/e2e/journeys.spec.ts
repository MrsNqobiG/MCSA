import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert, pressInView } from './targets';
import { NUMBERS } from './lines';

/**
 * J1 (Dec 1: "a fully working app") — one real path per role, walked from INSIDE the app: Settings → "Your places" → the
 * role's own page → the role's one real action. Before J1 none of these pages was linked from the app. Each page still
 * checks the role on the server (staff-authz.spec.ts, admin-chain.spec.ts); these tests prove the way in exists, shows
 * only that role's doors, and that help is one tap away at every step.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL);
test.skip(!HAVE_DB, 'NO DATABASE — the journeys DID NOT RUN');

async function signUp(ctx: BrowserContext, origin: string): Promise<string> {
  const handle = 'J_' + randomBytes(4).toString('hex');
  const r = await ctx.request.post(origin + '/api/auth/signup', {
    data: { handle, passphrase: 'correct horse battery staple', role: 'member', acks: [true, true, true], consents: [true, false, false, false] },
    headers: { origin }
  });
  expect(r.ok(), 'signup').toBeTruthy();
  return handle;
}
/** open Settings inside the app, once the session check has answered, and return the doors shown */
async function places(page: Page): Promise<string[]> {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'settings');
  const nav = page.getByRole('navigation', { name: 'Your places' });
  await expect(nav).toBeVisible();
  return nav.locator('a[data-door]').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
}
const door = (page: Page, title: string) => page.getByRole('navigation', { name: 'Your places' }).getByRole('link', { name: new RegExp('^' + title) });
/** help is one tap away on this page */
async function helpIsOneTap(page: Page) {
  const here = page.url();
  await page.locator('a[href="/help"]').first().click();
  await expect(page.locator(NUMBERS)).toBeVisible();
  await page.goto(here);
}

test('signed out: Settings shows no doors, and what is not built is marked, not tappable', async ({ page }) => {
  await page.goto('/?screen=settings');
  await expect(page.getByRole('navigation', { name: 'Your places' })).toHaveCount(0);
  await expect(page.locator('[data-notifications-link]')).toHaveAttribute('href', '/settings/notifications'); // G34: built
  for (const row of ['account']) {
    const soon = page.locator(`[data-soon="${row}"]`);
    await expect(soon).toContainText('Coming soon');
    expect(await soon.evaluate((e) => e.tagName)).toBe('DIV'); // not a button that does nothing
  }
});

test('a man: Settings → Goals → sets a goal → back to the app', async ({ page, baseURL }) => {
  await signUp(page.context(), baseURL!);
  expect(await places(page)).toEqual(['/welcome/card', '/tools', '/journal', '/safety-plan', '/goals', '/firesides', '/welcome/tour', '/welcome/install', '/directory']);
  await door(page, 'Goals').click();
  await expect(page).toHaveURL(/\/goals$/);
  await helpIsOneTap(page);
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When (a time or a place)').fill('before work');
  await page.getByLabel('I will (one tiny step)').fill('walk to the taxi rank');
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await expect(page.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the app' }).click();
  await expect(page.locator('.phone')).toBeVisible();
});

test('a grootman: Settings → Your men → his man → co-signs the shared goal; the man he mentors has no such door', async ({ browser, baseURL }) => {
  const origin = baseURL!;
  const op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  const manCtx = await browser.newContext({ ignoreHTTPSErrors: true });
  const grootCtx = await browser.newContext({ ignoreHTTPSErrors: true });
  try {
    const manHandle = await signUp(manCtx, origin);
    const grootHandle = await signUp(grootCtx, origin);
    const idOf = async (h: string) => (await op.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [h])).rows[0].id;
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e')`, [await idOf(manHandle), await idOf(grootHandle)]);

    const man = await manCtx.newPage();
    expect(await places(man)).not.toContain('/grootman');
    await door(man, 'Goals').click();
    await man.getByRole('button', { name: 'Set a goal' }).click();
    await man.getByLabel('Body & fitness').check();
    await man.getByLabel('Your goal, in your own words').fill('Stretch daily');
    await man.getByLabel('When (a time or a place)').fill('at sunrise');
    await man.getByLabel('I will (one tiny step)').fill('stretch for two minutes');
    await pressInView(man.getByRole('button', { name: 'Save my goal' }));
    await man.locator('details.share summary').first().click();
    await man.locator('input[name="consented"]').check();
    await man.getByRole('button', { name: 'Share this goal' }).click();
    await expect(man.getByRole('status')).toHaveText(/Shared with your grootman/);

    const groot = await grootCtx.newPage();
    expect(await places(groot)).toContain('/grootman');
    await door(groot, 'Your men').click();
    await expect(groot.getByRole('heading', { name: 'Your men' })).toBeVisible();
    await helpIsOneTap(groot);
    await groot.getByRole('link', { name: new RegExp(manHandle) }).click();
    await expect(groot.getByRole('heading', { name: 'Stretch daily' })).toBeVisible();
    await groot.getByRole('link', { name: 'Stretch daily' }).click();
    await groot.getByRole('button', { name: 'Co-sign', exact: true }).click();
    await expect(groot.getByText('Co-signed. He will see it.')).toBeVisible();
  } finally {
    await manCtx.close(); await grootCtx.close(); await op.end();
  }
});

test.describe.configure({ timeout: 240_000 }); // a staff sign-in may wait for a fresh code, twice

test('a pro: Settings → Expert desk → the on-call queue; no member or moderator door', async ({ page }) => {
  test.skip(!process.env.SEED_MOD_PASSPHRASE, 'no SEED_MOD_PASSPHRASE — this journey DID NOT RUN');
  expect(await signInAsSyntheticExpert(page), 'the pro signs in (a failed sign-in is a failure, never a skip)').toBeTruthy();
  expect(await places(page)).toEqual(['/expert', '/review', '/directory']);
  await door(page, 'Expert desk').click();
  await expect(page.getByRole('heading', { level: 1, name: 'On-call queue' })).toBeVisible();
  await helpIsOneTap(page);
  // review (J6, J7): his sign-in lands on this desk, so it must lead back to the app and his other places
  await expect(page.locator('[data-app-link]')).toHaveAttribute('href', '/?screen=settings');
  await page.locator('[data-app-link]').click();
  await expect(page).toHaveURL(/\/\?screen=settings$/);
  expect(await places(page)).toContain('/review');
});

test('a moderator: Settings → Moderator desk and the separate distress queue; never the admin desk', async ({ page }) => {
  test.skip(!process.env.SEED_MOD_PASSPHRASE, 'no SEED_MOD_PASSPHRASE — this journey DID NOT RUN');
  expect(await signInAsDemoModerator(page), 'the moderator signs in (a failed sign-in is a failure, never a skip)').toBe(true);
  expect(await places(page)).toEqual(['/moderate', '/review', '/directory']);
  await door(page, 'Moderator desk').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Reports queue' })).toBeVisible();
  await helpIsOneTap(page);
  expect(await places(page)).toContain('/review');
  await door(page, 'Distress queue').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Distress review queue' })).toBeVisible();
  // J5: a staff page is not a dead end: one link back to the app, where his places are
  await page.locator('[data-app-link]').click();
  await expect(page.getByRole('navigation', { name: 'Your places' })).toBeVisible();
  await door(page, 'Moderator desk').click();
  await expect(page.locator('[data-app-link]')).toBeVisible();
});

test('an admin: sign-in lands on the admin desk; Settings → Admin desk → the audit chain check', async ({ page }) => {
  expect(await signInAsSyntheticAdmin(page), 'the admin signs in (a failed sign-in is a failure, never a skip)').toBeTruthy();
  const next = await page.request.get('/signin/next', { maxRedirects: 0 });
  expect(next.status()).toBe(303);
  expect(next.headers().location).toBe('/admin');
  expect(await places(page)).toEqual(['/admin', '/moderate', '/review', '/directory']);
  await door(page, 'Admin desk').click();
  await expect(page.getByRole('heading', { level: 1, name: 'The house tonight' })).toBeVisible();
  await helpIsOneTap(page);
  // the desk itself leads on to the queues and back to the app (review: sign-in lands here, so it must not be a dead end)
  for (const href of ['/moderate', '/review', '/']) await expect(page.locator(`main a[href="${href}"]`)).toBeVisible();
  await page.locator('main a[href="/moderate"]').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Reports queue' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: /Audit chain/ }).click();
  await expect(page.getByRole('button', { name: 'Check the chain' })).toBeVisible();
});

test('a man who has JUST joined in the app sees his places without a reload', async ({ page }) => {
  const handle = 'J_' + randomBytes(4).toString('hex');
  await page.goto('/');
  await page.locator('[data-action="goRole"]').click();
  await page.locator('[data-action="goPopiaMember"]').click();
  await page.locator('[data-action="on28.skip"]').click(); // F22: the short story comes before the notice
  await expect(page.locator('[data-action="pc.toggle"]').first()).toBeVisible(); // all() does not wait for the notice
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click();
  await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await page.locator('[data-host-screen="codes"] button.primary').click();
  await page.locator('[data-action="goHome"]:visible').first().click();
  await page.locator('[data-action="n99.skip"]').click(); // F22: the walk-out, once
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  // in the app, no reload: You → Settings
  await page.locator('[data-action="tb.go"]', { hasText: 'You' }).click();
  await page.locator('[data-action="goSettings"]').first().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'settings');
  await expect(page.getByRole('navigation', { name: 'Your places' }).locator('a[data-door="/goals"]')).toBeVisible();
});
