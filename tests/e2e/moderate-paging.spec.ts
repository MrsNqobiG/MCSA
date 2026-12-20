import { test, expect } from '@playwright/test';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { signInAsDemoModerator } from './targets';

/**
 * F-02 (review/findings-crisis.md, crisis tester 19 Dec): /moderate showed the oldest 50 open reports and had no paging,
 * so report 51 could not be reached. Now the queue line counts every open report and plain links page through the rest,
 * oldest first. Serial, one file: a report filed or decided by another spec mid-walk would shift the pages.
 * The 60 reports are synthetic DM reports (demo targets), inserted and then decided ONLY on a throwaway database:
 * a name containing "test", or exactly "mcsa" on GitHub's own runner (as tests/e2e/expert-queue-paging.spec.ts).
 */
test.describe.configure({ mode: 'serial' });

function ownerOnThrowaway(): pg.Client | null {
  const url = process.env.PG_URL_OWNER;
  if (!url) return null;
  const name = new URL(url).pathname.slice(1);
  const throwaway = name.includes('test') || (process.env.GITHUB_ACTIONS === 'true' && name === 'mcsa');
  if (!throwaway) throw new Error(`refused: "${name}" is not a throwaway test database`);
  return new pg.Client({ connectionString: url });
}

test('past 50 open reports: the line counts them all and every one is reachable page by page', async ({ page }) => {
  test.setTimeout(180_000);
  const db = ownerOnThrowaway();
  test.skip(!db, 'NO DATABASE — this test DID NOT RUN');
  test.skip(!(await signInAsDemoModerator(page)), 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await db!.connect();
  const mark = 'e2ef02_' + randomBytes(4).toString('hex');
  try {
    const reporter = (await db!.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [mark])).rows[0].id as string;
    const ids = (await db!.query(
      `INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, is_demo_target, created_at)
       SELECT $1, 'dm', $2 || '_' || lpad(g::text, 3, '0'), true, now() - interval '1 hour' + g * interval '1 second' FROM generate_series(1, 60) g RETURNING id`,
      [reporter, mark])).rows.map((r) => r.id as string);
    const open = (await db!.query(`SELECT count(*)::int n FROM operational.reports WHERE status = 'open'`)).rows[0].n as number;

    expect((await page.goto('/moderate?why=e2e%20report%20paging'))?.status()).toBe(200);
    await expect(page.locator('[data-report-count]')).toHaveText(new RegExp(`^${open} reports waiting`));
    const seen: string[] = [];
    for (let guard = 0; guard < 50; guard++) {
      const pageIds = (await page.locator('article[data-report]').evaluateAll((els) => els.map((e) => e.getAttribute('data-report') as string)));
      expect(pageIds.length, 'at most 50 reports on a page').toBeLessThanOrEqual(50);
      seen.push(...pageIds);
      const next = page.locator('a[data-reports-next]');
      if (!(await next.count())) break;
      const href = (await next.getAttribute('href'))!;
      const after = new URLSearchParams(href.split('?')[1]).get('after')!;
      await next.click();
      await page.waitForURL((u) => u.searchParams.get('after') === after); // the NEW page, not the one still showing
    }
    expect(seen.length, 'no report shown twice').toBe(new Set(seen).size);
    expect(seen.length, 'every open report reached').toBe(open);
    for (const id of ids) expect(seen, `report ${id} reachable`).toContain(id);
    // a forged page link is refused plainly, never a server error
    expect((await page.goto('/moderate?why=e2e&after=nonsense'))?.status()).toBe(400);
  } finally {
    const mod = (await db!.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    await db!.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'test cleanup' WHERE target_ref LIKE $1 AND status = 'open'`, [mark + '%', mod.id]);
    await db!.end();
  }
});
