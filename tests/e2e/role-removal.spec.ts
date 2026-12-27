import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F183 (N72, MD-25), F189 (PR-47) — an admin takes a role away with a reason; the person is signed out, comes back as a man and reads why. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('the role ends at once, for him and for men', async ({ page, browser, baseURL }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: 320, height: 640 });
  const ec = await browser.newContext({ viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' });
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const admin = await signInAsSyntheticAdmin(page); expect(admin).toBeTruthy(); expect((await ec.request.get('/expert/bookings')).status()).toBe(200);
    await page.goto('/admin/access'); await expect(page.locator('li', { hasText: admin as string }).first()).toContainText('This is you.');
    const row = page.locator('li', { hasText: `Take the role away from ${expert}` }); await row.getByText(`Take the role away from ${expert}`, { exact: true }).click(); await clean(page);
    await row.getByLabel('Why').fill('synthetic: left the team'); await row.getByRole('button', { name: 'Take the role away' }).click();
    await expect(page.getByRole('status')).toContainText('Done. The role is taken away'); await expect(row).toHaveCount(0); await expect(page.locator('li', { hasText: expert as string })).toContainText('synthetic: left the team'); await clean(page);
    expect((await ec.request.get('/expert/bookings')).status()).toBe(403); expect((await ec.request.get('/staff/ended')).status()).toBe(401); // signed out everywhere
    const { default: pg } = await import('pg'), { randomBytes } = await import('node:crypto'), sid = randomBytes(32).toString('base64url'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    try { await db.query(`INSERT INTO operational.sessions (id, account_id, expires_at) SELECT $1, id, now() + interval '1 hour' FROM operational.accounts WHERE handle = $2`, [sid, expert]); } finally { await db.end(); }
    const kept = (await page.context().cookies()).find((c) => c.httpOnly)!; await ec.addCookies([{ ...kept, value: sid }]); // he signs in again
    await e.goto('/?screen=notifs'); await expect(e.locator('main')).toContainText('Your staff role has ended.');
    await e.goto('/staff/ended'); await expect(e.locator('main')).toContainText('synthetic: left the team'); await expect(e.locator('main')).not.toContainText(admin as string); await clean(e);
    expect((await ec.request.get('/expert/bookings')).status()).toBe(403);

    // F189 (PR-47): he asks once; the admin who did it can't answer; another admin says it changes, and his papers are checked again first
    await e.getByLabel('What should they know?').fill('synthetic: I was in hospital\nthat week'); await e.getByRole('button', { name: 'Ask for a second look' }).click();
    await expect(e.getByRole('status')).toContainText('Sent.'); await expect(e.locator('main')).toContainText('It has no answer yet.'); await expect(e.getByRole('button', { name: 'Ask for a second look' })).toHaveCount(0); await clean(e);
    const taken = page.locator('li', { hasText: 'synthetic: I was in hospital' }).filter({ hasText: expert as string });
    await page.goto('/admin/access'); await expect(taken).toContainText('a different admin answers'); await expect(taken.getByRole('button')).toHaveCount(0);
    await page.context().clearCookies(); expect(await signInAsSyntheticAdmin(page)).toBeTruthy(); await page.goto('/admin/access'); await clean(page);
    await taken.getByLabel('It changes').check(); await taken.getByLabel('Why (he reads this)').fill('synthetic: a mistake'); await taken.getByRole('button', { name: /^Send the answer/ }).click();
    await expect(page.getByRole('status')).toContainText('whose papers a person checks'); await expect(taken).toContainText('The decision changes.');
    await e.goto('/staff/ended'); await expect(e.locator('main')).toContainText('The decision changes.'); await expect(e.locator('main')).toContainText('synthetic: a mistake'); await clean(e);
    expect((await ec.request.get('/expert/bookings', { maxRedirects: 0 })).status()).not.toBe(200); // nothing opens until a person has checked him
  } finally { await ec.close(); }
});

test('MD-25: a paused moderator reads why, asks once, and a different admin gives the access back', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const { default: pg } = await import('pg'), { randomBytes } = await import('node:crypto'), me = 'pm_' + randomBytes(4).toString('hex'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), mc = await browser.newContext({ viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' }), m = await mc.newPage(); await db.connect();
  const signIn = async () => { const sid = randomBytes(32).toString('base64url'); await db.query(`INSERT INTO operational.sessions (id, account_id, expires_at) SELECT $1, id, now() + interval '1 hour' FROM operational.accounts WHERE handle = $2`, [sid, me]); const c = (await mc.cookies()).find((x) => x.httpOnly) ?? (await page.context().cookies()).find((x) => x.httpOnly)!; await mc.addCookies([{ ...c, value: sid }]); };
  try {
    const first = await signInAsSyntheticAdmin(page); expect(first).toBeTruthy(); await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, 'moderator', 'x', 'x')`, [me]); await signIn(); expect((await mc.request.get('/moderate/bans')).status()).toBe(200);
    await page.goto('/admin/access'); const row = page.locator('li', { hasText: `Pause the access of ${me}` }); await row.getByText(`Pause the access of ${me}`).click(); await clean(page);
    await row.getByRole('textbox', { name: `Why you pause ${me}` }).fill('synthetic: we look into something'); await row.getByRole('button', { name: 'Pause the access' }).click(); await expect(page.getByRole('status')).toContainText('The access is paused');
    const held = page.locator('li details', { hasText: `End the pause of ${me}` }); await held.getByText(`End the pause of ${me}`).click(); await expect(held).toContainText('only a different admin'); await expect(held.getByLabel('Give the access back')).toHaveCount(0); await clean(page);
    expect((await mc.request.get('/staff/ended')).status()).toBe(401); await signIn(); expect((await mc.request.get('/moderate/bans')).status()).toBe(403);
    await m.goto('/staff/ended'); await expect(m.locator('main')).toContainText('An admin paused your access as a moderator'); await expect(m.locator('main')).toContainText('synthetic: we look into something'); await expect(m.locator('main')).not.toContainText(first as string); await expect(m.locator('main')).toContainText('handed to the other moderators'); await clean(m);
    await page.context().clearCookies(); expect(await signInAsSyntheticAdmin(page)).toBeTruthy(); await page.goto('/admin/access'); await held.getByText(`End the pause of ${me}`).click();
    await held.getByLabel('Give the access back').check(); await held.getByLabel('Why').fill('synthetic: all clear'); await held.getByRole('button', { name: `Save for ${me}` }).click(); await expect(page.getByRole('status')).toContainText('The access is back'); await clean(page);
    await signIn(); expect((await mc.request.get('/moderate/bans')).status()).toBe(200); await m.goto('/staff/ended'); await expect(m.locator('main')).toContainText('Your access came back'); await clean(m);
  } finally { await mc.close(); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [me]); await db.end(); }
});
