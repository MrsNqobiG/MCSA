import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator, signInAsSyntheticExpert } from './targets';

/**
 * Tester (gemini/crisis-tests, 20 Dec): adversarial e2e for GH1 /privacy/receipts and GH2 /moderate/decisions.
 * Synthetic accounts only. Needs the database and SEED_MOD_PASSPHRASE.
 */
const signup = async (page: Page) => {
  await page.goto('/');
  const handle = 'ghx_' + Math.random().toString(36).slice(2, 8);
  const s = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  expect(s).toBe(200);
  return handle;
};
const axe320 = async (page: Page) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
};

test('a verified expert typing the address is refused by the server, page and data endpoint', async ({ page }) => {
  expect(await signInAsSyntheticExpert(page)).toBeTruthy();
  expect((await page.goto('/moderate/decisions?why=curious'))?.status()).toBe(403);
  const data = await page.request.get('/moderate/decisions/__data.json?why=curious');
  expect(data.status()).toBe(403);
  expect(Object.keys(await data.json())).toEqual(['message']); // L822: nothing but the refusal
});

test('receipts: two men, each sees only his own; no address parameter can name the other', async ({ browser }) => {
  const ctxA = await browser.newContext(); const a = await ctxA.newPage();
  const ha = await signup(a);
  const ctxB = await browser.newContext(); const pb = await ctxB.newPage(); const hb = await signup(pb);
  for (const q of ['', `?handle=${hb}`, `?account=${hb}`, `?before=r1&handle=${hb}`]) {
    const raw = await (await a.request.get(`/privacy/receipts/__data.json${q}`)).text();
    expect(raw, q).not.toContain(hb);
  }
  await a.goto('/privacy/receipts');
  await expect(a.locator('main')).not.toContainText(hb);
  await expect(a.locator('main')).not.toContainText(ha); // his own handle is not needed on a receipt either
  await axe320(a);
  await ctxA.close(); await ctxB.close();
});

test('decisions: log with decided items passes axe at 320 px; an out-of-range cursor is an honest page, not a 500', async ({ page }) => {
  // two decided synthetic reports so the populated log, not only the empty state, is audited
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, is_demo_target, status, decided_by, decided_at, decision_note)
      SELECT (SELECT id FROM operational.accounts WHERE role='member' LIMIT 1), 'dm', 'thabo', true, 'kept',
             (SELECT id FROM operational.accounts WHERE role='moderator' LIMIT 1), now(), 'synthetic note' FROM generate_series(1,2)`);
  } finally { await db.end(); }
  expect(await signInAsDemoModerator(page)).toBe(true);
  await page.goto('/moderate/decisions?why=tester%20audit');
  await expect(page.locator('main')).toContainText('synthetic note');
  await axe320(page);
  const big = `d9999999999999999999.00000000-0000-4000-8000-000000000000`;
  const res = await page.goto(`/moderate/decisions?why=tester%20audit&before=${big}`);
  expect(res?.status(), 'a cursor the regex accepts but bigint cannot hold').toBe(200);
});
