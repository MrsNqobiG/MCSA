import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import pg from 'pg';
import { exportEvidenceFile, signInAsSyntheticAdmin } from './targets';

/**
 * L370 (operator 11 Nov, relayed by session B: "I wanna demo everything"): two security features that had no screen get
 * one, on the admin's security console.
 *  - The lockdown's readiness (L368): with fewer than two admins able to end a lockdown, the page says the fixed rule
 *    will not start one, and that a lockdown started by hand could not be ended.
 *  - "Check an evidence file": the exported file is checked IN THE BROWSER (Web Crypto, the same rules as
 *    tools/verify-evidence.mjs); a whole file says Verified with both ends; one entry changed says Broken at its position.
 * Needs the database; synthetic admin only.
 */
const ableToVote = async () => {
  const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await c.connect();
  try { return (await c.query(`SELECT count(*)::int n FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL AND mfa_enrolled_at IS NOT NULL`)).rows[0].n as number; } finally { await c.end(); }
};

test('the console says when a lockdown could not be ended; an exported evidence file is checked in the browser', async ({ browser }) => {
  test.setTimeout(180_000);
  const ctx = await browser.newContext({ acceptDownloads: true });
  try {
    const page = await ctx.newPage();
    test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), 'NO DATABASE — this test DID NOT RUN');
    await page.goto('/admin/security');
    const n = await ableToVote();
    if (n < 2) await expect(page.getByTestId('lockdown-readiness')).toContainText(`Only ${n} admin`);
    else await expect(page.getByTestId('lockdown-readiness')).toHaveCount(0);

    // export today's evidence, then check it on the new page
    await page.locator('#ev-to').fill(new Date(Date.now() + 864e5).toISOString().slice(0, 10));
    await page.locator('#ev-reason').fill('synthetic demo of the checker');
    // GC15: a refusal is said on the page, and nothing pretends to have been saved
    await page.route('**/admin/security/evidence', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: '{"message":"synthetic refusal"}' }), { times: 1 });
    await page.getByRole('button', { name: 'Export the evidence file' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'The file was not exported. synthetic refusal' })).toBeVisible();
    const file = await exportEvidenceFile(page);
    expect(new URL(page.url()).pathname, 'he stays on the console').toBe('/admin/security');
    await page.getByRole('link', { name: 'Check an evidence file' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check an evidence file');
    await page.getByLabel('Evidence file (.json)').setInputFiles(file);
    await expect(page.getByTestId('evidence-result')).toContainText(/^Verified: \d+ entries/);
    await expect(page.locator('main')).toContainText('First entry');

    // one entry changed: broken at its chain position
    const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
    expect(pack.entries.length).toBeGreaterThan(1);
    pack.entries[1].meta = '{"changed": true}';
    await page.getByLabel('Evidence file (.json)').setInputFiles({ name: 'changed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pack)) });
    await expect(page.getByTestId('evidence-result')).toContainText(`Broken at chain position ${pack.entries[1].chainSeq}: this entry was changed after it was chained`);
    // not an evidence file at all
    await page.getByLabel('Evidence file (.json)').setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"hello": 1}') });
    await expect(page.getByTestId('evidence-result')).toContainText('Not verified: not an mcsa-audit-evidence/v1 file');
  } finally {
    await ctx.close();
  }
});

test('the checker page is for admins only', async ({ page }) => {
  const res = await page.goto('/admin/security/verify', { waitUntil: 'commit' });
  expect(new URL(page.url()).pathname === '/admin/security/verify' && res?.status() === 200).toBe(false);
});
