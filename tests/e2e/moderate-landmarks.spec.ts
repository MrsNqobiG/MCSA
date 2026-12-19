import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { signInAsDemoModerator } from './targets';

/**
 * F-04 (review/findings-crisis.md, crisis tester 19 Dec): every report's AI section on /moderate was named
 * "AI suggestion for: Report about a post", so two post reports on one page broke axe's landmark-unique. The fix gives
 * each report heading something of its own. Deterministic: two open post reports on synthetic posts are queued here
 * (throwaway database only, as tests/e2e/expert-queue-paging.spec.ts), so the check never depends on what other specs left.
 */
test.describe.configure({ mode: 'serial' });

test('two post reports on one page: every report heading and every AI section name is unique (axe landmark-unique)', async ({ page }) => {
  test.setTimeout(120_000);
  const url = process.env.PG_URL_OWNER;
  test.skip(!url, 'NO DATABASE — this test DID NOT RUN');
  const name = new URL(url!).pathname.slice(1);
  if (!(name.includes('test') || (process.env.GITHUB_ACTIONS === 'true' && name === 'mcsa'))) throw new Error(`refused: "${name}" is not a throwaway test database`);
  test.skip(!(await signInAsDemoModerator(page)), 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  const mark = 'e2ef04_' + randomBytes(4).toString('hex');
  try {
    const author = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [mark])).rows[0].id as string;
    const room = (await db.query(`SELECT id FROM operational.rooms ORDER BY id LIMIT 1`)).rows[0].id as string;
    for (let i = 0; i < 2; i++) {
      const post = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, $2, $3) RETURNING id`, [author, room, `synthetic post ${i} for ${mark}`])).rows[0].id as string;
      // the oldest open reports, so both are on the first page whatever else is queued
      await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, is_demo_target, created_at) VALUES ($1, 'post', $2, false, '2000-01-01T00:00:00Z'::timestamptz + $3 * interval '1 second')`, [author, post, i]);
    }
    expect((await page.goto('/moderate?why=e2e%20landmarks'))?.status()).toBe(200);
    const headings = await page.locator('article[data-report] > h2').allInnerTexts();
    expect(headings.length).toBeGreaterThanOrEqual(2);
    expect(headings.length, 'every report heading is unique').toBe(new Set(headings).size);
    const r = await new AxeBuilder({ page }).withRules(['landmark-unique']).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  } finally {
    const mod = (await db.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    await db.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'test cleanup' WHERE reporter_account_id = (SELECT id FROM operational.accounts WHERE handle = $1) AND status = 'open'`, [mark, mod.id]);
    await db.end();
  }
});
