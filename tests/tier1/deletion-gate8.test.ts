import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L402 gate 7 re-run fixes (operator answers of 8 Dec, operator/OPERATOR_ANSWERS_2026-11-08.md). Written before the fix.
 *  - "Refuse sign-in": once the purge has started on an account, sign-in, recovery and any live session are refused; a
 *    second deletion request keeps the first due date; a clinical row written between the clinical purge and the account
 *    delete is caught by a final pass, never left orphaned.
 *  - "Keep, id removed": a kept help request's care-thread lines stay, with his account id replaced by the nil marker.
 *  - "Refuse new shares", "Grootman deleting too", "Stay stopped on cancel".
 * Synthetic accounts and words only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 deletion-gate8 SKIPPED: database not configured. Not closable on a skip.');
const DAY = 24 * 60 * 60 * 1000;
const NIL = '00000000-0000-0000-0000-000000000000';
const PASS = 'correct horse battery';

describe.skipIf(!HAVE_DB)('deletion after the 8 Dec answers (Tier 1, L402 gate 8)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let rights: typeof import('../../src/lib/server/rights');
  let triage: typeof import('../../src/lib/server/triage');
  let gm: typeof import('../../src/lib/server/grootman');
  let owner: pg.Pool;
  const join = async () => {
    const handle = 'D8_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle, codes: res.recoveryCodes as string[] };
  };
  const later = () => new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);
  const mark = (accountId: string) => owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days', purge_started_at = now() WHERE id = $1`, [accountId]);
  const goal = (title: string) => ({ title, step: 'one step', daysShowedUp: 1, consented: true });

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    rights = await import('../../src/lib/server/rights');
    triage = await import('../../src/lib/server/triage');
    gm = await import('../../src/lib/server/grootman');
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    return async () => { await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  describe('"Refuse sign-in" once the purge has started', () => {
    it('his passphrase, his recovery code and a session he already held are all refused', async () => {
      const me = await join();
      const sid = await auth.signIn(me.handle, PASS);
      expect(sid).toBeTruthy();
      await mark(me.accountId);
      expect(await auth.signIn(me.handle, PASS), 'passphrase').toBeNull();
      expect(await auth.authenticate(me.handle, PASS), 'first step').toBeNull();
      expect(await auth.getSession(sid!), 'a session minted before the mark').toBeNull();
      expect((await id.recoverWithCode({ handle: me.handle, code: me.codes[0], newPassphrase: 'another long passphrase' })).ok, 'recovery').toBe(false);
      const unused = await owner.query(`SELECT count(*)::int n FROM operational.recovery_codes WHERE account_id = $1 AND used_at IS NULL`, [me.accountId]);
      expect(unused.rows[0].n, 'the code is not burned by a refused recovery').toBe(me.codes.length);
    });
    it('a pending (not started) deletion still lets him sign in, so he can cancel it', async () => {
      const me = await join();
      await rights.requestDeletion(me.accountId);
      const sid = await auth.signIn(me.handle, PASS);
      expect(await auth.getSession(sid!)).toMatchObject({ accountId: me.accountId });
    });
    it('a second deletion request keeps the first due date', async () => {
      const me = await join();
      await rights.requestDeletion(me.accountId);
      await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '5 days' WHERE id = $1`, [me.accountId]);
      const first = (await owner.query(`SELECT deletion_requested_at FROM operational.accounts WHERE id = $1`, [me.accountId])).rows[0].deletion_requested_at;
      await rights.requestDeletion(me.accountId);
      const again = (await owner.query(`SELECT deletion_requested_at FROM operational.accounts WHERE id = $1`, [me.accountId])).rows[0].deletion_requested_at;
      expect(again.toISOString()).toBe(first.toISOString());
    });
    it('a check-in written after his clinical records were purged, before his account row goes, is caught by the final pass', async () => {
      const me = await join();
      await rights.requestDeletion(me.accountId);
      // after the FIRST clinical commit of this purge, a late write lands (as from a request that read his session before the mark)
      const real = pg.Client.prototype.query;
      let injected = false;
      vi.spyOn(pg.Client.prototype, 'query').mockImplementation(async function (this: pg.Client, ...a: unknown[]) {
        const res = await (real as (...x: unknown[]) => Promise<unknown>).apply(this, a);
        if (!injected && a[0] === 'COMMIT' && (this as unknown as { user?: string }).user === new URL(process.env.PG_URL_CLINICAL!).username
          && (await owner.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND purge_started_at IS NOT NULL`, [me.accountId])).rowCount
          && !(await owner.query(`SELECT 1 FROM clinical.checkins WHERE account_ref = $1`, [me.accountId])).rowCount) {
          injected = true;
          await owner.query(`INSERT INTO clinical.checkins (account_ref, mood_enc) VALUES ($1, '\\x00')`, [me.accountId]);
        }
        return res;
      } as typeof pg.Client.prototype.query);
      const done = await rights.purgeDueDeletions(later());
      vi.restoreAllMocks();
      expect(injected, 'the late write really happened mid-purge').toBe(true);
      expect(done.purged).toContain(me.accountId);
      expect((await owner.query(`SELECT 1 FROM clinical.checkins WHERE account_ref = $1`, [me.accountId])).rowCount, 'nothing left with his id').toBe(0);
    });
  });

  describe('"Keep, id removed": his lines in a kept help request', () => {
    it('stay for the expert, with the nil marker in place of his account id; the expert\'s lines are untouched', async () => {
      const me = await join(), ex = await join();
      const t = await triage.raiseTicket({ raisedBy: me.accountId, source: 'help', hint: 'not_safe' });
      const line = async (role: string, ref: string) => (await owner.query(
        `INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $2, $3, $4, '\\x00') RETURNING id`,
        [randomUUID(), t.ticketId, role, ref])).rows[0].id as string;
      const mine = await line('member', me.accountId), theirs = await line('expert', ex.accountId);
      await rights.requestDeletion(me.accountId);
      expect((await rights.purgeDueDeletions(later())).purged).toContain(me.accountId);
      const rows = (await owner.query(`SELECT id, sender_role, sender_ref FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY sender_role DESC`, [t.ticketId])).rows;
      expect(rows).toEqual([{ id: mine, sender_role: 'member', sender_ref: NIL }, { id: theirs, sender_role: 'expert', sender_ref: ex.accountId }]);
      for (const [table, col] of [['crisis_tickets', 'raised_by'], ['care_messages', 'sender_ref'], ['checkins', 'account_ref'], ['review_items', 'account_ref']]) {
        expect((await owner.query(`SELECT 1 FROM clinical.${table} WHERE ${col} = $1`, [me.accountId])).rowCount, `clinical.${table} names him`).toBe(0);
      }
    });
  });

  describe('"Stop sharing at once", all three parts', () => {
    const pair = async () => {
      const man = await join(), groot = await join();
      await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.accountId, groot.accountId]);
      return { man, groot };
    };
    it('asking for deletion withdraws his shares (recorded); after a cancel they stay stopped', async () => {
      const { man, groot } = await pair();
      expect((await gm.shareGoal(man.accountId, goal('walk'))).ok).toBe(true);
      await rights.requestDeletion(man.accountId);
      const shares = async () => (await owner.query(`SELECT count(*)::int n FROM operational.goal_shares WHERE member_id = $1`, [man.accountId])).rows[0].n;
      expect(await shares()).toBe(0);
      expect((await owner.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' AND NOT granted`, [man.accountId])).rows[0].n, 'withdrawal recorded').toBe(1);
      expect((await gm.grootmanExport(groot.accountId)).mentees, 'his grootman\'s own export no longer names him').toEqual([]);
      expect(await rights.cancelDeletion(man.accountId)).toBe('cancelled');
      expect(await shares(), 'stopped until he shares again').toBe(0);
      expect(await gm.sharedForGrootman(groot.accountId)).toEqual([]);
      expect((await gm.shareGoal(man.accountId, goal('walk'))).ok, 'he can share again after cancelling').toBe(true);
    });
    it('a goal already shared under an ENDED mentorship comes back marked stale (never "shared with your grootman")', async () => {
      const { man } = await pair();
      const first = await gm.shareGoal(man.accountId, goal('swim'));
      if (!first.ok) throw new Error('share failed');
      const g2 = await join();
      await owner.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = $1`, [man.accountId]);
      await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.accountId, g2.accountId]);
      expect(await gm.shareGoal(man.accountId, goal('swim'))).toEqual({ ok: true, shareId: first.shareId, stale: true });
      const fresh = await gm.shareGoal(man.accountId, goal('cycle'));
      expect(fresh).toEqual({ ok: true, shareId: expect.any(String) });
      expect(await gm.shareGoal(man.accountId, goal('cycle')), 'the same goal again under his current grootman is not stale').toEqual(fresh);
    });
    it('no new share while his deletion is pending', async () => {
      const { man } = await pair();
      await rights.requestDeletion(man.accountId);
      expect(await gm.shareGoal(man.accountId, goal('run'))).toEqual({ ok: false, reason: 'deleting' });
      expect((await owner.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' AND granted`, [man.accountId])).rows[0].n, 'no consent recorded for a refused share').toBe(0);
    });
    it('a grootman who asked for deletion no longer receives, sees, co-signs or exports his men\'s goals', async () => {
      const { man, groot } = await pair();
      const s = await gm.shareGoal(man.accountId, goal('read'));
      if (!s.ok) throw new Error('share failed');
      const ment = (await owner.query(`SELECT id FROM operational.mentorship WHERE member_id = $1`, [man.accountId])).rows[0].id;
      await rights.requestDeletion(groot.accountId);
      expect(await gm.shareGoal(man.accountId, goal('write')), 'nothing new goes to him').toEqual({ ok: false, reason: 'no_grootman' });
      expect(await gm.myGrootman(man.accountId), 'his man sees no grootman').toBeNull();
      expect(await gm.myMen(groot.accountId)).toEqual([]);
      expect(await gm.sharedForGrootman(groot.accountId)).toEqual([]);
      expect(await gm.menteeShares(groot.accountId, ment)).toBeNull();
      expect(await gm.coSign(groot.accountId, s.shareId)).toBe(false);
      expect(await gm.suggestTweak(groot.accountId, s.shareId, 'a line')).toBe(false);
      expect((await gm.grootmanExport(groot.accountId)).mentees, 'a deleting grootman\'s export lists his men by handle still (his own record)').toHaveLength(1);
      expect((await gm.grootmanExport(man.accountId)).grootman, 'the man\'s export names no deleting grootman').toBeNull();
    });
  });
});
