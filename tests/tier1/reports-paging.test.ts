import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F-02 (review/findings-crisis.md, crisis tester 19 Dec) — the ENFORCEMENT queue (/moderate) showed the oldest 50 open
 * reports and had no paging: report 51 (a threatening post, say) could not be reached at all. Now: the queue counts every
 * open report and pages through all of them, oldest first, by a cursor (created_at, id), with no gap and no repeat.
 * Real database; synthetic accounts and DM reports (demo targets), decided afterwards so other files see the queue as before.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 reports-paging SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('enforcement queue paging (F-02, Tier 1)', () => {
  let reports: typeof import('../../src/lib/server/reports');
  let id: typeof import('../../src/lib/server/identity');
  let owner: pg.Client;
  let reporter = '';
  const MINE = 'f02_' + randomBytes(4).toString('hex');

  beforeAll(async () => {
    reports = await import('../../src/lib/server/reports');
    id = await import('../../src/lib/server/identity');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    const res = await id.signUp({ handle: 'F2_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    reporter = res.accountId;
    // 120 reports, so the queue spans at least three pages of 50 whatever was already open
    for (let i = 0; i < 120; i++) await reports.fileReport(reporter, { kind: 'dm', ref: `${MINE}_${String(i).padStart(3, '0')}` });
    return async () => {
      const mod = (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
      await owner.query(`UPDATE operational.reports SET status = 'kept', decided_by = $2, decided_at = now(), decision_note = 'test cleanup' WHERE target_ref LIKE $1 AND status = 'open'`, [MINE + '%', mod.id]);
      await owner.end();
    };
  }, 120_000);

  it('the first page says how many are open in all, and that there is more', async () => {
    const page = await reports.openReportsWithSubjects();
    const open = (await owner.query(`SELECT count(*)::int n FROM operational.reports WHERE status = 'open'`)).rows[0].n as number;
    expect(page.items).toHaveLength(50);
    expect(page.total).toBe(open);
    expect(page.next, 'a cursor to the next page').toBeTruthy();
  });

  it('every open report is reachable page by page: oldest first, no gap, no repeat, and the last page has no next', async () => {
    const seen: string[] = []; // report ids (refs repeat: many reports can name the same target)
    const refs: string[] = [];
    const stamps: string[] = [];
    let after: string | null = null;
    for (let guard = 0; guard < 1000; guard++) {
      const page = await reports.openReportsWithSubjects(50, after);
      for (const it of page.items) { seen.push(it.id); refs.push(it.ref); stamps.push(it.createdAt); }
      if (!page.next) break;
      after = page.next;
    }
    const open = (await owner.query(`SELECT id FROM operational.reports WHERE status = 'open'`)).rows.map((r) => r.id as string);
    expect(seen.length, 'no repeat across pages').toBe(new Set(seen).size);
    expect([...seen].sort(), 'no gap: every open report was on some page').toEqual([...open].sort());
    const mine = refs.filter((r) => r.startsWith(MINE));
    expect(mine).toEqual([...mine].sort()); // filed in order, so oldest first keeps them in order
    expect(mine).toHaveLength(120);
    expect([...stamps].sort(), 'oldest first across pages').toEqual(stamps);
  });

  it('a cursor that is not ours is refused (never passed into SQL as is)', async () => {
    for (const bad of ['x', "2026-01-01T00:00:00.000Z|'; DROP TABLE x;--", '|', 'not-a-date|00000000-0000-4000-8000-000000000000']) {
      await expect(reports.openReportsWithSubjects(50, bad)).rejects.toThrow(/cursor/);
    }
  });
});
