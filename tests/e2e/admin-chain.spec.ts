import { test, expect, type APIRequestContext } from '@playwright/test';
import pg from 'pg';
import { signInAsDemoModerator, signInAsSyntheticAdmin, submitForm } from './targets';

/**
 * L351 — N73 "Audit chain verify", as an admin meets it. Only an admin reaches it (server-side, authz.ts): signed out
 * and as a moderator the server refuses the page AND the action (a POST that passes the CSRF check, so the refusal is
 * the role's), and no check is logged. The admin presses "Check the chain" and sees intact, how many entries were
 * checked and when; on the next visit, "Last recorded check". The page says what "intact" means. Needs the database.
 */
const checksLogged = async () => {
  const c = new pg.Client({ connectionString: process.env.PG_URL_AUDIT });
  await c.connect();
  try { return (await c.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'audit.chain_checked'`)).rows[0].n as number; } finally { await c.end(); }
};
// a same-origin form POST, so SvelteKit's CSRF check lets it through and the action itself must refuse it
const postCheck = (req: APIRequestContext, baseURL: string) => req.post('/admin/chain?/check', { headers: { origin: baseURL }, form: {} });

test('signed out, the chain check page and its action are refused by the server, and nothing is checked', async ({ page, baseURL }) => {
  test.skip(!process.env.PG_URL_AUDIT, 'NO DATABASE — this test DID NOT RUN');
  expect((await page.goto('/admin/chain'))?.status()).toBe(403);
  const before = await checksLogged();
  expect((await postCheck(page.request, baseURL!)).status()).toBe(403);
  expect(await checksLogged()).toBe(before);
});

test('a moderator, fully signed in, is refused the page and the action: the chain check is for admins', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    expect((await page.goto('/moderate?why=e2e%20admin%20check'))?.status(), 'a complete staff session (second factor done)').toBe(200);
    const res = await page.goto('/admin/chain');
    expect(res?.status()).toBe(403);
    await expect(page.locator('body')).not.toContainText('Check the chain');
    const before = await checksLogged();
    expect((await postCheck(page.request, baseURL!)).status()).toBe(403);
    expect(await checksLogged()).toBe(before);
  } finally {
    await ctx.close();
  }
});

test('an admin checks the chain: intact, the count and the time; the next visit shows the last recorded check', async ({ browser }) => {
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE — this test DID NOT RUN');
    const res = await page.goto('/admin/chain');
    expect(res?.status()).toBe(200);
    expect(res?.headers()['cache-control']).toContain('no-store');
    await expect(page.locator('main')).toContainText('Intact means nothing written was changed. It does not mean nothing is missing.');
    await submitForm(page, page.getByRole('button', { name: 'Check the chain' }));
    const result = page.locator('.result');
    await expect(result).toHaveAttribute('role', 'status');
    await expect(result).toContainText(/^Intact\. \d+ entries checked, .*\d{1,2}:\d{2}/);
    const n = Number(/(\d+) entries/.exec(await result.innerText())![1]);
    expect(n).toBeGreaterThan(0);
    await page.goto('/admin/chain');
    await expect(page.locator('.last')).toContainText(/^Last recorded check .*: intact, \d+ entries\.$/);
  } finally {
    await ctx.close();
  }
});
