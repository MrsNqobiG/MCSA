import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import crypto, { randomBytes } from 'node:crypto';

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

  it('gate 19, 10: a heavy face sent again is "in the list" only while the request it raised is open; a light one never; a look that fails is not an error of his', async () => {
    const a = await join(), b = await join(), ref = crypto.randomUUID(), other = crypto.randomUUID(), owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try {
      expect(await checkin.storeCheckin(a.accountId, 'heavy', undefined, ref)).toEqual({ ok: true, inList: true }); expect(await checkin.storeCheckin(a.accountId, 'heavy', undefined, ref)).toEqual({ ok: true, inList: true });
      expect(await checkin.storeCheckin(a.accountId, 'good', undefined, other)).toEqual({ ok: true }); expect(await checkin.storeCheckin(a.accountId, 'good', undefined, other)).toEqual({ ok: true });
      await checkin.storeCheckin(b.accountId, 'heavy', undefined, crypto.randomUUID());
      const db = await import('../../src/lib/server/db'), pool = db.getPool('clinical'), down = vi.spyOn(pool, 'query').mockImplementation((() => Promise.reject(new Error('down'))) as never);
      try { expect(await checkin.storeCheckin(a.accountId, 'heavy', undefined, ref)).toEqual({ ok: true }); } finally { down.mockRestore(); }
      await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE raised_by = $1`, [a.accountId]);
      expect(await checkin.storeCheckin(a.accountId, 'heavy', undefined, ref), 'closed; the one of another man does not count').toEqual({ ok: true });
      expect((await cl.query(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [a.accountId])).rows[0].n).toBe(1);
    } finally { await owner.end(); }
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

  it('s24 eligibility check: an open crisis ticket HOLDS the deletion (logged), and it proceeds once the ticket is closed', async () => {
    const me = await join();
    const t = await triage.raiseTicket({ raisedBy: me.accountId, source: 'manual' });
    await rights.requestDeletion(me.accountId);
    const later = new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);

    const held = await rights.purgeDueDeletions(later);
    expect(held.held).toContain(me.accountId);
    expect((await op.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount).toBe(1);
    expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'subject.deletion_held' AND meta->>'accountRef' = $1`, [me.accountId])).rows[0].n).toBeGreaterThanOrEqual(1);

    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t.ticketId]);
    const done = await rights.purgeDueDeletions(later);
    expect(done.purged).toContain(me.accountId);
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
