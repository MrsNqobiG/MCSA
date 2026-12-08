import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L433 — Grootman mentorship and goal co-signing (post-demo workstream 3; operator 11 Nov: grootman design approved,
 * goal sharing opt-in only). Written first, real database. The guarantees:
 *  - a goal is shared only with his explicit consent, recorded first, and the DATABASE refuses the share without it;
 *  - "stop sharing" deletes the server copy and records the withdrawal;
 *  - a grootman reads ONLY his own men's shares;
 *  - the share holds the goal words field-encrypted (not readable in the raw row);
 *  - account deletion removes the shares (s24); the export includes them (s23);
 *  - provenance columns on every row.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('grootman mentorship and goal co-signing', () => {
  let id: typeof import('../../src/lib/server/identity');
  let gm: typeof import('../../src/lib/server/grootman');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'G_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { id: res.accountId, handle };
  };
  /** make `grootman` the grootman of `member` (the real roster is an ops task; the demo seeds it directly) */
  const mentor = async (memberId: string, grootmanId: string) =>
    (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2) RETURNING id`, [memberId, grootmanId])).rows[0].id;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    gm = await import('../../src/lib/server/grootman');
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('a share needs his consent; the database refuses one without it', async () => {
    const man = await join(), groot = await join();
    const ment = await mentor(man.id, groot.id);
    // no consent → refused at the DB (the trigger), proving no code path can skip consent
    await expect(op.query(
      `INSERT INTO operational.goal_shares (mentorship_id, member_id, consent_record_id, title_enc, step_enc)
       SELECT $1, $2, c.id, '\\x00', '\\x00' FROM operational.consent_records c WHERE c.account_id = $2 AND c.purpose = 'app_experience' LIMIT 1`,
      [ment, man.id])
    ).rejects.toThrow(/consent/i);
    // shareGoal refuses without his yes
    expect(await gm.shareGoal(man.id, { title: 'Walk daily', step: 'before work', daysShowedUp: 3, consented: false })).toEqual({ ok: false, reason: 'consent' });
    expect((await gm.sharedForGrootman(groot.id)).length).toBe(0);
  });

  it('with consent the goal is shared, field-encrypted, and the grootman can read and co-sign it', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const r = await gm.shareGoal(man.id, { title: 'SECRETGOAL phone-free time', step: 'after supper', daysShowedUp: 4, consented: true });
    expect(r.ok).toBe(true);
    // the raw row holds no plaintext
    const raw = (await op.query(`SELECT title_enc, step_enc FROM operational.goal_shares WHERE member_id = $1`, [man.id])).rows[0];
    expect(raw.title_enc.toString('latin1')).not.toContain('SECRETGOAL');
    // the grootman reads it, decrypted
    const seen = await gm.sharedForGrootman(groot.id);
    expect(seen.map((s) => s.title)).toContain('SECRETGOAL phone-free time');
    expect(seen[0].daysShowedUp).toBe(4);
    expect(seen[0].cosignedAt).toBeNull();
    // consent was recorded granted, before the share
    const con = (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' ORDER BY id`, [man.id])).rows;
    expect(con.at(-1)?.granted).toBe(true);
    // co-sign
    expect(await gm.coSign(groot.id, (r as { shareId: string }).shareId)).toBe(true);
    expect((await gm.sharedForGrootman(groot.id))[0].cosignedAt).not.toBeNull();
    // suggest one line, encrypted
    expect(await gm.suggestTweak(groot.id, (r as { shareId: string }).shareId, 'Try the weekend too')).toBe(true);
    expect((await gm.mySharedGoals(man.id))[0].tweak).toBe('Try the weekend too');
  });

  it('a grootman sees only his own men; another grootman sees nothing', async () => {
    const man = await join(), groot = await join(), stranger = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Budget', step: 'Sunday', daysShowedUp: 1, consented: true });
    expect((await gm.sharedForGrootman(stranger.id)).length).toBe(0);
    // the stranger cannot co-sign another grootman's man's goal
    const share = (await gm.sharedForGrootman(groot.id))[0];
    expect(await gm.coSign(stranger.id, share.shareId)).toBe(false);
    expect(await gm.suggestTweak(stranger.id, share.shareId, 'nope')).toBe(false);
  });

  it('stop sharing deletes the server copy and records the withdrawal; only his own', async () => {
    const man = await join(), groot = await join(), other = await join();
    await mentor(man.id, groot.id);
    const r = await gm.shareGoal(man.id, { title: 'Call dad', step: 'Friday', daysShowedUp: 0, consented: true });
    const shareId = (r as { shareId: string }).shareId;
    expect(await gm.stopSharing(other.id, shareId)).toBe(false); // not his
    expect(await gm.stopSharing(man.id, shareId)).toBe(true);
    expect((await op.query(`SELECT 1 FROM operational.goal_shares WHERE id = $1`, [shareId])).rowCount).toBe(0);
    const con = (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' ORDER BY id`, [man.id])).rows;
    expect(con.at(-1)?.granted).toBe(false);
  });

  it('account deletion removes the shares and the mentorship (s24)', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Water', step: 'morning', daysShowedUp: 2, consented: true });
    await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [man.id]);
    expect((await op.query(`SELECT 1 FROM operational.goal_shares WHERE member_id = $1`, [man.id])).rowCount).toBe(0);
    expect((await op.query(`SELECT 1 FROM operational.mentorship WHERE member_id = $1`, [man.id])).rowCount).toBe(0);
  });

  it('the s23 export includes his shared goals and his grootman', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Learn welding', step: 'Saturday', daysShowedUp: 5, consented: true });
    const ex = await rights.exportData(man.id); // through the real s23 endpoint, not the helper
    expect(ex.grootman.grootman).toBe(groot.handle);
    expect(ex.grootman.sharedGoals.map((s) => s.title)).toContain('Learn welding');
  });

  it('every row carries provenance columns', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    await gm.shareGoal(man.id, { title: 'Sleep', step: 'bed by 10', daysShowedUp: 1, consented: true });
    for (const t of ['mentorship', 'goal_shares']) {
      const cols = (await op.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'operational' AND table_name = $1`, [t])).rows.map((r: { column_name: string }) => r.column_name);
      for (const p of ['source', 'captured_at', 'derived_from', 'pipeline_version']) expect(cols, `${t}.${p}`).toContain(p);
    }
  });
  // L658 (pre-gate coverage on the taken-over privacy branch): the paths no test reached
  it('myGrootman names his active grootman, or nobody; the co-sign screen shows a mentee\'s goals, never another grootman\'s, never a man who asked to be deleted', async () => {
    const man = await join(), groot = await join(), other = await join(), loner = await join();
    expect(await gm.myGrootman(loner.id)).toBeNull();
    const ment = await mentor(man.id, groot.id);
    expect(await gm.myGrootman(man.id)).toEqual({ handle: groot.handle });
    const r = await gm.shareGoal(man.id, { title: 'Call my brother', step: 'Sundays', daysShowedUp: 2, consented: true });
    expect(r.ok).toBe(true);
    const sid = (r as { shareId: string }).shareId;
    const before = await gm.menteeShares(groot.id, ment);
    expect(before).toMatchObject({ handle: man.handle, shares: [{ shareId: sid, memberHandle: man.handle, title: 'Call my brother', step: 'Sundays', daysShowedUp: 2, cosignedAt: null, tweak: null }] });
    expect(await gm.menteeShares(other.id, ment), 'not his mentee').toBeNull();
    expect(await gm.coSign(groot.id, sid)).toBe(true);
    expect(await gm.coSign(groot.id, sid), 'already co-signed: nothing to change').toBe(false);
    expect(await gm.suggestTweak(groot.id, sid, 'Try Wednesdays too')).toBe(true);
    const after = await gm.menteeShares(groot.id, ment);
    expect(after!.shares[0].cosignedAt).not.toBeNull();
    expect(after!.shares[0].tweak).toBe('Try Wednesdays too');
    expect(await gm.suggestTweak(groot.id, sid, '   '), 'an empty line is not a suggestion').toBe(false);
    await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [man.id]);
    expect(await gm.menteeShares(groot.id, ment), 'he asked to be deleted: invisible at once').toBeNull();
  });

  it('a share with an empty title or step is refused; sharing the same title again hands back the one share; with no grootman it is refused', async () => {
    const man = await join(), groot = await join(), loner = await join();
    await mentor(man.id, groot.id);
    expect(await gm.shareGoal(man.id, { title: '  ', step: 'x', daysShowedUp: 0, consented: true })).toEqual({ ok: false, reason: 'empty' });
    expect(await gm.shareGoal(man.id, { title: 'x', step: ' ', daysShowedUp: 0, consented: true })).toEqual({ ok: false, reason: 'empty' });
    const a = await gm.shareGoal(man.id, { title: 'Read at night', step: 'ten pages', daysShowedUp: 1, consented: true });
    const b = await gm.shareGoal(man.id, { title: 'Read at night', step: 'twenty pages', daysShowedUp: 5, consented: true });
    expect(b).toEqual(a);
    expect((await gm.mySharedGoals(man.id)).filter((g) => g.title === 'Read at night')).toHaveLength(1);
    expect(await gm.shareGoal(loner.id, { title: 'Walk', step: 'daily', daysShowedUp: 0, consented: true })).toEqual({ ok: false, reason: 'no_grootman' });
  });

  it('stopping a share that is not his (or is gone) changes nothing and says false', async () => {
    const man = await join(), groot = await join(), stranger = await join();
    await mentor(man.id, groot.id);
    const r = await gm.shareGoal(man.id, { title: 'Sleep by eleven', step: 'phone out', daysShowedUp: 0, consented: true }) as { shareId: string };
    expect(await gm.stopSharing(stranger.id, r.shareId)).toBe(false);
    expect((await gm.mySharedGoals(man.id)).map((g) => g.title)).toContain('Sleep by eleven');
    expect(await gm.stopSharing(man.id, r.shareId)).toBe(true);
    expect(await gm.stopSharing(man.id, r.shareId), 'already gone').toBe(false);
  });

  it('the export of a man with no grootman and no shares says so plainly; a grootman\'s export lists his men', async () => {
    const loner = await join(), man = await join(), groot = await join();
    expect(await gm.grootmanExport(loner.id)).toEqual({ grootman: null, mentees: [], sharedGoals: [] });
    await mentor(man.id, groot.id);
    const ex = await gm.grootmanExport(groot.id);
    expect(ex.mentees).toEqual([{ handle: man.handle, status: 'active' }]);
    expect((await gm.myMen(groot.id)).map((m) => m.handle)).toEqual([man.handle]);
  });

  // L402 pre-gate (grootman mutation 89.4%, survivors listed in reports/mutation/grootman.json)
  it('a co-sign is audited once, as a state change; a repeat or another grootman\'s try is not', async () => {
    const man = await join(), groot = await join(), other = await join();
    await mentor(man.id, groot.id);
    const au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    try {
      const n = async (who: string) => (await au.query(`SELECT count(*)::int AS n, coalesce(jsonb_agg(meta), '[]') AS metas FROM audit.log WHERE event_type = 'goal.cosigned' AND actor = $1`, [who])).rows[0];
      const r = await gm.shareGoal(man.id, { title: 'Gym twice', step: 'Tue Thu', daysShowedUp: 0, consented: true }) as { shareId: string };
      expect(await gm.coSign(other.id, r.shareId)).toBe(false);
      expect((await n(other.id)).n).toBe(0);
      expect(await gm.coSign(groot.id, r.shareId)).toBe(true);
      expect(await gm.coSign(groot.id, r.shareId), 'already co-signed').toBe(false);
      expect(await n(groot.id)).toEqual({ n: 1, metas: [{}] });
    } finally { await au.end(); }
  });

  it('a suggested line is kept to 300 characters', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const r = await gm.shareGoal(man.id, { title: 'Long line', step: 'x', daysShowedUp: 0, consented: true }) as { shareId: string };
    expect(await gm.suggestTweak(groot.id, r.shareId, '  ' + 'a'.repeat(350) + '  ')).toBe(true);
    expect((await gm.mySharedGoals(man.id))[0].tweak).toBe('a'.repeat(300));
  });

  it('a share that fails part-way leaves nothing behind: no consent record, no share, and the error is not swallowed', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const consents = async () => (await op.query(`SELECT count(*)::int AS n FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share'`, [man.id])).rows[0].n;
    const before = await consents();
    // a non-number count reaches the insert as NaN, which the database refuses after the consent record was written
    await expect(gm.shareGoal(man.id, { title: 'Half done', step: 'x', daysShowedUp: Number.NaN, consented: true })).rejects.toThrow();
    expect(await consents(), 'the consent record went back with the share').toBe(before);
    expect(await gm.mySharedGoals(man.id)).toEqual([]);
  });

  it('the same title shared at the same moment from two tabs makes one share', async () => {
    const man = await join(), groot = await join();
    await mentor(man.id, groot.id);
    const rs = await Promise.all(Array.from({ length: 6 }, () => gm.shareGoal(man.id, { title: 'Same moment', step: 'x', daysShowedUp: 0, consented: true })));
    expect(new Set(rs.map((r) => (r as { shareId: string }).shareId)).size).toBe(1);
    expect(await gm.mySharedGoals(man.id)).toHaveLength(1);
  });
});

