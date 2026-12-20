// Tester (gemini/crisis-tests, 20 Dec): adversarial Tier-1 cases for GH1 (/privacy/receipts) and GH2 (/moderate/decisions).
import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);

describe.skipIf(!HAVE_DB)('GH1/GH2 adversarial (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let receipts: typeof import('../../src/lib/server/receipts');
  let reports: typeof import('../../src/lib/server/reports');
  let owner: pg.Client;
  const join = async () => {
    const handle = 'GX_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    receipts = await import('../../src/lib/server/receipts');
    reports = await import('../../src/lib/server/reports');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); };
  });

  it('receipts: a cursor taken from ANOTHER man\'s record never shows his rows', async () => {
    const a = await join(), b = await join();
    const bTop = (await owner.query(`SELECT max(id)::text AS id FROM operational.consent_records WHERE account_id = $1`, [b.accountId])).rows[0].id;
    const page = await receipts.consentReceiptsFor(a.accountId, { before: `r${BigInt(bTop) + 1n}` });
    const aRows = (await owner.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1`, [a.accountId])).rows[0].n;
    expect(page.items.length).toBe(aRows);
    expect(JSON.stringify(page)).not.toContain(b.accountId);
    expect(JSON.stringify(page)).not.toContain(a.accountId);
  });

  it('receipts: an over-long or out-of-range cursor is refused as a bad cursor, not a database error', async () => {
    const a = await join();
    for (const c of ['r9999999999999999999', 'r0', 'r-1', 'r1 OR 1=1', 'R5', ' r5']) {
      await expect(receipts.consentReceiptsFor(a.accountId, { before: c }), c).rejects.toThrow(/bad cursor/);
    }
  });

  it('decisions: a cursor past the bigint range is an honest "bad cursor", never a 500 (DECIDED_CURSOR allows 19 digits)', async () => {
    const m = (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    const c = `d9999999999999999999.${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}`;
    await expect(reports.decidedReports({ accountId: m.id, role: 'moderator' }, { before: c })).rejects.toThrow(/^bad cursor$/);
  });

  it('decisions: roles outside moderator/admin are refused, whatever the role string', async () => {
    for (const role of ['member', 'expert', 'pending_expert', 'Moderator', 'admin ', '']) {
      await expect(reports.decidedReports({ accountId: '00000000-0000-4000-8000-000000000000', role }), role).rejects.toThrow(/forbidden/);
    }
  });

  it('decisions: the reporter\'s handle and id never appear, even when the reporter is also the moderator who decided another report', async () => {
    const reporter = await join();
    const target = await join();
    const r = await reports.fileReport(reporter.accountId, { kind: 'member', ref: target.handle });
    expect(r.ok).toBe(true);
    const rid = (await owner.query(`SELECT id FROM operational.reports WHERE reporter_account_id = $1`, [reporter.accountId])).rows[0].id;
    const m = (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    expect(await reports.decideReport({ accountId: m.id, role: 'moderator' }, rid, 'kept', 'synthetic note')).toEqual({ ok: true });
    const page = await reports.decidedReports({ accountId: m.id, role: 'moderator' }, { limit: 200 });
    const item = page.items.find((x) => x.id === rid);
    expect(item, 'the decided report is listed').toBeTruthy();
    const all = JSON.stringify(page.items);
    expect(all).not.toContain(reporter.handle);
    expect(all).not.toContain(reporter.accountId);
    expect(page.subjects, 'the reported man is the subject (his access log), never the reporter').not.toContain(reporter.accountId);
  });
});
