import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * Tier-1 (CLAUDE.md §7): s23 access + s24 deletion endpoints' core, consent-gated check-in
 * escalation (NODE A10 → A7), and the operator's 22 Sep decision that ordinary heavy words
 * now reach the human distress queue. Written before the implementation. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 rights/check-in SKIPPED: database not configured. Not closable on a skip.');

const ACKS = [true, true, true];
const DAY = 24 * 60 * 60 * 1000;

describe.skipIf(!HAVE_DB)('data-subject rights + check-in (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let posts: typeof import('../../src/lib/server/posts');
  let checkin: typeof import('../../src/lib/server/checkin');
  let rights: typeof import('../../src/lib/server/rights');
  let triage: typeof import('../../src/lib/server/triage');
  let care: typeof import('../../src/lib/server/care');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;

  const join = async () => {
    const handle = 'R_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    posts = await import('../../src/lib/server/posts');
    checkin = await import('../../src/lib/server/checkin');
    rights = await import('../../src/lib/server/rights');
    triage = await import('../../src/lib/server/triage');
    care = await import('../../src/lib/server/care');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([op.end(), cl.end(), au.end()]); };
  });

  it('check-in: "heavy" reaches the human queue as a ticket WITHOUT content; other moods do not', async () => {
    const me = await join();
    const before = (await cl.query(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me.accountId])).rows[0].n;
    expect((await checkin.storeCheckin(me.accountId, 'okay')).ok).toBe(true);
    expect((await cl.query(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me.accountId])).rows[0].n).toBe(before);
    expect((await checkin.storeCheckin(me.accountId, 'heavy')).ok).toBe(true);
    const t = (await cl.query(`SELECT source, severity_tier, status, content_enc FROM clinical.crisis_tickets WHERE raised_by = $1`, [me.accountId])).rows;
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ source: 'checkin', status: 'open', content_enc: null });
    expect(t[0].severity_tier).not.toBe(1); // a mood tap is never Tier 1 on its own (unsigned config)
  });

  it('operator 22 Sep: ordinary heavy words now create a distress-queue item (the "Nobody was notified" sentence is gone)', async () => {
    const me = await join();
    const res = await posts.createPost({ accountId: me.accountId, roomId: 'mind', body: "Honestly I'm tired of everything." });
    if (!res.ok) throw new Error('post failed');
    const items = (await cl.query('SELECT queue, categories, legal_open, automated_action FROM clinical.review_items WHERE post_ref = $1', [res.postId])).rows;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ queue: 'distress', legal_open: false, automated_action: 'none' });
    expect(items[0].categories).toEqual(['distress']);
    // and it still never blocks
    expect((await op.query('SELECT hidden FROM operational.posts WHERE id = $1', [res.postId])).rows[0].hidden).toBe(false);
  });

  it('L303: moods stored through the real check-in path are all one size, and the export gives back the bare word', async () => {
    const a = await join();
    const b = await join();
    await checkin.storeCheckin(a.accountId, 'okay');
    await checkin.storeCheckin(b.accountId, 'strong');
    const len = async (acc: string) => (await cl.query('SELECT octet_length(mood_enc) AS n FROM clinical.checkins WHERE account_ref = $1', [acc])).rows[0].n as number;
    expect(await len(a.accountId), 'a short mood and a long one are stored at the same size').toBe(await len(b.accountId));
    const data = await rights.exportData(b.accountId);
    expect(data.checkIns[0].mood, 'no padding in what he is given').toBe('strong');
  });

  it('s23 access: the export holds what we hold — decrypted for HIM — never secrets, and the access itself is logged', async () => {
    const me = await join();
    await checkin.storeCheckin(me.accountId, 'good');
    await posts.createPost({ accountId: me.accountId, roomId: 'father', body: 'Took my boy fishing.' });
    const data = await rights.exportData(me.accountId);
    expect(data.account.handle).toBe(me.handle);
    expect(data.consentHistory.length).toBeGreaterThanOrEqual(7);
    expect(data.consentHistory[0].wording).toBeTruthy(); // the words he agreed to, not just a flag
    expect(data.checkIns.map((c: { mood: string }) => c.mood)).toContain('good');
    expect(data.posts.map((p: { body: string }) => p.body)).toContain('Took my boy fishing.');
    expect(Array.isArray(data.accessLog)).toBe(true);
    const raw = JSON.stringify(data);
    expect(raw).not.toContain('$argon2'); // no passphrase or recovery-code hashes
    expect(raw).not.toMatch(/pass_hash|code_hash|session/i);
    const logged = (await au.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'subject.access_export'`, [me.accountId])).rows[0].n;
    expect(logged).toBe(1);
  });

  it('#44 s23: the export carries his whole care thread — his lines and the expert replies, by role, decrypted, no expert identity', async () => {
    const me = await join();
    const expert = randomBytes(16).toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
    const t = await triage.raiseTicket({ raisedBy: me.accountId, source: 'help', hint: 'not_safe' });
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, lease_until = now() + interval '10 min' WHERE id = $1`, [t.ticketId, expert]);
    expect((await care.postCareMessage({ ticketId: t.ticketId, senderId: me.accountId, text: 'mine, sealed' })).ok).toBe(true);
    expect((await care.postCareMessage({ ticketId: t.ticketId, senderId: expert, text: 'the reply' })).ok).toBe(true);
    const data = await rights.exportData(me.accountId);
    expect(data.careMessages.map((m: { from: string; text: string }) => [m.from, m.text])).toEqual([['you', 'mine, sealed'], ['the on-call expert', 'the reply']]);
    const all = JSON.stringify(data);
    expect(all).not.toContain('MCS2');
    expect(all).not.toContain(expert); // the expert's identity never leaves in his export
  });

  it('s24 deletion: request revokes sessions; nothing is purged inside the grace period; after it, EVERYTHING is gone (direct DB reads)', async () => {
    const me = await join();
    await checkin.storeCheckin(me.accountId, 'okay');
    const p = await posts.createPost({ accountId: me.accountId, roomId: 'bmj', body: 'He hits my mother when he drinks.' });
    if (!p.ok) throw new Error('post failed');
    await posts.joinRoom(me.accountId, 'bmj');
    // #44: his care thread (his line and an expert's reply) on a ticket that is closed, so the hold does not apply
    const tk = await triage.raiseTicket({ raisedBy: me.accountId, source: 'help', hint: 'not_safe' });
    const ex = '00000000-0000-4000-8000-00000000e044';
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, lease_until = now() + interval '10 min' WHERE id = $1`, [tk.ticketId, ex]);
    expect((await care.postCareMessage({ ticketId: tk.ticketId, senderId: me.accountId, text: 'gone with me' })).ok).toBe(true);
    expect((await care.postCareMessage({ ticketId: tk.ticketId, senderId: ex, text: 'and the reply' })).ok).toBe(true);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [tk.ticketId]);

    await rights.requestDeletion(me.accountId);
    expect(await auth.getSession(me.sessionId)).toBeNull();

    await rights.purgeDueDeletions(new Date()); // inside the grace period
    expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount).toBe(1);

    const later = new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);
    const out = await rights.purgeDueDeletions(later);
    expect(out.purged).toContain(me.accountId);

    for (const [pool, sql] of [
      [op, 'SELECT 1 FROM operational.accounts WHERE id = $1'],
      [op, 'SELECT 1 FROM operational.consent_records WHERE account_id = $1'],
      [op, 'SELECT 1 FROM operational.posts WHERE account_id = $1'],
      [op, 'SELECT 1 FROM operational.room_members WHERE account_id = $1'],
      [op, 'SELECT 1 FROM operational.recovery_codes WHERE account_id = $1'],
      [op, 'SELECT 1 FROM operational.profiles WHERE account_id = $1'],
      [cl, 'SELECT 1 FROM clinical.checkins WHERE account_ref = $1'],
      [cl, 'SELECT 1 FROM clinical.review_items WHERE account_ref = $1'],
      [cl, 'SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1'],
      [cl, 'SELECT 1 FROM clinical.care_messages WHERE sender_ref = $1']
    ] as [pg.Pool, string][]) {
      expect((await pool.query(sql, [me.accountId])).rowCount, sql).toBe(0);
    }
    // the whole thread went with his ticket, the expert's reply included (ON DELETE CASCADE)
    expect((await cl.query('SELECT 1 FROM clinical.care_messages WHERE ticket_id = $1', [tk.ticketId])).rowCount).toBe(0);
    expect(await auth.signIn(me.handle, 'correct horse battery')).toBeNull(); // the identity link is genuinely gone
  });

  it('s24 with a help request in flight (operator 29 Nov: "let it complete"): his identity is erased, the raised ticket lives on unlinked and still reaches an expert', async () => {
    const me = await join();
    const open = await triage.raiseTicket({ raisedBy: me.accountId, source: 'manual' });
    const old = await triage.raiseTicket({ raisedBy: me.accountId, source: 'manual' });
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [old.ticketId]);
    await rights.requestDeletion(me.accountId);
    const later = new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);

    const done = await rights.purgeDueDeletions(later);
    expect(done.purged).toContain(me.accountId);
    expect(done.held).not.toContain(me.accountId);
    expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount, 'his identity is gone').toBe(0);
    // the open ticket is still there, still open, and no longer points at him
    const t = (await cl.query('SELECT raised_by, status FROM clinical.crisis_tickets WHERE id = $1', [open.ticketId])).rows[0];
    expect(t, 'the in-flight ticket survives').toBeTruthy();
    expect(t.raised_by, 'unlinked from the deleted account').toBeNull();
    expect(t.status).not.toBe('closed');
    expect((await cl.query('SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1', [me.accountId])).rowCount, 'nothing of his is linked any more').toBe(0);
    // a finished one goes with him
    expect((await cl.query('SELECT 1 FROM clinical.crisis_tickets WHERE id = $1', [old.ticketId])).rowCount).toBe(0);
    // the audit says how many were kept, by count only
    const ev = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'subject.deleted' AND meta->>'accountRef' = $1`, [me.accountId])).rows;
    expect(ev).toHaveLength(1);
    const un = (await au.query(`SELECT actor, meta FROM audit.log WHERE event_type = 'subject.tickets_unlinked' AND meta->>'accountRef' = $1`, [me.accountId])).rows;
    expect(un.map((x) => [x.actor, x.meta.count]), 'the kept count is audited when the unlink happens, by the system').toEqual([['system', 1]]);
    expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'subject.deletion_held' AND meta->>'accountRef' = $1`, [me.accountId])).rows[0].n).toBe(0);
  });

  it('L402 (operator 6 Dec, "Only his own help requests"): his open help request is kept, unlinked and still claimable; his check-in item and other automatic tickets go with him', async () => {
    const me = await join();
    const help = await triage.raiseTicket({ raisedBy: me.accountId, source: 'help', hint: 'not_safe' });
    const heavy = await triage.raiseTicket({ raisedBy: me.accountId, source: 'checkin', hint: 'heavy' });
    const flagged = await triage.raiseTicket({ raisedBy: me.accountId, source: 'composer' });
    await rights.requestDeletion(me.accountId);
    const done = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
    expect(done.purged).toContain(me.accountId);
    const left = async (t: string) => (await cl.query('SELECT raised_by FROM clinical.crisis_tickets WHERE id = $1', [t])).rows[0];
    expect(await left(help.ticketId), 'his help request survives').toEqual({ raised_by: null });
    expect(await left(heavy.ticketId), 'the check-in item goes with him').toBeUndefined();
    expect(await left(flagged.ticketId), 'the pre-sort item goes with him').toBeUndefined();
    // gate F11: it still reaches an expert
    const ex = await join();
    await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [ex.accountId]);
    expect(await triage.claimTicket(help.ticketId, ex.accountId)).toBe(true);
  });

  it('L402 (gate): a cancellation that races the purge wins, or waits; never a half-deleted account', async () => {
    const me = await join();
    await rights.requestDeletion(me.accountId);
    const holder = await op.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1', [me.accountId]); // his cancel, not yet committed
      const purge = rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
      await new Promise((r) => setTimeout(r, 300)); // the purge now waits on his row
      await holder.query('COMMIT');
      const out = await purge;
      expect(out.purged).not.toContain(me.accountId);
    } finally { holder.release(); }
    expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount, 'he is still there').toBe(1);
  });

  // L402 (pre-gate mutation score): the purge's own edges, each a test that a small bug would fail
  it('the grace period is exactly the configured number of days: a day early nothing goes; a day late he goes; the result lists only real ids', async () => {
    const me = await join();
    await rights.requestDeletion(me.accountId);
    const early = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() - 1) * DAY));
    expect(early.purged).not.toContain(me.accountId);
    expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount).toBe(1);
    const late = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
    expect(late.purged).toContain(me.accountId);
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    for (const list of [late.purged, late.held, late.failed]) expect(list.every((x) => uuid.test(x)), 'only account ids').toBe(true);
    expect(late.held).toEqual([]);
    expect(late.failed).toEqual([]);
    expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'subject.tickets_unlinked' AND meta->>'accountRef' = $1`, [me.accountId])).rows[0].n, 'nothing kept, nothing claimed kept').toBe(0);
  });

  it('a purge that fails in the clinical step leaves him whole (nothing half-deleted), says which step, and the next sweep finishes it', async () => {
    const me = await join();
    const help = await triage.raiseTicket({ raisedBy: me.accountId, source: 'help', hint: 'not_safe' });
    await rights.requestDeletion(me.accountId);
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      await owner.query('REVOKE DELETE ON clinical.review_items FROM mcsa_cl_role');
      const out = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
      expect(out.failed).toContain(me.accountId);
      expect(out.purged).not.toContain(me.accountId);
      expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount, 'he is still there').toBe(1);
      expect((await cl.query('SELECT raised_by FROM clinical.crisis_tickets WHERE id = $1', [help.ticketId])).rows[0].raised_by, 'his ticket untouched (rolled back)').toBe(me.accountId);
      const ev = (await au.query(`SELECT actor, meta FROM audit.log WHERE event_type = 'subject.deletion_failed' AND meta->>'accountRef' = $1`, [me.accountId])).rows;
      expect(ev.map((e) => [e.actor, e.meta])).toEqual([['system', { accountRef: me.accountId, step: 'clinical' }]]);
    } finally {
      await owner.query('GRANT DELETE ON clinical.review_items TO mcsa_cl_role');
      await owner.end();
    }
    const again = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
    expect(again.purged).toContain(me.accountId);
    expect((await au.query(`SELECT actor FROM audit.log WHERE event_type = 'subject.deleted' AND meta->>'accountRef' = $1`, [me.accountId])).rows.map((r) => r.actor)).toEqual(['system']);
  });

  it('a purge that fails at the identity step says so, and leaves the account for the next sweep', async () => {
    const me = await join();
    await rights.requestDeletion(me.accountId);
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      await owner.query('REVOKE DELETE ON operational.accounts FROM mcsa_op_role');
      const out = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
      expect(out.failed).toContain(me.accountId);
      expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount).toBe(1);
      const ev = (await au.query(`SELECT actor, meta FROM audit.log WHERE event_type = 'subject.deletion_failed' AND meta->>'accountRef' = $1`, [me.accountId])).rows;
      expect(ev.map((e) => [e.actor, e.meta])).toEqual([['system', { accountRef: me.accountId, step: 'identity' }]]);
    } finally {
      await owner.query('GRANT DELETE ON operational.accounts TO mcsa_op_role');
      await owner.end();
    }
    expect((await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY))).purged).toContain(me.accountId);
  });

  it('many accounts due at once are all purged (every connection is given back)', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 14; i++) { const me = await join(); await rights.requestDeletion(me.accountId); ids.push(me.accountId); }
    const out = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
    for (const id of ids) expect(out.purged).toContain(id);
  });

  it('the settings are honoured: a hold (NODE C3, off today) keeps him whole and says so; "delete_all" erases even his help request', async () => {
    const retention = rights._retentionSettings();
    const later = () => new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);
    // 1. "delete_all": even his help request goes
    const b = await join();
    const tb = await triage.raiseTicket({ raisedBy: b.accountId, source: 'help', hint: 'not_safe' });
    await rights.requestDeletion(b.accountId);
    const was = retention.inFlightHelp;
    retention.inFlightHelp = 'delete_all';
    try {
      expect((await rights.purgeDueDeletions(later())).purged).toContain(b.accountId);
      expect((await cl.query('SELECT 1 FROM clinical.crisis_tickets WHERE id = $1', [tb.ticketId])).rowCount, '"delete_all" erases it').toBe(0);
    } finally { retention.inFlightHelp = was; }
    // 2. the hold: he is kept whole while his request is open, and the audit says why
    const a = await join();
    const ta = await triage.raiseTicket({ raisedBy: a.accountId, source: 'help', hint: 'not_safe' });
    await rights.requestDeletion(a.accountId);
    retention.holds.openCrisisTicket = true;
    try {
      const out = await rights.purgeDueDeletions(later());
      expect(out.held).toContain(a.accountId);
      expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [a.accountId])).rowCount).toBe(1);
      const ev = (await au.query(`SELECT actor, meta FROM audit.log WHERE event_type = 'subject.deletion_held' AND meta->>'accountRef' = $1`, [a.accountId])).rows;
      expect(ev.map((e) => [e.actor, e.meta])).toEqual([['system', { accountRef: a.accountId, reason: 'open_crisis_ticket' }]]);
      // the hold is only for an OPEN crisis request: an account with none is purged even with the hold on
      const c = await join();
      await rights.requestDeletion(c.accountId);
      expect((await rights.purgeDueDeletions(later())).purged).toContain(c.accountId);
    } finally { retention.holds.openCrisisTicket = false; }
    // 3. with the hold off again (today's setting), the held one completes, keeping his help request
    expect((await rights.purgeDueDeletions(later())).purged).toContain(a.accountId);
    expect((await cl.query('SELECT raised_by FROM clinical.crisis_tickets WHERE id = $1', [ta.ticketId])).rows[0]).toEqual({ raised_by: null });
  });

  it('a deletion request can be cancelled inside the grace period', async () => {
    const me = await join();
    await rights.requestDeletion(me.accountId);
    await rights.cancelDeletion(me.accountId);
    const later = new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);
    const out = await rights.purgeDueDeletions(later);
    expect(out.purged).not.toContain(me.accountId);
  });
});
