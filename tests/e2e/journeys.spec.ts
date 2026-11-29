import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';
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
  for (const row of ['account', 'notifications']) {
    const soon = page.locator(`[data-soon="${row}"]`);
    await expect(soon).toContainText('Coming soon');
    expect(await soon.evaluate((e) => e.tagName)).toBe('DIV'); // not a button that does nothing
  }
});

test('a man: Settings → Goals → sets a goal → back to the app', async ({ page, baseURL }) => {
  await signUp(page.context(), baseURL!);
  expect(await places(page)).toEqual(['/tools', '/journal', '/goals', '/firesides', '/directory']);
  await door(page, 'Goals').click();
  await expect(page).toHaveURL(/\/goals$/);
  await helpIsOneTap(page);
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When (a time or a place)').fill('before work');
  await page.getByLabel('I will (one tiny step)').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Save my goal' }).click();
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
    await man.getByRole('button', { name: 'Save my goal' }).click();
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
    await groot.getByRole('button', { name: 'Co-sign this goal' }).click();
    await expect(groot.getByText('Co-signed.')).toBeVisible();
  } finally {
    await manCtx.close(); await grootCtx.close(); await op.end();
  }
});

test('a pro: Settings → Expert desk → the on-call queue; no member or moderator door', async ({ page }) => {
  test.skip(!(await signInAsSyntheticExpert(page)), 'no SEED_MOD_PASSPHRASE — this journey DID NOT RUN');
  expect(await places(page)).toEqual(['/expert', '/directory']);
  await door(page, 'Expert desk').click();
  await expect(page.getByRole('heading', { level: 1, name: 'On-call queue' })).toBeVisible();
  await helpIsOneTap(page);
});

test('a moderator: Settings → Moderator desk and the separate distress queue; never the admin desk', async ({ page }) => {
  test.skip(!(await signInAsDemoModerator(page)), 'no SEED_MOD_PASSPHRASE — this journey DID NOT RUN');
  expect(await places(page)).toEqual(['/moderate', '/review', '/directory']);
  await door(page, 'Moderator desk').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Reports queue' })).toBeVisible();
  await helpIsOneTap(page);
  expect(await places(page)).toContain('/review');
  await door(page, 'Distress queue').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Distress review queue' })).toBeVisible();
});

test('an admin: sign-in lands on the admin desk; Settings → Admin desk → the audit chain check', async ({ page }) => {
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE — this journey DID NOT RUN');
  const next = await page.request.get('/signin/next', { maxRedirects: 0 });
  expect(next.status()).toBe(303);
  expect(next.headers().location).toBe('/admin');
  expect(await places(page)).toEqual(['/admin', '/moderate', '/review', '/directory']);
  await door(page, 'Admin desk').click();
  await expect(page.getByRole('heading', { level: 1, name: 'The house tonight' })).toBeVisible();
  await helpIsOneTap(page);
  await page.getByRole('link', { name: /Audit chain/ }).click();
  await expect(page.getByRole('button', { name: 'Check the chain' })).toBeVisible();
});
