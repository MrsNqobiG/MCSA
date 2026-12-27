import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/crisis-desk.v0.json';
import worriedCfg from '../../config/worried.v0.json';

/**
 * PR-18 (hand over, close) and PR-10 (what a reviewer decides) — Tier 1, real database, synthetic words only:
 *  - a man is never between two professionals: the giver keeps him until the other accepts;
 *  - a claim that lapsed wins over an acceptance that comes too late;
 *  - closing ships OFF; it needs the holder, contact, and an answer to his last message; if he writes again it opens again;
 *  - two reviewers cannot both decide; nothing goes to a professional under his name without his consent;
 *  - notes are sealed, read with a reason, and appear in no log.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 crisis-desk SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the desk: handing over, closing, deciding', () => {
  let id: typeof import('../../src/lib/server/identity');
  let desk: typeof import('../../src/lib/server/desk');
  let care: typeof import('../../src/lib/server/care');
  let triage: typeof import('../../src/lib/server/triage');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let rights: typeof import('../../src/lib/server/rights');
  let w: typeof import('../../src/lib/server/worried');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;
  const pros: string[] = [];
  let wasOn: string[] = [];
  type Who = { id: string; handle: string };
  const NOTE = 'desk-synthetic-note';
  const man = async (crisis = true): Promise<Who> => {
    const handle = 'D_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pro = async (onCall = true): Promise<Who> => {
    const p = await man();
    await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]);
    await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, $2)`, [p.id, onCall]);
    pros.push(p.id);
    return p;
  };
  const told: { who: string; line: string }[] = [];
  const tell = async (who: string, line: string) => { told.push({ who, line }); };
  const ticket = async (t: string) => (await cl.query(`SELECT * FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0];
  const kinds = async (t: string) => (await cl.query(`SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id`, [t])).rows.map((r) => r.kind);
  /** his own "I'm not safe", held by p */
  const held = async () => {
    const him = await man(), p = await pro();
    const t = (await triage.raiseTicket({ raisedBy: him.id, source: 'help', hint: 'not_safe' })).ticketId;
    expect(await triage.claimTicket(t, p.id)).toBe(true);
    return { him, p, t };
  };
  const offered = async () => {
    const h = await held(), q = await pro();
    expect(await desk.offerHandover({ id: h.t, expertId: h.p.id, to: q.id, note: NOTE }, tell)).toEqual({ ok: true });
    return { ...h, q, noteId: (await desk.handoversFor(q.id)).offers[0].id };
  };
  const shut = (t: string, p: Who, o: Partial<{ outcome: string; note: string }> = {}) => desk.closeTicket({ id: t, expertId: p.id, outcome: 'safe_now', note: NOTE, ...o });
  const closed = async () => {
    const h = await held();
    expect((await triage.recordProgress(h.t, h.p.id, 'contact')).ok).toBe(true);
    expect(await shut(h.t, h.p)).toEqual({ ok: true });
    return h;
  };

  beforeAll(async () => {
    [id, desk, care, triage, guard, rights, w] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/desk'), import('../../src/lib/server/care'),
      import('../../src/lib/server/triage'), import('../../src/lib/server/decrypt-guard'), import('../../src/lib/server/rights'), import('../../src/lib/server/worried')]);
    [op, cl, au] = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    wasOn = (await op.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id);
  });
  beforeEach(async () => {
    guard._resetForTests();
    told.length = 0;
    cfg.closeOn = true; worriedCfg.askOn = false;
    await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [pros]);
  });
  afterAll(async () => {
    cfg.closeOn = false; worriedCfg.askOn = false;
    if (pros.length) await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [pros]);
    if (wasOn.length) await op.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [wasOn]);
    await Promise.all([op, cl, au].map((p) => p?.end()));
  });

  describe('handing over', () => {
    it('until the other accepts, he stays with the one who has him; then the claim moves with a new lease', async () => {
      const { t, p, q, noteId } = await offered();
      expect(told).toEqual([{ who: q.id, line: worriedCfg.alertText }]); // no name, no words
      expect((await ticket(t)).claimed_by).toBe(p.id);
      expect(await desk.deskTicket(t, q.id)).toBeNull();
      await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() + interval '1 minute' WHERE id = $1`, [t]);
      expect(await desk.answerHandover({ noteId, expertId: q.id, accept: true })).toEqual({ ok: true, ticketId: t });
      const now = await ticket(t);
      expect(now).toMatchObject({ status: 'claimed', claimed_by: q.id });
      expect(+now.lease_until - Date.now()).toBeGreaterThan(triage.claimLeaseSeconds() * 1000 - 60_000);
      expect(await desk.deskTicket(t, p.id)).toBeNull();
      expect((await desk.handoversFor(p.id)).taken).toHaveLength(1);
      expect(await kinds(t)).toEqual(expect.arrayContaining(['handed_over']));
    });
    it('declined, or taken back: it stays where it was, and it can be offered again', async () => {
      const { t, p, q, noteId } = await offered();
      expect(await desk.offerHandover({ id: t, expertId: p.id, to: q.id, note: NOTE }, tell)).toEqual({ ok: false, reason: 'already_offered' });
      expect((await desk.answerHandover({ noteId, expertId: q.id, accept: false })).ok).toBe(true);
      expect((await ticket(t)).claimed_by).toBe(p.id);
      expect((await desk.offerHandover({ id: t, expertId: p.id, to: q.id, note: NOTE }, tell)).ok).toBe(true);
      const again = (await desk.handoversFor(q.id)).offers[0].id;
      expect(await desk.withdrawHandover(t, p.id)).toBe(true);
      expect(await desk.answerHandover({ noteId: again, expertId: q.id, accept: true })).toEqual({ ok: false, reason: 'gone' });
    });
    it('a claim that ran out first wins: the late yes takes nothing, and he is in the queue', async () => {
      const { t, q, noteId } = await offered();
      await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
      expect(await desk.answerHandover({ noteId, expertId: q.id, accept: true })).toEqual({ ok: false, reason: 'gone' });
      expect((await desk.handoversFor(q.id)).offers).toEqual([]);
      await triage.sweepTimeouts();
      expect(await ticket(t)).toMatchObject({ status: 'fallback', claimed_by: null });
    });
    it('only its holder offers it, only to someone on call, never to the man himself, and never without a note', async () => {
      const { t, p, him } = await held(), other = await pro(), off = await pro(false);
      const go = (o: object) => desk.offerHandover({ id: t, expertId: p.id, to: other.id, note: NOTE, ...o }, tell);
      expect(await go({ expertId: other.id, to: p.id })).toEqual({ ok: false, reason: 'not_yours' });
      expect(await go({ to: off.id })).toEqual({ ok: false, reason: 'cannot_take' });
      expect(await go({ to: p.id })).toEqual({ ok: false, reason: 'cannot_take' });
      await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [him.id]);
      await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [him.id]); pros.push(him.id);
      expect(await go({ to: him.id })).toEqual({ ok: false, reason: 'cannot_take' });
      expect(await go({ note: '  ' })).toEqual({ ok: false, reason: 'note_required' });
      expect(await go({ note: 'x'.repeat(cfg.maxLetters + 1) })).toEqual({ ok: false, reason: 'too_long' });
      expect(await go({ id: 'nonsense' })).toEqual({ ok: false, reason: 'not_yours' });
      expect(told).toEqual([]);
    });
    it('two answers at once: one counts; and nobody else can answer', async () => {
      const { t, q, noteId } = await offered(), other = await pro();
      expect((await desk.answerHandover({ noteId, expertId: other.id, accept: true })).ok).toBe(false);
      const both = await Promise.all([true, true, false].map((accept) => desk.answerHandover({ noteId, expertId: q.id, accept })));
      expect(both.filter((r) => r.ok)).toHaveLength(1);
      expect((await ticket(t)).status).toBe('claimed');
    });
    it('the note is sealed, read only by the one who took it over, with a reason, and is in no log', async () => {
      const { t, p, q, noteId } = await offered();
      expect(await desk.readHandoverNote({ id: t, expertId: q.id, reason: 'synthetic' })).toEqual({ ok: false, reason: 'not_yours' });
      await desk.answerHandover({ noteId, expertId: q.id, accept: true });
      expect(await desk.readHandoverNote({ id: t, expertId: q.id, reason: ' ' })).toEqual({ ok: false, reason: 'reason_required' });
      expect(await desk.readHandoverNote({ id: t, expertId: p.id, reason: 'synthetic' })).toEqual({ ok: false, reason: 'not_yours' });
      expect(await desk.readHandoverNote({ id: t, expertId: q.id, reason: 'synthetic' })).toEqual({ ok: true, text: NOTE });
      expect((await cl.query(`SELECT note_enc FROM clinical.ticket_notes WHERE id = $1`, [noteId])).rows[0].note_enc.toString('latin1')).not.toContain(NOTE);
      const log = (await au.query(`SELECT event_type, meta::text AS m FROM audit.log WHERE meta->>'ticketId' = $1`, [t])).rows;
      expect(log.map((r) => r.event_type)).toEqual(expect.arrayContaining(['ticket.handover_offered', 'ticket.handed_over', 'clinical.decrypt']));
      expect(JSON.stringify(log)).not.toContain(NOTE);
    });
    it('someone whose reads are held cannot be offered it, or take it', async () => {
      const { t, p, q, noteId } = await offered();
      await op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 1)`, [q.id]);
      expect(await desk.answerHandover({ noteId, expertId: q.id, accept: true })).toEqual({ ok: false, reason: 'held' });
      expect((await desk.canTake(t, p.id)).map((x) => x.id)).not.toContain(q.id);
      expect((await ticket(t)).claimed_by).toBe(p.id);
    });
  });

  describe('giving him back (review finding 11)', () => {
    it('any request he holds, whatever its kind, also after contact: it waits again, others are told, and he may take it again', async () => {
      const { him, p, t } = await held(), q = await pro(), off = await pro(false);
      await cl.query(`UPDATE clinical.crisis_tickets SET severity_tier = 2, lease_until = NULL WHERE id = $1`, [t]);
      expect((await triage.recordProgress(t, p.id, 'contact')).ok).toBe(true);
      const round = (await ticket(t)).alert_round as number;
      expect(await desk.offerHandover({ id: t, expertId: p.id, to: q.id, note: NOTE }, tell)).toEqual({ ok: true }); told.length = 0;
      expect(await desk.giveBack(t, q.id, tell), 'not his to give').toBe(false);
      expect(await desk.giveBack(t, p.id, tell)).toBe(true);
      expect(await ticket(t)).toMatchObject({ status: 'open', claimed_by: null, claimed_at: null, lease_until: null, alert_round: round + 1 });
      expect(told).toEqual([{ who: q.id, line: worriedCfg.alertText }]);
      expect([off.id, him.id].some((x) => told.some((y) => y.who === x))).toBe(false);
      expect((await desk.handoversFor(q.id)).offers, 'the offer is over').toEqual([]);
      expect(await triage.returnedFor(p.id), 'he gave it back: it did not run out on him').toEqual([]);
      expect(await desk.giveBack(t, p.id, tell)).toBe(false);
      expect(await triage.claimTicket(t, p.id)).toBe(true);
      expect((await desk.handoversFor(q.id)).offers, 'an old offer does not come back with a new claim').toEqual([]);
    });
    it('Tier 1 goes to the alert ladder at once, and he sees the stronger prompt', async () => {
      const { p, t } = await held();
      await cl.query(`UPDATE clinical.crisis_tickets SET severity_tier = 1 WHERE id = $1`, [t]);
      expect(await desk.giveBack(t, p.id, tell)).toBe(true);
      const now = await ticket(t);
      expect(now.status).toBe('fallback'); expect(+now.timeout_at).toBeLessThanOrEqual(Date.now() + 1000);
      expect(await kinds(t)).toContain('fallback');
    });
    it('the man himself is on call: he is never alerted about his own request, by any way it comes back', async () => {
      const him = await pro(), p = await pro(), q = await pro(), who = () => told.map((x) => x.who);
      const t = (await triage.raiseTicket({ raisedBy: him.id, source: 'help', hint: 'not_safe' })).ticketId;
      await cl.query(`UPDATE clinical.crisis_tickets SET severity_tier = NULL, status = 'open' WHERE id = $1`, [t]);
      await triage.claimTicket(t, p.id); expect(await desk.giveBack(t, p.id, tell)).toBe(true);
      expect(who()).toEqual([q.id]);
      const seen = async (x: Who) => (await op.query(`SELECT count(*)::int n FROM operational.notifications WHERE account_id = $1 AND text = $2`, [x.id, (await import('../../src/lib/server/notifications')).lines.worryWaiting()])).rows[0].n;
      const before = await seen(him), others = await seen(q);
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, claimed_at = now(), derived_from = $3, lease_until = now() - interval '1 minute' WHERE id = $1`, [t, p.id, triage.CHECK_IN]);
      await triage.sweepTimeouts(); // his claim ran out
      expect(await seen(q)).toBe(others + 1);
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]); await triage.reopenTicket(t); // he wrote again
      expect(await seen(q)).toBe(others + 2);
      expect(await seen(him)).toBe(before);
    });
    it('no phone took it: only the phones are tried again, after five minutes, until one does or somebody has it', async () => {
      const { p, t } = await held(), q = await pro(), tries: [string, boolean][] = [], due = () => cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = now() WHERE id = $1`, [t]);
      await cl.query(`UPDATE clinical.crisis_tickets SET severity_tier = 2, phones_again_at = NULL WHERE id = $1`, [t]);
      await cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = NULL`); // what other tests left
      let takes = false; const phone = async (x: string, _l: string, again = false) => { tries.push([x, again]); return takes; };
      expect(await desk.giveBack(t, p.id, phone)).toBe(true); expect(tries).toEqual([[q.id, false]]);
      const { retryPhones } = await import('../../src/lib/server/on-call');
      await retryPhones(phone); expect(tries, 'not at once').toHaveLength(1);
      await due(); tries.length = 0; await retryPhones(phone);
      expect(tries.map((x) => x[1])).toEqual(tries.map(() => true)); expect(tries.map((x) => x[0])).toContain(q.id);
      await due(); takes = true; await retryPhones(phone); expect((await ticket(t)).phones_again_at).toBeNull();
      await cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = now(), status = 'claimed', claimed_by = $2 WHERE id = $1`, [t, q.id]);
      tries.length = 0; await retryPhones(phone); expect(tries, 'somebody has it').toEqual([]);
    });
    // operator, 26 Dec: "Its ordinary alert repeats until someone claims it, also after a phone has taken it"
    it('his yes to a check-in that nobody claims: told again after a phone took the alert, until somebody has it or it is closed, and never the man himself', async () => {
      const { retryPhones, tellOfRequests } = await import('../../src/lib/server/on-call');
      const him = await pro(), q = await pro(), t = (await triage.raiseTicket({ raisedBy: him.id, source: 'manual', hint: 'check_in_yes' })).ticketId;
      const plain = (await triage.raiseTicket({ raisedBy: (await man()).id, source: 'composer' })).ticketId;
      await cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = NULL`);
      await cl.query(`UPDATE clinical.crisis_tickets SET derived_from = $2 WHERE id = $1`, [t, triage.CHECK_IN]);
      const tries: string[] = [], phone = async (x: string) => { tries.push(x); return true; };
      await tellOfRequests([t, plain], phone); expect(tries).toContain(q.id);
      const wait = +(await ticket(t)).phones_again_at - Date.now();
      expect(Math.round(wait / 60_000)).toBe(worriedCfg.yesAgainMinutes);
      expect((await ticket(plain)).phones_again_at, 'the check: any other request is as before').toBeNull();
      tries.length = 0; await retryPhones(phone); expect(tries, 'not before its time').toEqual([]);
      for (let i = 0; i < 3; i++) {
        await cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = now() WHERE id = $1`, [t]);
        tries.length = 0; await retryPhones(phone); expect(tries).toContain(q.id); expect(tries).not.toContain(him.id);
      }
      for (const status of ['claimed', 'closed']) {
        await cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = now(), status = $2, claimed_by = CASE WHEN $2 = 'claimed' THEN $3::uuid END WHERE id = $1`, [t, status, q.id]);
        tries.length = 0; await retryPhones(phone); expect(tries, status).toEqual([]); expect((await ticket(t)).phones_again_at).toBeNull();
      }
    });
    it('given back with nobody else on call: whoever goes on call next is told', async () => {
      const { p, t } = await held(), late = await pro(false);
      await cl.query(`UPDATE clinical.crisis_tickets SET severity_tier = 2 WHERE id = $1`, [t]);
      await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = $1`, [p.id]);
      expect(await desk.giveBack(t, p.id, tell)).toBe(true);
      expect(told).toEqual([]);
      const { setOnCall } = await import('../../src/lib/server/bookings');
      await setOnCall(late.id, true, tell);
      expect(told.map((x) => x.who)).toEqual([late.id]);
    });
  });

  describe('closing', () => {
    it('ships switched off, and off closes nothing', async () => {
      const fs = await import('node:fs');
      expect(JSON.parse(fs.readFileSync('config/crisis-desk.v0.json', 'utf8')).closeOn).toBe(false);
      cfg.closeOn = false;
      const { t, p } = await held();
      await triage.recordProgress(t, p.id, 'contact');
      expect(await shut(t, p)).toEqual({ ok: false, reason: 'off' });
      expect((await ticket(t)).status).toBe('claimed');
    });
    it('needs the holder, contact, one of the outcomes and a note', async () => {
      const { t, p } = await held(), other = await pro();
      expect(await shut(t, p)).toEqual({ ok: false, reason: 'no_contact' });
      await triage.recordProgress(t, p.id, 'contact');
      expect(await shut(t, other)).toEqual({ ok: false, reason: 'not_yours' });
      expect(await shut(t, p, { outcome: 'could_not_reach' })).toEqual({ ok: false, reason: 'no_outcome' });
      expect(await shut(t, p, { note: '' })).toEqual({ ok: false, reason: 'note_required' });
      expect(await shut(t, p)).toEqual({ ok: true });
      expect(await ticket(t)).toMatchObject({ status: 'closed', claimed_by: null, lease_until: null });
      await triage.sweepTimeouts();
      expect((await ticket(t)).status).toBe('closed');
      expect(await triage.claimTicket(t, other.id)).toBe(false);
    });
    it('not while his last message has no answer; once he ended the messages himself, it can', async () => {
      const { t, p, him } = await held();
      await care.postCareMessage({ ticketId: t, senderId: p.id, text: 'synthetic' });
      await care.postCareMessage({ ticketId: t, senderId: him.id, text: 'synthetic reply' }, tell);
      expect(await shut(t, p)).toEqual({ ok: false, reason: 'unanswered' });
      expect(await care.closeThread(t, him.id)).toBe(true);
      expect(await shut(t, p, { outcome: 'he_ended' })).toEqual({ ok: true });
    });
    it('he writes again: it opens again, everyone is alerted as for a new one, and it can be claimed', async () => {
      const { t, him } = await closed(), other = await pro(), round = (await ticket(t)).alert_round;
      expect((await care.postCareMessage({ ticketId: t, senderId: him.id, text: 'synthetic again' }, tell)).ok).toBe(true);
      const now = await ticket(t);
      expect(now).toMatchObject({ status: 'broadcast', claimed_by: null, alert_round: round + 1 });
      expect(+now.timeout_at).toBeGreaterThan(Date.now());
      expect(await triage.claimTicket(t, other.id)).toBe(true);
    });
    it('a message he sends at the very moment it is closed is never left on a closed request', async () => {
      const { t, p, him } = await held();
      await triage.recordProgress(t, p.id, 'contact');
      const hold = await cl.connect();
      await hold.query('BEGIN'); await hold.query(`SELECT 1 FROM clinical.crisis_tickets WHERE id = $1 FOR UPDATE`, [t]);
      const both = Promise.all([shut(t, p), care.postCareMessage({ ticketId: t, senderId: him.id, text: 'synthetic' }, tell)]);
      await new Promise((r) => setTimeout(r, 300));
      await hold.query('COMMIT'); hold.release();
      const [c, m] = await both;
      expect(m.ok).toBe(true);
      expect((await ticket(t)).status).toBe(c.ok ? 'broadcast' : 'claimed');
    });
    it('the same request sent again after it was closed opens it again', async () => {
      const him = await man(), p = await pro(), clientRef = randomUUID();
      const raise = () => triage.raiseTicket({ raisedBy: him.id, source: 'help', hint: 'not_safe', clientRef });
      const t = (await raise()).ticketId;
      await triage.claimTicket(t, p.id); await triage.recordProgress(t, p.id, 'contact');
      expect((await shut(t, p)).ok).toBe(true);
      expect(await triage.requestState(clientRef, him.id)).toBe('closed');
      expect((await raise()).ticketId).toBe(t);
      expect((await ticket(t)).status).toBe('broadcast');
    });
    it('his download says that staff wrote a note, so it never claims to be complete when it is not', async () => {
      const { him } = await closed();
      const d = await rights.exportData(him.id);
      expect(d.notesStaffWroteAboutYourRequests).toMatchObject([{ kind: 'close' }]);
      expect(d.aboutThoseNotes).toContain('not its words');
      expect(JSON.stringify(d)).not.toContain(NOTE);
    });
    it('his account and everything about the request can be deleted once it is closed', async () => {
      const { t, him } = await closed();
      await rights.requestDeletion(him.id);
      const run = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * 86_400_000));
      expect(run.purged).toContain(him.id);
      expect((await cl.query(`SELECT 1 FROM clinical.ticket_notes WHERE ticket_id = $1`, [t])).rowCount).toBe(0);
    });
  });

  describe('the pages', () => {
    const call = async (fn: any, who: Who, o: { role?: string; params?: object; form?: Record<string, string>; q?: string } = {}): Promise<any> => {
      const body = new FormData();
      for (const [k, v] of Object.entries(o.form ?? {})) body.set(k, v);
      const role = o.role ?? 'expert';
      try {
        const r = await fn({ locals: { session: { accountId: who.id, handle: who.handle, role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true } }, params: o.params ?? {},
          url: new URL(`http://x/${o.q ?? ''}`), setHeaders: () => {}, request: new Request('http://x', { method: 'POST', body }), cookies: { set() {} } });
        return r && 'data' in r && 'status' in r ? { ...r.data, status: r.status } : r;
      } catch (e: any) { if (typeof e?.status === 'number') return { status: e.status, location: e.location, body: e.body }; throw e; }
    };
    it('every one refuses a member and a moderator', async () => {
      const { t, p } = await held(), P = { id: t };
      const [a, b, c, q] = await Promise.all([import('../../src/routes/expert/ticket/[id]/+page.server'), import('../../src/routes/expert/ticket/[id]/end/+page.server'), import('../../src/routes/expert/alert/+page.server'), import('../../src/routes/expert/+page.server')]);
      const all = [a.load, ...Object.values(a.actions), b.load, ...Object.values(b.actions), c.load, q.actions.handover];
      expect(all).toHaveLength(10);
      for (const fn of all) for (const role of ['member', 'moderator']) expect((await call(fn, p, { role, params: P })).status, `${role}`).toBe(403);
      expect((await call((await import('../../src/routes/review/+page.server')).actions.decide, p, { role: 'member' })).status).toBe(403);
    });
    it('N43: only its holder opens it; a claim that ran out says so in the kind words', async () => {
      const { t, p } = await held(), other = await pro(), m = await import('../../src/routes/expert/ticket/[id]/+page.server'), P = { id: t };
      const d = await call(m.load, p, { params: P });
      expect(d.t).toMatchObject({ tier: 1, contact: false, route: 'messages', heEnded: false });
      expect(JSON.stringify(d)).not.toContain('raised'); // no account id of his on the page
      expect((await call(m.load, other, { params: P })).status).toBe(404);
      expect((await call(m.actions.progress, p, { params: P, form: { kind: 'contact' } })).done).toContain('first contact');
      await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
      expect(await call(m.load, p, { params: P })).toMatchObject({ status: 404, body: { message: triage.RETURNED_LINE } });
    });
    it('PR-18: refused, his note stays on the page; closing says it is off; the other one is asked on the queue page', async () => {
      const { t, p } = await held(), q = await pro(), P = { id: t };
      const m = await import('../../src/routes/expert/ticket/[id]/end/+page.server'), queue = await import('../../src/routes/expert/+page.server');
      expect(await call(m.actions.handOver, p, { params: P, form: { note: NOTE } })).toMatchObject({ status: 400, note: NOTE });
      cfg.closeOn = false;
      expect(await call(m.actions.close, p, { params: P, form: { outcome: 'safe_now', note: NOTE } })).toMatchObject({ status: 400, message: expect.stringContaining('switched off') });
      expect((await call(m.actions.handOver, p, { params: P, form: { note: NOTE, to: q.id } })).status).toBe(303);
      const { handovers } = await call(queue.load, q);
      expect(handovers.offers).toHaveLength(1);
      expect(JSON.stringify(handovers)).not.toContain(NOTE);
      expect(await call(queue.actions.handover, q, { form: { id: handovers.offers[0].id, answer: 'yes' } })).toMatchObject({ status: 303, location: `/expert/ticket/${t}` });
      expect((await call(m.actions.takeBack, p, { params: P })).status).toBe(303);
      expect((await ticket(t)).claimed_by).toBe(q.id);
    });
    it('no consent and inviting is off: the page does not send the reviewer to a choice that is not there (review finding 4)', async () => {
      const him = await man(false), r = await pro(), m = await import('../../src/routes/review/+page.server');
      const i = (await cl.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version) VALUES ($1, $2, 'distress', '{synthetic}', 'v0') RETURNING id`, [randomUUID(), him.id])).rows[0].id as string;
      const go = async () => (await call(m.actions.decide, r, { form: { id: i, outcome: 'professional', tier: '2' } })).message as string;
      expect(await go()).not.toContain('Invite him');
      expect(await go()).toContain('Waiting');
      worriedCfg.askOn = true;
      expect(await go()).toContain('Invite him to talk instead');
    });
    it('PR-07: says what became of the request he was alerted about, and no name', async () => {
      const him = await man(), p = await pro(), other = await pro(), m = await import('../../src/routes/expert/alert/+page.server');
      expect((await call(m.load, p)).alert).toBeNull();
      const t = (await triage.raiseTicket({ raisedBy: him.id, source: 'help', hint: 'not_safe' })).ticketId;
      await cl.query(`INSERT INTO clinical.alert_outbox (ticket_id, recipient, step, status, sent_at) VALUES ($1, $2, 'push', 'sent', now())`, [t, p.id]);
      const d = await call(m.load, p);
      expect(d.alert).toMatchObject({ state: 'waiting', tier: 1 }); expect(d.waiting).toBeGreaterThan(0);
      expect(JSON.stringify(d)).not.toContain(him.handle);
      await triage.claimTicket(t, other.id);
      expect((await call(m.load, p)).alert.state).toBe('taken');
      const next = (await import('../../src/routes/signin/next/+server')).GET;
      expect((await call(next, p, { q: '?alert=1' })).location).toBe('/expert/alert');
      expect((await call(next, p)).location).toBe('/expert');
    });
    it('HP-05: he sees whether a professional has his request, and that it is closed; never more', async () => {
      const { t, p, him } = await held(), m = await import('../../src/routes/care/+page.server');
      const state = async () => (await call(m.load, him, { role: 'member' })).thread.held;
      expect(await state()).toBe('yes');
      await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
      expect(await state()).toBe('no');
      await triage.sweepTimeouts(); await triage.claimTicket(t, p.id); await triage.recordProgress(t, p.id, 'contact'); await shut(t, p);
      expect(await state()).toBe('closed');
    });
    it('PR-10: a choice is recorded, one put off is not on the list until it is time, and a refusal keeps what was written', async () => {
      const him = await man(), r = await pro(false), m = await import('../../src/routes/review/+page.server');
      const i = (await cl.query(`INSERT INTO clinical.review_items (created_at, post_ref, account_ref, queue, categories, lexicon_version) VALUES ('2000-01-01', $1, $2, 'distress', '{synthetic}', 'v0') RETURNING id`, [randomUUID(), him.id])).rows[0].id;
      const list = async () => (await call(m.load, r, { q: '?why=synthetic' })).items;
      expect((await list()).map((x: any) => x.id)).toContain(i);
      expect(await call(m.actions.decide, r, { form: { id: i, outcome: 'professional', reason: NOTE } })).toMatchObject({ status: 400, failed: i, reason: NOTE });
      expect(await call(m.actions.decide, r, { form: { id: i, outcome: 'waiting', hours: '5', reason: NOTE } })).toEqual({ done: 'waiting' });
      expect((await list()).map((x: any) => x.id)).not.toContain(i);
      await cl.query(`UPDATE clinical.review_items SET follow_up_at = now() - interval '1 minute' WHERE id = $1`, [i]);
      expect((await list()).find((x: any) => x.id === i)).toMatchObject({ back: true, hasNote: true });
      // his note is sealed until someone opens it: with the reason he gave for opening the queue, logged, and counted
      expect(JSON.stringify(await list())).not.toContain(NOTE);
      expect(await call(m.actions.note, r, { q: '?why=', form: { id: i } })).toMatchObject({ status: 400 });
      expect(await call(m.actions.note, r, { q: '?why=synthetic', form: { id: i } })).toEqual({ noteOf: i, note: NOTE });
      expect((await au.query(`SELECT 1 FROM audit.log WHERE event_type = 'review.decrypt' AND actor = $1`, [r.id])).rowCount).toBe(1);
      expect((await call(m.actions.note, r, { role: 'member', q: '?why=synthetic', form: { id: i } })).status).toBe(403);
      expect(await call(m.actions.decide, r, { form: { id: i, outcome: 'none', reason: 'synthetic' } })).toEqual({ done: 'none' });
    });
  });

  describe('what a reviewer decides', () => {
    const item = async (him: Who) => (await cl.query(
      `INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version) VALUES ($1, $2, 'distress', '{synthetic}', 'v0') RETURNING id`, [randomUUID(), him.id])).rows[0].id as string;
    const row = async (i: string) => (await cl.query(`SELECT * FROM clinical.review_items WHERE id = $1`, [i])).rows[0];
    const decide = async (itemId: string, outcome: string, o: object = {}, by?: Who) =>
      desk.decideReview({ itemId, reviewer: { accountId: (by ?? await pro(false)).id, role: 'expert' }, outcome, ...o }, tell);

    it('nothing chosen, or something else, decides nothing', async () => {
      const i = await item(await man());
      for (const o of ['', 'hide', 'remove']) expect(await decide(i, o)).toEqual({ ok: false, reason: 'no_outcome' });
      expect(await decide('nonsense', 'none', { reason: 'x' })).toEqual({ ok: false, reason: 'gone' });
      expect((await row(i)).status).toBe('open');
    });
    it('"No action needed" needs a reason, which is sealed and in no log', async () => {
      const i = await item(await man());
      expect(await decide(i, 'none')).toEqual({ ok: false, reason: 'note_required' });
      expect(await decide(i, 'none', { reason: NOTE })).toEqual({ ok: true });
      const r = await row(i);
      expect(r).toMatchObject({ status: 'reviewed', outcome: 'none' });
      expect(r.outcome_note_enc.toString('latin1')).not.toContain(NOTE);
      const log = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'review.decided' AND meta->>'itemId' = $1`, [i])).rows;
      expect(log).toEqual([{ meta: { itemId: i } }]);
    });
    it('"Bring in a professional": a request with the tier the reviewer chose, and the team is alerted; nothing says he asked', async () => {
      const him = await man(), i = await item(him), on = await pro();
      expect(await decide(i, 'professional')).toEqual({ ok: false, reason: 'pick_tier' });
      expect(await decide(i, 'professional', { tier: 2 })).toEqual({ ok: true });
      const t = await ticket((await row(i)).ticket_ref);
      expect(t).toMatchObject({ severity_tier: 2, status: 'open', raised_by: him.id });
      expect(told.map((x) => x.who)).toEqual([on.id]);
      expect(await care.ownThreads(him.id)).toEqual([]); // no messages opened for a man who did not ask
      const j = await item(him);
      expect(await decide(j, 'professional', { tier: 1 })).toEqual({ ok: true });
      expect(await ticket((await row(j)).ticket_ref)).toMatchObject({ severity_tier: 1, status: 'broadcast' });
    });
    it('without his consent nothing goes to a professional under his name, and the item stays', async () => {
      const him = await man(false), i = await item(him);
      expect(await decide(i, 'professional', { tier: 1 })).toEqual({ ok: false, reason: 'no_consent' });
      expect((await row(i)).status).toBe('open');
      expect((await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1`, [him.id])).rowCount).toBe(0);
    });
    it('"Invite him to talk" goes to the team through the ask-first way, and not at all while that is off', async () => {
      const him = await man(), i = await item(him), reviewer = await pro(false);
      expect(await decide(i, 'invite', {}, reviewer)).toEqual({ ok: false, reason: 'off' });
      worriedCfg.askOn = true;
      expect(await decide(i, 'invite', { reason: NOTE }, reviewer)).toEqual({ ok: true });
      const c = (await cl.query(`SELECT w.id, r.sent_as FROM clinical.worries w JOIN clinical.worry_reports r ON r.worry_id = w.id WHERE w.about_ref = $1`, [him.id])).rows;
      expect(c).toHaveLength(1); expect(c[0].sent_as).toBe('staff');
      expect(await w.worriesSentBy(reviewer.id)).toEqual([]); // work, not something he sent as a brother
      expect(await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1`, [him.id])).toMatchObject({ rowCount: 0 });
    });
    it('"Invite him to talk": if the worry can not be stored, the item stays open; nothing is lost (review finding 3)', async () => {
      worriedCfg.askOn = true;
      const reviewer = await pro(), him = await man(), i = await item(him);
      const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
      try {
        await owner.query(`ALTER TABLE clinical.worry_reports ADD CONSTRAINT synthetic_break CHECK (sent_as <> 'staff') NOT VALID`);
        await expect(decide(i, 'invite', { reason: NOTE }, reviewer)).rejects.toThrow();
      } finally { await owner.query(`ALTER TABLE clinical.worry_reports DROP CONSTRAINT IF EXISTS synthetic_break`); await owner.end(); }
      expect((await cl.query(`SELECT status, outcome FROM clinical.review_items WHERE id = $1`, [i])).rows[0]).toEqual({ status: 'open', outcome: null });
      expect((await cl.query(`SELECT 1 FROM clinical.worries WHERE about_ref = $1`, [him.id])).rowCount).toBe(0);
      expect(await decide(i, 'invite', { reason: NOTE }, reviewer)).toEqual({ ok: true });
      expect((await cl.query(`SELECT 1 FROM clinical.worries WHERE about_ref = $1`, [him.id])).rowCount).toBe(1);
    });
    it('opening a reviewer\'s note counts in every watch on staff reads (review finding 6)', async () => {
      const fs = await import('node:fs'), src = (f: string) => fs.readFileSync(f, 'utf8');
      for (const f of ['src/lib/server/monitor-core.js', 'src/lib/server/decrypt-guard.ts', 'config/security-watch.v0.json', 'config/monitor.v0.json'])
        expect(src(f).match(/worry\.decrypt'?"?,? ?\s*'?"?review\.decrypt/g)?.length, f).toBe((src(f).match(/question\.decrypt'?"?,\s*'?"?worry\.decrypt/g) ?? []).length);
    });
    it('"Waiting" comes back when it is time, and only 1 to 72 hours', async () => {
      const i = await item(await man());
      for (const hours of [0, 73, 1.5, undefined]) expect(await decide(i, 'waiting', { hours })).toEqual({ ok: false, reason: 'bad_hours' });
      expect(await decide(i, 'waiting', { hours: 72 })).toEqual({ ok: true });
      const r = await row(i);
      expect(r.status).toBe('open');
      expect(Math.round((+r.follow_up_at - Date.now()) / 3_600_000)).toBe(72);
      expect(await decide(i, 'none', { reason: 'synthetic' })).toEqual({ ok: true }); // decided after all
      expect(await row(i)).toMatchObject({ status: 'reviewed', follow_up_at: null });
    });
    it('"Refer to a service" only with a listed service that has a check date; none is listed now', async () => {
      const i = await item(await man());
      expect(desk.services()).toEqual([]);
      expect(await decide(i, 'refer', { service: 'made-up' })).toEqual({ ok: false, reason: 'no_service' });
    });
    it('a staff moderator may pick any of the five, under the same rules as a professional, and each is logged as his (operator, 25 Dec)', async () => {
      const mod = await man();
      await op.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [mod.id]);
      const as = async (outcome: string, o: object = {}) => { const i = await item(await man()); return { i, r: await desk.decideReview({ itemId: i, reviewer: { accountId: mod.id, role: 'moderator' }, outcome, ...o }, tell) }; };
      worriedCfg.askOn = true;
      const done = [await as('professional', { tier: 2 }), await as('invite', { reason: NOTE }), await as('waiting', { hours: 5 }), await as('none', { reason: NOTE })];
      for (const { i, r } of done) {
        expect(r).toEqual({ ok: true });
        expect((await row(i)).reviewed_by).toBe(mod.id);
        expect((await au.query(`SELECT 1 FROM audit.log WHERE event_type = 'review.decided' AND actor = $1 AND meta->>'itemId' = $2`, [mod.id, i])).rowCount).toBe(1);
      }
      // the same limits as anyone: a listed service (none is yet), a reason, his consent
      expect((await as('refer', { service: 'made-up' })).r).toEqual({ ok: false, reason: 'no_service' });
      expect((await as('none')).r).toEqual({ ok: false, reason: 'note_required' });
      const no = await item(await man(false));
      expect(await desk.decideReview({ itemId: no, reviewer: { accountId: mod.id, role: 'moderator' }, outcome: 'professional', tier: 1 }, tell)).toEqual({ ok: false, reason: 'no_consent' });
    });
    it('two reviewers at once: one decides; nobody decides about his own post', async () => {
      const him = await man(), i = await item(him), [a, b] = [await pro(false), await pro(false)];
      expect(await decide(i, 'none', { reason: 'x' }, him)).toEqual({ ok: false, reason: 'own_post' });
      const hold = await cl.connect();
      await hold.query('BEGIN'); await hold.query(`SELECT 1 FROM clinical.review_items WHERE id = $1 FOR UPDATE`, [i]);
      const both = Promise.all([decide(i, 'professional', { tier: 1 }, a), decide(i, 'professional', { tier: 1 }, b)]);
      await new Promise((r) => setTimeout(r, 300));
      await hold.query('COMMIT'); hold.release();
      expect((await both).filter((r) => r.ok)).toHaveLength(1);
      expect((await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1`, [him.id])).rowCount).toBe(1);
    });
  });
});
