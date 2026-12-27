import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/worried.v0.json';

/**
 * HP-06 / PR-12 "Someone from MCSA would like to check in. Open to it?" (operator, 19 Oct) — Tier 1, real database, synthetic
 * words only. The guarantees:
 *  - it ships switched OFF, and off means no man is ever asked;
 *  - only the professional holding the worry, who has read it, can ask; once per worry, and not again soon after;
 *  - the man learns that MCSA would like to check in, and nothing else: not a worry, not who, in no list, download or log;
 *  - no thread without his yes, and his consent is stored before the thread; "not now" opens nothing;
 *  - his yes opens one thread, however often it is sent, with the professional holding it, or with the queue when nobody does;
 *  - a professional who then goes quiet loses the thread to the others: a man who said yes is not left waiting.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 check-in-ask SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('"Open to it?"', () => {
  let id: typeof import('../../src/lib/server/identity');
  let w: typeof import('../../src/lib/server/worried');
  let care: typeof import('../../src/lib/server/care');
  let triage: typeof import('../../src/lib/server/triage');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let rights: typeof import('../../src/lib/server/rights');
  let rec: typeof import('../../src/lib/server/receipts');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;
  const pros: string[] = [];
  let wasOn: string[] = [];
  type Who = { id: string; handle: string };
  const man = async (): Promise<Who> => {
    const handle = 'Q_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pro = async (): Promise<Who> => {
    const p = await man();
    await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]);
    await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [p.id]);
    pros.push(p.id);
    return p;
  };
  const told: { who: string; line: string }[] = [];
  const tell = async (who: string, line: string) => { told.push({ who, line }); };
  const row = async (c: string) => (await cl.query(`SELECT * FROM clinical.worries WHERE id = $1`, [c])).rows[0];
  const worry = async (about: Who) => {
    const m = await man();
    expect((await w.raiseWorry({ accountId: m.id, aboutHandle: about.handle, note: 'something-synthetic', from: 'brother' }, tell)).ok).toBe(true);
    return { from: m, c: (await cl.query(`SELECT id FROM clinical.worries WHERE about_ref = $1 AND closed_at IS NULL`, [about.id])).rows[0].id as string };
  };
  /** a worry about him, claimed and read by p */
  const held = async (p?: Who, a?: Who) => {
    const him = a ?? await man(), who = p ?? await pro(), { from, c } = await worry(him);
    expect(await w.claimWorry(c, who.id)).toBe('won');
    expect((await w.openWorry({ id: c, expertId: who.id, reason: 'synthetic' })).ok).toBe(true);
    return { him, p: who, from, c };
  };
  const asked = async () => {
    const h = await held();
    expect(await w.askHim({ id: h.c, expertId: h.p.id })).toEqual({ ok: true });
    told.length = 0;
    return { ...h, ask: (await w.myCheckInAsk(h.him.id))!.id };
  };
  const yes = (m: Who, ask: string) => w.answerCheckIn({ accountId: m.id, id: ask, answer: 'yes' }, tell);
  const tickets = async (m: Who) => (await cl.query(`SELECT * FROM clinical.crisis_tickets WHERE raised_by = $1`, [m.id])).rows;
  const consents = async (m: Who) => (await op.query(`SELECT * FROM operational.consent_records WHERE account_id = $1 AND purpose = 'check_in_yes'`, [m.id])).rows;
  const lines = async (m: Who) => (await op.query(`SELECT text, why, ref FROM operational.notifications WHERE account_id = $1`, [m.id])).rows;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    w = await import('../../src/lib/server/worried');
    care = await import('../../src/lib/server/care');
    triage = await import('../../src/lib/server/triage');
    guard = await import('../../src/lib/server/decrypt-guard');
    rights = await import('../../src/lib/server/rights');
    rec = await import('../../src/lib/server/receipts');
    [op, cl, au] = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    wasOn = (await op.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id);
  });
  beforeEach(async () => {
    guard._resetForTests();
    told.length = 0;
    cfg.askOn = true;
    await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [pros]);
  });
  afterAll(async () => {
    cfg.askOn = false;
    if (pros.length) await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [pros]);
    if (wasOn.length) await op.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [wasOn]);
    await Promise.all([op, cl, au].map((p) => p?.end()));
  });

  it('ships switched off, and off asks nobody', async () => {
    const fs = await import('node:fs');
    expect(JSON.parse(fs.readFileSync('config/worried.v0.json', 'utf8')).askOn).toBe(false);
    cfg.askOn = false;
    const { him, p, c } = await held();
    expect(await w.askHim({ id: c, expertId: p.id })).toEqual({ ok: false, reason: 'off' });
    expect(await w.myCheckInAsk(him.id)).toBeNull();
    expect(await lines(him)).toEqual([]);
  });

  it('switched off again later: a question already sent is not shown, and a yes opens nothing', async () => {
    const { him, ask } = await asked();
    cfg.askOn = false;
    expect(await w.myCheckInAsk(him.id)).toBeNull();
    expect(await yes(him, ask)).toEqual({ ok: false, reason: 'gone' });
    expect(await tickets(him)).toEqual([]);
  });

  it('only the one holding it, after reading it; and only once, even when sent many times at once', async () => {
    const him = await man(), p = await pro(), other = await pro(), { c } = await worry(him);
    expect(await w.askHim({ id: c, expertId: p.id })).toEqual({ ok: false, reason: 'not_yours' });
    await w.claimWorry(c, p.id);
    expect(await w.askHim({ id: c, expertId: p.id })).toEqual({ ok: false, reason: 'unread' });
    await w.openWorry({ id: c, expertId: p.id, reason: 'synthetic' });
    expect(await w.askHim({ id: c, expertId: other.id })).toEqual({ ok: false, reason: 'not_yours' });
    expect(await w.askHim({ id: 'nonsense', expertId: p.id })).toEqual({ ok: false, reason: 'not_yours' });
    // the row is held until all six have looked and seen that nobody asked yet: then they really race
    const hold = await cl.connect();
    await hold.query('BEGIN'); await hold.query(`SELECT 1 FROM clinical.worries WHERE id = $1 FOR UPDATE`, [c]);
    const racing = Promise.all(Array.from({ length: 6 }, () => w.askHim({ id: c, expertId: p.id })));
    await new Promise((r) => setTimeout(r, 400));
    await hold.query('COMMIT'); hold.release();
    const all = await racing;
    expect(all.filter((r) => r.ok)).toHaveLength(1);
    expect(all.filter((r) => !r.ok).every((r) => !r.ok && r.reason === 'already_asked')).toBe(true);
    expect(await lines(him)).toHaveLength(1);
  });

  it('a claim that ran out can no longer ask', async () => {
    const { p, c } = await held();
    await cl.query(`UPDATE clinical.worries SET claimed_until = now() - interval '1 minute' WHERE id = $1`, [c]);
    expect(await w.askHim({ id: c, expertId: p.id })).toEqual({ ok: false, reason: 'not_yours' });
  });

  it('a new worry soon after does not ask him again; after the wait it can', async () => {
    const { him, p, ask, c } = await asked();
    await w.answerCheckIn({ accountId: him.id, id: ask, answer: 'no' }, tell);
    expect((await w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic' })).ok).toBe(true);
    const next = await held(p, him);
    expect(await w.askHim({ id: next.c, expertId: p.id })).toEqual({ ok: false, reason: 'too_soon' });
    expect(await w.myCheckInAsk(him.id)).toBeNull();
    await cl.query(`UPDATE clinical.worries SET asked_at = now() - make_interval(days => $2, mins => 1) WHERE id = $1`, [c, cfg.askAgainDays]);
    expect(await w.askHim({ id: next.c, expertId: p.id })).toEqual({ ok: true });
  });

  it('his notice says nothing about a worry, and his page gets only the question and its time', async () => {
    const { him, c } = await asked();
    const [n] = await lines(him);
    expect(n).toMatchObject({ why: 'check_in', ref: null });
    expect(n.text).not.toMatch(/worr|check in|help|crisis|concern|safe/i);
    const a = await w.myCheckInAsk(him.id);
    expect(Object.keys(a!).sort()).toEqual(['at', 'id', 'question']);
    expect(a!.question).toBe('Someone from MCSA would like to check in. Open to it?');
    expect(a!.id).not.toBe(c);
  });

  it('nobody else can see or answer it', async () => {
    const { him, from, p, ask, c } = await asked();
    for (const x of [from, p, await man()]) {
      expect(await w.myCheckInAsk(x.id)).toBeNull();
      expect(await yes(x, ask)).toEqual({ ok: false, reason: 'gone' });
    }
    expect(await yes(him, c)).toEqual({ ok: false, reason: 'gone' }); // the case's own id is not a way in
    expect((await row(c)).answer).toBeNull();
  });

  it('the professional sees sent, seen and the answer', async () => {
    const h = await held();
    const mine = async () => (await w.myClaimedWorries(h.p.id)).find((x) => x.id === h.c)!.ask;
    expect(await mine()).toBeNull();
    await w.askHim({ id: h.c, expertId: h.p.id });
    expect(await mine()).toMatchObject({ seenAt: null, answer: null, ticketId: null });
    const a = await w.myCheckInAsk(h.him.id);
    const first = (await mine())!.seenAt;
    expect(first).toBeInstanceOf(Date);
    await w.myCheckInAsk(h.him.id);
    expect((await mine())!.seenAt).toEqual(first);
    const r = await yes(h.him, a!.id);
    expect(await mine()).toMatchObject({ answer: 'yes', ticketId: r.ok && r.ticketId });
  });

  it('yes: his consent, with the exact words, then one thread with the professional holding it', async () => {
    const { him, p, ask } = await asked();
    const all = await Promise.all(Array.from({ length: 5 }, () => yes(him, ask)));
    expect(new Set(all.map((r) => (r.ok ? r.ticketId : r.reason))).size).toBe(1);
    const [t, ...more] = await tickets(him);
    expect(more).toEqual([]);
    expect(t).toMatchObject({ claimed_by: p.id, status: 'claimed', severity_tier: null, content_enc: null });
    const kept = await consents(him);
    expect(kept).toHaveLength(1);
    expect(new Date(kept[0].at).getTime()).toBeLessThanOrEqual(new Date(t.created_at).getTime());
    const words = (await op.query(`SELECT wording FROM operational.consent_wordings WHERE version = $1`, [kept[0].wording_version])).rows[0].wording as string;
    for (const s of [cfg.ask.question, cfg.ask.whatYesMeans, cfg.ask.yes]) expect(words).toContain(s);
    expect(await id.currentConsents(him.id)).not.toHaveProperty('check_in_yes');
    expect(told.map((x) => x.who)).toEqual([p.id]); // told once, though he sent it five times
    expect(told[0].line).toBe(cfg.alertText);

    // both can write and read; he can stop it
    expect((await care.postCareMessage({ ticketId: t.id, senderId: p.id, text: 'Aweh (synthetic).' }, tell)).ok).toBe(true);
    expect((await care.postCareMessage({ ticketId: t.id, senderId: him.id, text: 'Hello (synthetic).' }, tell)).ok).toBe(true);
    expect(await care.ownThreads(him.id)).toMatchObject([{ id: t.id, saidYes: true }]); // his page must not say he asked for help
    expect(await care.careHeldBy(t.id, p.id)).toMatchObject({ saidYes: true });
    const r = await care.readCareThread({ ticketId: t.id, readerId: him.id, reason: 'his own messages' });
    expect(r.ok && r.messages).toHaveLength(2);
    expect(await care.closeThread(t.id, him.id)).toBe(true);
    expect(await care.postCareMessage({ ticketId: t.id, senderId: p.id, text: 'x' }, tell)).toEqual({ ok: false, reason: 'closed' });
  });

  it('no consent stored, no thread: he is told to try again, and can', async () => {
    const { him, ask, c } = await asked();
    const spy = vi.spyOn(id, 'recordOnceConsent').mockRejectedValue(new Error('synthetic: the store is down'));
    expect(await yes(him, ask)).toEqual({ ok: false, reason: 'try_again' });
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
    expect(await tickets(him)).toEqual([]);
    expect((await row(c)).answer).toBeNull();
    expect((await yes(him, ask)).ok).toBe(true);
  });

  it('not now: nothing opens, nobody is alerted, and it is not asked again; he may still change his mind', async () => {
    const { him, p, ask, c } = await asked();
    expect(await w.answerCheckIn({ accountId: him.id, id: ask, answer: 'no' }, tell)).toEqual({ ok: true, answer: 'no', ticketId: null });
    expect([await tickets(him), await consents(him), told]).toEqual([[], [], []]);
    expect(await w.myCheckInAsk(him.id)).toBeNull();
    expect(await w.askHim({ id: c, expertId: p.id })).toEqual({ ok: false, reason: 'already_asked' });
    expect(await yes(him, ask)).toMatchObject({ ok: true, answer: 'yes' });
    // a late "not now" (an old page) does not undo the open thread: closing it is his own button there
    expect(await w.answerCheckIn({ accountId: him.id, id: ask, answer: 'no' }, tell)).toMatchObject({ ok: true, answer: 'yes' });
  });

  it('the case was closed while he thought about it: the question is gone, and a yes opens nothing', async () => {
    const { him, p, ask, c } = await asked();
    expect((await w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic' })).ok).toBe(true);
    expect(await w.myCheckInAsk(him.id)).toBeNull();
    expect(await yes(him, ask)).toEqual({ ok: false, reason: 'gone' });
    expect(await tickets(him)).toEqual([]);
  });

  it('nobody holds it any more: his yes goes to the queue, the team on call is told, and any of them can take it', async () => {
    const { him, p, ask, c } = await asked();
    expect(await w.putBackWorry(c, p.id)).toBe(true);
    const other = await pro();
    const r = await yes(him, ask);
    const [t] = await tickets(him);
    expect(t).toMatchObject({ status: 'open', claimed_by: null });
    expect(told.map((x) => x.who).sort()).toEqual([other.id, p.id].sort());
    expect(await triage.claimResult(r.ok ? r.ticketId! : '', other.id)).toBe('won');
    expect(await care.careHeldBy(t.id, other.id)).not.toBeNull();
    expect(await care.careHeldBy(t.id, p.id)).toBeNull();
  });

  it('the claim ran out before his yes: the thread is not given to someone who may be gone', async () => {
    const { him, ask, c } = await asked();
    await cl.query(`UPDATE clinical.worries SET claimed_until = now() - interval '1 minute' WHERE id = $1`, [c]);
    await yes(him, ask);
    expect((await tickets(him))[0]).toMatchObject({ status: 'open', claimed_by: null });
  });

  it('a professional who goes quiet loses the thread to the queue; one who answers keeps it for the set time', async () => {
    const { him, p, ask } = await asked();
    await yes(him, ask);
    const [t] = await tickets(him);
    const left = async () => ((await tickets(him))[0].lease_until.getTime() - Date.now()) / 3600_000;
    expect(await left()).toBeCloseTo(cfg.threadHours, 1);
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() + interval '1 hour' WHERE id = $1`, [t.id]);
    expect((await care.postCareMessage({ ticketId: t.id, senderId: p.id, text: 'Synthetic.' }, tell)).ok).toBe(true);
    expect(await left()).toBeCloseTo(cfg.threadHours, 1); // his answer renews this time, not the ten minutes of an emergency
    await triage.sweepTimeouts();
    expect((await tickets(him))[0].status).toBe('claimed');

    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 minute' WHERE id = $1`, [t.id]);
    await triage.sweepTimeouts();
    expect((await tickets(him))[0]).toMatchObject({ status: 'open', claimed_by: null, severity_tier: null });
    expect((await cl.query(`SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1`, [t.id])).rows[0].kind).toBe('lease_lapsed');
    expect((await lines(p)).at(-1)?.text, 'the team on call hears that he waits').toBe('Something new is waiting for the on-call team.');
    expect(await triage.claimTicket(t.id, p.id)).toBe(true);
    expect(await left()).toBeCloseTo(cfg.threadHours, 1);
  });

  it('the look-up of who is on call fails: the sweep still finishes, and the thread is back in the queue', async () => {
    const { him, ask } = await asked();
    await yes(him, ask);
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 minute' WHERE raised_by = $1`, [him.id]);
    const db = await import('../../src/lib/server/db'), pool = db.getPool('operational'), real = pool.query;
    const spy = vi.spyOn(pool, 'query').mockImplementation(function (this: pg.Pool, ...a: unknown[]) {
      return String(a[0]).includes('operational.on_call') ? Promise.reject(new Error('synthetic: down')) : (real as (...x: unknown[]) => unknown).apply(pool, a);
    } as never);
    await expect(triage.sweepTimeouts()).resolves.toBeGreaterThan(0);
    expect(spy.mock.calls.some((c) => String((c as unknown[])[0]).includes('operational.on_call'))).toBe(true);
    spy.mockRestore();
    expect((await tickets(him))[0].status).toBe('open');
  });

  it('a heavy check-in someone claimed is not swept by this: only tier 1 and his own yes come back', async () => {
    const m = await man(), p = await pro();
    const r = await triage.raiseTicket({ raisedBy: m.id, source: 'checkin', hint: 'heavy' });
    await triage.claimTicket(r.ticketId, p.id);
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 hour' WHERE id = $1`, [r.ticketId]);
    await triage.sweepTimeouts();
    expect((await tickets(m))[0].status).toBe('claimed');
  });

  it('a request that only says it came from a check-in opens no thread', async () => {
    const m = await man();
    await triage.raiseTicket({ raisedBy: m.id, source: 'manual', hint: 'check_in_yes' });
    expect(await care.ownThreads(m.id)).toEqual([]);
  });

  it('his download shows the question and his answer, and neither it nor the logs say worry or who', async () => {
    const { him, from, ask, c } = await asked();
    await yes(him, ask);
    const x = await rights.exportData(him.id);
    expect(x.checkInsOffered).toHaveLength(1);
    expect(x.checkInsOffered[0]).toMatchObject({ answer: 'yes' });
    const text = JSON.stringify({ ...x, notListed: '' });
    for (const s of [from.id, from.handle, c, 'something-synthetic', 'worry.']) expect(text).not.toContain(s);
    const list = await rec.receipts(him.id);
    expect(list.find((r) => r.title === 'Saying yes to a check-in')).toMatchObject({ listTitle: 'A private choice', status: 'Yes, that once' });
    // the audit log never puts him and the case in one entry
    const both = (await au.query(`SELECT count(*)::int n FROM audit.log WHERE (actor = $1 OR meta::text LIKE '%' || $1 || '%') AND meta::text LIKE '%' || $2 || '%'`, [him.id, c])).rows[0].n;
    expect(both).toBe(0);
    expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'worry.asked' AND meta->>'worryId' = $1`, [c])).rows[0].n).toBe(1);
  });

  it('a question he never opened is in his download too: he was sent it', async () => {
    const h = await held();
    await w.askHim({ id: h.c, expertId: h.p.id });
    expect((await rights.exportData(h.him.id)).checkInsOffered[0]).toMatchObject({ answer: null, openedAt: null });
  });
});
