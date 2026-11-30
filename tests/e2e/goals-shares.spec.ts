import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L436 (gate on the /goals privacy fix): his share list now arrives AFTER the page opens, from GET /api/goals/shares.
 * Every state of that read is honest and safe:
 *  - while it is pending he is told it is being checked, and no Share is offered (a goal may already be shared);
 *  - a failure names what failed: no connection, a server too slow, a server answering wrongly; Check again recovers;
 *  - a share whose goal is NOT on this phone (deleted here, or wiped at log-out) is still listed, so he can stop it.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL);
test.skip(!HAVE_DB, 'goals-shares e2e needs the database');

const SHARES = '**/api/goals/shares';

/** a signed-in man with a grootman (seeded directly, as the demo does) and one goal saved on this phone */
async function manWithGoal(page: Page, request: APIRequestContext, origin: string, op: pg.Pool, title: string) {
  const handle = 'GS_' + randomBytes(4).toString('hex');
  const groot = 'GS_' + randomBytes(4).toString('hex');
  // the man signs up in the page's context (his cookie); the grootman through a separate request context (its own jar)
  for (const [ctx, h] of [[page.context().request, handle], [request, groot]] as const) {
    const r = await ctx.post(origin + '/api/auth/signup', {
      data: { handle: h, passphrase: 'correct horse battery staple', role: 'member', acks: [true, true, true], consents: [true, false, false, false] },
      headers: { origin }
    });
    expect(r.ok(), 'signup').toBeTruthy();
  }
  const id = async (h: string) => (await op.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [h])).rows[0].id;
  await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e')`, [await id(handle), await id(groot)]);
  await page.goto(origin + '/goals');
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill(title);
  await page.getByLabel('When (a time or a place)').fill('before work');
  await page.getByLabel('I will (one tiny step)').fill('one small step');
  await page.getByRole('button', { name: 'Save my goal' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(page.locator('details.share')).toHaveCount(1); // ready: he can share
  return handle;
}

test.describe('the share list read on /goals', () => {
  let op: pg.Pool;
  test.beforeAll(() => { op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }); });
  test.afterAll(async () => { await op.end(); });

  test('a server error says the server failed (not his connection), offers no Share, and Check again recovers', async ({ page, request, baseURL }) => {
    await manWithGoal(page, request, baseURL!, op, 'Walk at lunch');
    await page.route(SHARES, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"reason":"unavailable"}' }));
    await page.reload();
    await expect(page.getByText(/our server isn't answering properly right now/)).toBeVisible();
    await expect(page.getByText(/no connection/)).toHaveCount(0);
    await expect(page.locator('details.share')).toHaveCount(0);
    await page.unroute(SHARES);
    await page.getByRole('button', { name: 'Check again' }).click();
    await expect(page.getByRole('status')).toHaveText('Checked. Your shared goals are up to date.');
    await expect(page.locator('details.share')).toHaveCount(1);
    await expect(page.locator('#my-goals')).toBeFocused();
  });

  test('a re-read that fails after a stop never leaves the old share list on screen (no reload)', async ({ page, request, baseURL }) => {
    await manWithGoal(page, request, baseURL!, op, 'Stretch daily');
    await page.locator('details.share summary').first().click();
    await page.locator('input[name="consented"]').check();
    await page.getByRole('button', { name: 'Share this goal' }).click();
    await expect(page.locator('.shared-note')).toContainText('Shared with your grootman.');
    // the next read of the list fails; the stop itself reaches the server
    await page.route(SHARES, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"reason":"unavailable"}' }));
    await page.getByRole('button', { name: 'Stop sharing' }).click();
    await expect(page.getByRole('status')).toHaveText(/Stopped sharing/);
    await expect(page.locator('.shared-note')).toHaveCount(0); // never the stale "Shared with your grootman."
    await expect(page.locator('details.share')).toHaveCount(0); // and no Share while unknown
    await expect(page.getByText(/our server isn't answering properly right now/)).toBeVisible();
    // the goal is still on this phone, so focus lands on it (refreshAfter), never on the page body
    await expect(page.getByRole('heading', { level: 3, name: 'Stretch daily' })).toBeFocused();
  });

  test('no connection says so, and offers no Share', async ({ page, request, baseURL }) => {
    await manWithGoal(page, request, baseURL!, op, 'Read at night');
    await page.route(SHARES, (r) => r.abort('internetdisconnected'));
    await page.reload();
    await expect(page.getByText(/there is no connection/)).toBeVisible();
    await expect(page.locator('details.share')).toHaveCount(0);
  });

  test('while the read is pending he is told it is being checked; a read past the time limit says the server was too slow', async ({ page, request, baseURL }) => {
    await manWithGoal(page, request, baseURL!, op, 'Call my mother');
    let release: () => void = () => {};
    const held = new Promise<void>((res) => { release = res; });
    await page.route(SHARES, async (r) => { await held; await r.fulfill({ status: 503, body: '{}' }).catch(() => {}); });
    await page.reload();
    await expect(page.getByText('Checking which goals you share with a grootman…')).toBeVisible();
    await expect(page.locator('details.share')).toHaveCount(0);
    await expect(page.locator('.shared-note')).toHaveCount(0);
    // the page's own 8 s limit fires first
    await expect(page.getByText(/our server took too long to answer/)).toBeVisible({ timeout: 15_000 });
    release();
  });

  test('a share whose goal is not on this phone is still listed, and he can stop it', async ({ page, request, baseURL }) => {
    const title = 'Drink water ' + randomBytes(2).toString('hex');
    await manWithGoal(page, request, baseURL!, op, title);
    await page.locator('details.share summary').first().click();
    await page.locator('input[name="consented"]').check();
    await page.getByRole('button', { name: 'Share this goal' }).click();
    await expect(page.locator('.shared-note')).toContainText('Shared with your grootman.');
    // deleting it here says the grootman's copy stays, and does NOT stop the share
    await page.getByRole('button', { name: `Delete the goal: ${title}` }).click();
    await expect(page.locator('#confirm-q')).toContainText('the shared copy stays until you press Stop sharing');
    await page.getByRole('button', { name: 'Yes, delete this goal' }).click();
    const orphans = page.getByRole('region', { name: 'Shared goals not on this phone' });
    await expect(orphans).toContainText(title);
    await orphans.getByRole('button', { name: `Stop sharing: ${title}` }).click();
    await expect(page.getByText(/Stopped sharing/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Shared goals not on this phone' })).toHaveCount(0);
  });
});

test('L654 (gate 4): a share that never answers does not lock the buttons forever; he is told, and can try again', async ({ page, request, baseURL }) => {
  const op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  try {
    await manWithGoal(page, request, baseURL!, op, 'Drink water');
    await page.route('**/goals?/share', () => { /* never answered */ });
    await page.locator('details.share summary').first().click();
    await page.locator('input[name="consented"]').check();
    await page.getByRole('button', { name: 'Share this goal' }).click();
    await expect(page.getByRole('status')).toHaveText('One moment…');
    await expect(page.getByRole('status')).toContainText('no answer in time', { timeout: 25_000 });
    await page.unroute('**/goals?/share');
    await page.locator('details.share summary').first().click();
    await expect(page.getByRole('button', { name: 'Share this goal' })).toBeEnabled();
  } finally { await op.end(); }
});
