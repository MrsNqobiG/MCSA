import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomUUID as id } from 'node:crypto';

/** L778 — Reports, the gaps mutation testing found (Tier 1, real database). */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 reports-edges SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('reports at the edges (Tier 1)', () => {
  let reports: typeof import('../../src/lib/server/reports'), op: pg.Pool;
  const mine: string[] = []; // taken away again: the moderators' list shows the 50 oldest, and other tests look for theirs in it
  beforeAll(async () => {
    reports = await import('../../src/lib/server/reports');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => {
      const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
      await owner.query('DELETE FROM operational.reports WHERE target_ref = ANY($1)', [mine]);
      await Promise.all([op.end(), owner.end()]);
    };
  });

  it('a post address that is not one is "not found", never a fault', async () => {
    for (const ref of [`${id()}x`, `x${id()}`, 'x', '']) expect(await reports.fileReport(id(), { kind: 'post', ref })).toEqual({ ok: false, reason: 'not_found' });
  });

  it('the open list gives as many as asked for, oldest first', async () => {
    const he = (await op.query('SELECT id FROM operational.accounts LIMIT 1')).rows[0].id;
    for (let i = 0; i < 2; i++) { mine.push(`nobody_${id().slice(0, 8)}`); expect((await reports.fileReport(he, { kind: 'member', ref: mine[i] })).ok).toBe(true); }
    const two = await reports.openReports(2);
    expect(two).toHaveLength(2);
    expect(two[0].createdAt <= two[1].createdAt).toBe(true);
    expect((await reports.openReports(1)).map((r) => r.id)).toEqual([two[0].id]);
  });

  it('says how many are open in all, however many the list shows, and the staff summary counts every one (L791)', async () => {
    const he = (await op.query('SELECT id FROM operational.accounts LIMIT 1')).rows[0].id;
    const many = Array.from({ length: 205 }, () => `nobody_${id().slice(0, 13)}`);
    mine.push(...many);
    await op.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref) SELECT $1, 'member', x FROM unnest($2::text[]) x`, [he, many]);
    const open = (await op.query(`SELECT count(*)::int AS n FROM operational.reports WHERE status = 'open'`)).rows[0].n;
    const page = await reports.openReportsWithSubjects();
    expect(page.items).toHaveLength(50);
    expect([page.total, await reports.openReportCount()]).toEqual([open, open]);
    const { staffSummary } = await import('../../src/lib/server/staff-summary');
    const s = await staffSummary({ accountId: he, role: 'moderator', mfaEnrolled: true } as never);
    expect(s?.moderate?.reports).toBe(open);
  });

  it('the decision log refuses a page address with something before or after it', async () => {
    const mod = { accountId: id(), role: 'moderator' }, good = `d1767225600000000.${id()}`;
    expect((await reports.decidedReports(mod, { before: good })).items).toBeInstanceOf(Array);
    for (const before of [`x${good}`, `${good}x`]) await expect(reports.decidedReports(mod, { before })).rejects.toThrow('bad cursor');
  });
});
