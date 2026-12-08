import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L656 (operator, 1 Dec: "Stop sharing at once (Recommended)"): once a man asks for his account to be deleted, his
 * grootman no longer sees him, his handle or anything he shared, for the whole 30-day grace, and cannot co-sign or tweak.
 * The rows themselves go with the purge (rights.ts). Real database. ⟦LAWYER⟧ still confirms.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-deletion SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a deletion request stops goal sharing at once', () => {
  let id: typeof import('../../src/lib/server/identity');
  let gm: typeof import('../../src/lib/server/grootman');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;
  const join = async () => {
    const handle = 'GD_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { id: res.accountId, handle };
  };
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    gm = await import('../../src/lib/server/grootman');
    rights = await import('../../src/lib/server/rights');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('before: the grootman sees him and his goal; after he asks for deletion: nothing, and no co-sign or tweak lands', async () => {
    const man = await join();
    const groot = await join();
    const mentorshipId = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2) RETURNING id`, [man.id, groot.id])).rows[0].id;
    const shared = await gm.shareGoal(man.id, { title: 'Walk daily', step: 'after supper', daysShowedUp: 1, consented: true });
    expect(shared.ok).toBe(true);
    const shareId = (shared as { shareId: string }).shareId;
    expect((await gm.myMen(groot.id)).map((m) => m.handle)).toContain(man.handle);
    expect((await gm.sharedForGrootman(groot.id)).map((s) => s.shareId)).toContain(shareId);

    await rights.requestDeletion(man.id);

    expect((await gm.myMen(groot.id)).map((m) => m.handle)).not.toContain(man.handle);
    expect((await gm.sharedForGrootman(groot.id)).map((s) => s.shareId)).not.toContain(shareId);
    expect(await gm.menteeShares(groot.id, mentorshipId)).toBeNull();
    expect(await gm.coSign(groot.id, shareId)).toBe(false);
    expect(await gm.suggestTweak(groot.id, shareId, 'try mornings')).toBe(false);
    // L402 gate 8 (operator 8 Dec, "Stay stopped on cancel"): the share is withdrawn at once (not only hidden), untouched by
    // the grootman before it went, and the withdrawal is recorded
    expect((await op.query(`SELECT 1 FROM operational.goal_shares WHERE id = $1`, [shareId])).rowCount).toBe(0);
    expect((await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' ORDER BY id DESC LIMIT 1`, [man.id])).rows[0].granted).toBe(false);
  });
});
