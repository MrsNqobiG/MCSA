import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L402 pre-gate (mutation testing on grootman.ts): sharing a goal and stopping a share are each all-or-nothing. A failure
 * part-way leaves no consent record without its share, and no share deleted without its withdrawal recorded; the error
 * reaches the caller; a share stopped is gone for everyone (committed); a refused share lets go of his lock, so the next
 * one is never stuck behind it. Failures are real: an owner trigger (test database only) refuses one man's row.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-atomic SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('grootman share and stop are all-or-nothing (Tier 1, L402)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let gm: typeof import('../../src/lib/server/grootman');
  let owner: pg.Pool;
  const join = async () => {
    const res = await id.signUp({ handle: 'GA_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };
  const pair = async () => {
    const man = await join(), groot = await join();
    await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, groot]);
    return man;
  };
  const records = async (man: string, granted: boolean) =>
    (await owner.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' AND granted = $2`, [man, granted])).rows[0].n as number;
  const shares = async (man: string) => (await owner.query(`SELECT count(*)::int n FROM operational.goal_shares WHERE member_id = $1`, [man])).rows[0].n as number;
  const within = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<'too slow'>((r) => setTimeout(() => r('too slow'), ms))]);
  const refuse = (table: 'goal_shares' | 'consent_records', man: string) => owner.query(`
    CREATE OR REPLACE FUNCTION operational.zz_l402g_refuse() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN IF NEW.${table === 'goal_shares' ? 'member_id' : 'account_id'} = '${man}'::uuid THEN RAISE EXCEPTION 'synthetic refusal (L402 test)'; END IF; RETURN NEW; END $$;
    CREATE TRIGGER zz_l402g BEFORE INSERT ON operational.${table} FOR EACH ROW EXECUTE FUNCTION operational.zz_l402g_refuse()`);
  const unrefuse = () => owner.query(`DROP TRIGGER IF EXISTS zz_l402g ON operational.goal_shares; DROP TRIGGER IF EXISTS zz_l402g ON operational.consent_records;
    DROP FUNCTION IF EXISTS operational.zz_l402g_refuse()`);
  const goal = (title: string) => ({ title, step: 'walk daily', daysShowedUp: 2, consented: true });

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    gm = await import('../../src/lib/server/grootman');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await unrefuse(); await owner.end(); };
  });
  afterEach(unrefuse);

  it('a share refused part-way: the error reaches him, and no consent record is left without its share', async () => {
    const man = await pair();
    await refuse('goal_shares', man);
    await expect(gm.shareGoal(man, goal('run 5k'))).rejects.toThrow();
    expect(await records(man, true), 'the consent record went with the share').toBe(0);
    expect(await shares(man)).toBe(0);
    await unrefuse();
    expect(await gm.shareGoal(man, goal('run 5k'))).toEqual({ ok: true, shareId: expect.any(String) });
    expect([await records(man, true), await shares(man)]).toEqual([1, 1]);
  });

  it('no grootman: refused, and his lock is let go, so his next share is never stuck behind it', async () => {
    const man = await join(), groot = await join();
    for (let i = 0; i < 12; i++) expect(await within(gm.shareGoal(man, goal('t' + i)), 3000)).toEqual({ ok: false, reason: 'no_grootman' });
    await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, groot]);
    const c = await owner.connect();
    try {
      await c.query(`SET lock_timeout = '1500ms'`);
      await c.query('BEGIN');
      await expect(c.query(`SELECT pg_advisory_xact_lock(hashtext('grootman:' || $1::text))`, [man]), 'no released connection holds his lock').resolves.toBeTruthy();
      await c.query('ROLLBACK');
    } finally { c.release(); }
    expect(await within(gm.shareGoal(man, goal('after')), 3000)).toEqual({ ok: true, shareId: expect.any(String) });
  });

  it('the same goal shared several times at once is shared once (his lock makes the duplicate check hold)', async () => {
    const man = await pair();
    await Promise.all(Array.from({ length: 6 }, () => gm.stopSharing(man, randomUUID()))); // every pooled connection open, so the shares truly overlap
    const all = await Promise.all(Array.from({ length: 6 }, () => gm.shareGoal(man, goal('same goal'))));
    expect(new Set(all.map((r) => (r.ok ? r.shareId : r.reason))).size, 'one share id handed to every caller').toBe(1);
    expect([await shares(man), await records(man, true)]).toEqual([1, 1]);
  });

  it('a stop refused part-way: the error reaches him, and his share is still there (never deleted without the withdrawal)', async () => {
    const man = await pair();
    const r = await gm.shareGoal(man, goal('read more'));
    if (!r.ok) throw new Error('share failed');
    await refuse('consent_records', man);
    await expect(gm.stopSharing(man, r.shareId)).rejects.toThrow();
    expect(await shares(man), 'the share stays').toBe(1);
    expect(await records(man, false)).toBe(0);
    await unrefuse();
    for (let i = 0; i < 12; i++) expect(await gm.stopSharing(man, randomUUID())).toBe(false); // not his: refused, and every pooled connection stays usable
    expect(await gm.stopSharing(man, r.shareId)).toBe(true);
    expect([await shares(man), await records(man, false)], 'committed: gone for everyone, withdrawal recorded').toEqual([0, 1]);
  });

  it('gate 8: withdrawing every share at deletion is all-or-nothing too: a refused withdrawal leaves his shares and rethrows', async () => {
    const man = await pair();
    const r = await gm.shareGoal(man, goal('cook at home'));
    if (!r.ok) throw new Error('share failed');
    await refuse('consent_records', man);
    await expect(gm.withdrawAllShares(man)).rejects.toThrow();
    expect([await shares(man), await records(man, false)], 'nothing deleted without its withdrawal').toEqual([1, 0]);
    await unrefuse();
    expect(await gm.withdrawAllShares(man)).toBe(1);
    expect(await gm.withdrawAllShares(man), 'nothing left: no second withdrawal recorded').toBe(0);
    expect([await shares(man), await records(man, false)]).toEqual([0, 1]);
  });
});
