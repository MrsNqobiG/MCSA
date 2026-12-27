import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/worried.v0.json';

/**
 * "I'm worried about him" (operator, 19 Oct, 25 Oct and 23 Dec) — Tier 1, real database, synthetic words only. The guarantees:
 *  - any signed-in man can tell the on-call professionals; the daily limit is held even when many are sent at once;
 *  - only a verified professional who is ON CALL sees that a worry waits, and only the one who claims it learns who it is about
 *    or reads a word, with a reason, logged first; nobody but the man who sent it can learn who sent it;
 *  - the man it is about cannot learn of it from his download, his access log, his notifications or the staff side;
 *  - a staff moderator learns only that one exists; no words or names reach the audit log or an alert;
 *  - several worries about one man are one case; words that arrive while it is being closed are never closed unread;
 *  - a professional who goes quiet does not keep it: after the claim time others can take it.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 worried SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('I\'m worried about him', () => {
  let id: typeof import('../../src/lib/server/identity');
  let w: typeof import('../../src/lib/server/worried');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let rights: typeof import('../../src/lib/server/rights');
  let access: typeof import('../../src/lib/server/access-log');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool, owner: pg.Pool;
  const pros: string[] = [];
  let wasOn: string[] = [];
  const END = `INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`;

  type Who = { id: string; handle: string };
  const man = async (): Promise<Who> => {
    const handle = 'W_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pro = async (onCall: 'on' | 'off' | 'backup' = 'on'): Promise<Who> => {
    const p = await man();
    await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]);
    await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, $3)`, [p.id, onCall === 'backup', onCall !== 'off']);
    pros.push(p.id);
    return p;
  };
  const WORDS = 'He said something-synthetic last night.';
  const told: { who: string; line: string }[] = [];
  const tell = async (who: string, line: string) => { told.push({ who, line }); };
  const send = (from: Who, about: Who, over: Partial<Parameters<typeof w.raiseWorry>[0]> = {}) =>
    w.raiseWorry({ accountId: from.id, aboutHandle: about.handle, note: WORDS, from: 'brother', clientRef: randomUUID(), ...over }, tell);
  const caseOf = async (about: Who) => (await cl.query(`SELECT * FROM clinical.worries WHERE about_ref = $1 ORDER BY opened_at`, [about.id])).rows;
  const sentBy = async (m: Who) => (await cl.query(`SELECT count(*)::int n FROM clinical.worry_reports WHERE raised_by = $1`, [m.id])).rows[0].n as number;
  const raised = async (about?: Who) => { const a = about ?? await man(), m = await man(); expect((await send(m, a)).ok).toBe(true); return { a, m, c: (await caseOf(a)).at(-1)!.id as string }; };
  const read = (c: string, p: Who, reason = 'synthetic reason') => w.openWorry({ id: c, expertId: p.id, reason });
  const waits = async (p: Who, c: string) => (await w.waitingWorries(p.id)).some((x) => x.id === c);

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    w = await import('../../src/lib/server/worried');
    guard = await import('../../src/lib/server/decrypt-guard');
    rights = await import('../../src/lib/server/rights');
    access = await import('../../src/lib/server/access-log');
    [op, cl, au, owner] = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    await owner.query(END);
    // the shared test database has other professionals on call: off for this file, back on after it
    wasOn = (await op.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id);
  });
  beforeEach(async () => {
    guard._resetForTests();
    told.length = 0;
    await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [pros]);
  });
  afterAll(async () => {
    await owner.query(END);
    await op.query(`UPDATE operational.accounts SET expert_status = 'none', role = 'member' WHERE id = ANY($1::uuid[])`, [pros]);
    await op.query(`DELETE FROM operational.on_call WHERE account_id = ANY($1::uuid[])`, [pros]);
    await op.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [wasOn]);
    guard._setOverallCeilingForTests(null);
    await Promise.all([op.end(), cl.end(), au.end(), owner.end()]);
  });

  /* F311: a worry held by a professional who goes */
  const holding = async () => { const p = await pro(), other = await pro(), { a, c } = await raised(); expect(await w.claimWorry(c, p.id)).toBe('won'); expect((await read(c, p)).ok).toBe(true); return { p, other, a, c }; };
  it('a professional asks for deletion while he holds a worry: it waits for the others at once, and another can claim and read it', async () => {
    const { p, other, a, c } = await holding(); expect(await waits(other, c)).toBe(false);
    await rights.requestDeletion(p.id);
    expect((await caseOf(a))[0]).toMatchObject({ claimed_by: null, claimed_until: null, read_at: null, closed_at: null }); expect(await waits(other, c)).toBe(true);
    expect((await au.query(`SELECT meta FROM audit.log WHERE event_type = 'worry.put_back' AND actor = $1`, [p.id])).rows).toEqual([{ meta: { worryId: c, reason: 'left' } }]);
    expect(await w.claimWorry(c, other.id)).toBe('won'); expect(await read(c, other)).toMatchObject({ ok: true, about: a.handle });
  });
  it('the same if he is no longer a verified professional, or his account is gone; one who stays keeps his', async () => {
    const [off, gone, stays] = [await holding(), await holding(), await holding()];
    await op.query(`UPDATE operational.accounts SET expert_status = 'none' WHERE id = $1`, [off.p.id]); await owner.query('DELETE FROM operational.accounts WHERE id = $1', [gone.p.id]);
    await Promise.all([w.sweepWorryLeavers(), w.sweepWorryLeavers()]);
    expect([(await caseOf(off.a))[0].claimed_by, (await caseOf(gone.a))[0].claimed_by, (await caseOf(stays.a))[0].claimed_by]).toEqual([null, null, stays.p.id]);
    expect((await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE event_type = 'worry.put_back' AND meta->>'worryId' = ANY($1)`, [[off.c, gone.c]])).rows[0].n, 'each once').toBe(2);
  });
  it('the accounts can not be read: no worry is taken from anybody. The worry can not go back: no deletion is planned', async () => {
    const db = await import('../../src/lib/server/db'), { p, a } = await holding(), n = 'f311_' + randomBytes(3).toString('hex');
    const spy = vi.spyOn(db.getPool('operational'), 'query').mockImplementation((() => Promise.reject(new Error('down'))) as never);
    try { await expect(w.sweepWorryLeavers()).rejects.toThrow('down'); } finally { spy.mockRestore(); }
    expect((await caseOf(a))[0].claimed_by).toBe(p.id);
    await owner.query(`CREATE FUNCTION clinical.${n}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'synthetic'; END $$; CREATE TRIGGER ${n} BEFORE UPDATE ON clinical.worries FOR EACH ROW EXECUTE FUNCTION clinical.${n}()`);
    try { await expect(rights.requestDeletion(p.id)).rejects.toThrow('synthetic'); } finally { await owner.query(`DROP TRIGGER ${n} ON clinical.worries; DROP FUNCTION clinical.${n}()`); }
    expect((await op.query('SELECT deletion_requested_at AS at FROM operational.accounts WHERE id = $1', [p.id])).rows[0].at).toBeNull();
  });

  it('goes to the professional on call: he claims it, learns who it is about, reads the words, and records what he decided', async () => {
    const p = await pro(), { a, m, c } = await raised();
    expect((await w.waitingWorries(p.id)).find((x) => x.id === c)).toEqual({ id: c, since: expect.any(Date), reports: 1 }); // no name before a claim
    expect(await w.claimWorry(c, p.id)).toBe('won');
    const got = await read(c, p);
    expect(got).toEqual({ ok: true, about: a.handle, reports: [{ at: expect.any(Date), from: 'brother', note: WORDS }] });
    expect(JSON.stringify(got)).not.toMatch(new RegExp(`${m.id}|${m.handle}`)); // not even he learns who sent it
    expect(await w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic: no action needed' })).toEqual({ ok: true });
    expect((await caseOf(a))[0]).toMatchObject({ closed_at: expect.any(Date) });
    expect(await waits(p, c)).toBe(false);
  });

  it('a note is optional; one too long is refused, never cut', async () => {
    const m = await man(), a = await man(), p = await pro();
    expect((await send(m, a, { note: '  ' })).ok).toBe(true);
    const c = (await caseOf(a))[0].id;
    await w.claimWorry(c, p.id);
    expect(await read(c, p)).toMatchObject({ ok: true, reports: [{ note: null }] });
    expect(await send(m, a, { note: 'x'.repeat(cfg.maxLetters + 1) })).toEqual({ ok: false, reason: 'too_long' });
    expect(await sentBy(m)).toBe(1);
  });

  it('no such man, a man who asked to be deleted, or himself: nothing is stored', async () => {
    const m = await man(), gone = await man();
    await rights.requestDeletion(gone.id);
    expect(await send(m, m)).toEqual({ ok: false, reason: 'yourself' });
    expect(await send(m, gone)).toEqual({ ok: false, reason: 'not_found' });
    expect(await send(m, { id: randomUUID(), handle: 'nobody_synthetic' })).toEqual({ ok: false, reason: 'not_found' });
    expect(await sentBy(m)).toBe(0);
  });

  it('the same send twice, even at once, is one; the day\'s limit holds when many are sent at once, and a repeat still says sent', async () => {
    const m = await man(), a = await man(), ref = randomUUID();
    const twice = await Promise.all([send(m, a, { clientRef: ref }), send(m, a, { clientRef: ref })]);
    expect(twice.map((r) => r.ok)).toEqual([true, true]);
    expect(await sentBy(m)).toBe(1);
    const many = await Promise.all(Array.from({ length: cfg.perDay + 3 }, (_, i) => send(m, a, { note: `synthetic ${i}` })));
    expect(many.filter((r) => r.ok)).toHaveLength(cfg.perDay - 1);
    expect(many.filter((r) => !r.ok)).toEqual(Array(4).fill({ ok: false, reason: 'limit' }));
    expect(await sentBy(m)).toBe(cfg.perDay);
    expect((await send(m, a, { clientRef: ref })).ok, 'a retry of one that was sent').toBe(true);
    expect((await send(await man(), a)).ok, 'the limit is his own').toBe(true);
    await cl.query(`UPDATE clinical.worry_reports SET at = at - interval '25 hours' WHERE raised_by = $1`, [m.id]);
    expect((await send(m, a, { note: 'the next day-synthetic' })).ok).toBe(true);
  });

  it('several men worried about one man are one case, even at the same moment; after it is closed a new worry opens a new one', async () => {
    const a = await man(), p = await pro(), men = await Promise.all([man(), man(), man()]);
    expect((await Promise.all(men.map((m) => send(m, a)))).every((r) => r.ok)).toBe(true);
    const cases = await caseOf(a);
    expect(cases).toHaveLength(1);
    expect((await w.waitingWorries(p.id)).find((x) => x.id === cases[0].id)?.reports).toBe(3);
    await w.claimWorry(cases[0].id, p.id); await read(cases[0].id, p);
    await w.closeWorry({ id: cases[0].id, expertId: p.id, reason: 'synthetic' });
    await send(men[0], a, { note: 'again-synthetic' });
    expect(await caseOf(a)).toHaveLength(2);
  });

  it('one professional wins a claim; the others are told so, and read nothing', async () => {
    const { c } = await raised(), ps = [await pro(), await pro(), await pro('backup')];
    const got = await Promise.all(ps.map((p) => w.claimWorry(c, p.id)));
    expect([...got].sort()).toEqual(['taken', 'taken', 'won']);
    const winner = ps[got.indexOf('won')], other = ps[got.indexOf('taken')];
    expect(await w.claimWorry(c, winner.id)).toBe('yours');
    expect(await read(c, other)).toEqual({ ok: false, reason: 'not_yours' });
    expect(await w.closeWorry({ id: c, expertId: other.id, reason: 'x' })).toEqual({ ok: false, reason: 'not_yours' });
    expect((await w.myClaimedWorries(winner.id)).map((x) => x.id)).toEqual([c]);
    expect(await w.myClaimedWorries(other.id)).toEqual([]);
  });

  it('off call, not verified, an ordinary man, or a professional it is about: sees nothing and claims nothing', async () => {
    const aboutPro = await pro(), { c } = await raised(aboutPro), off = await pro('off'), m = await man();
    const unverified = await pro();
    await op.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [unverified.id]);
    for (const x of [aboutPro, off, m, unverified]) {
      expect(await waits(x, c)).toBe(false);
      expect(await w.claimWorry(c, x.id)).toBe('gone');
    }
    const p = await pro();
    await w.claimWorry(c, p.id);
    await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = $1`, [p.id]);
    expect((await read(c, p)).ok, 'his shift ended: he can finish what he claimed').toBe(true);
    await op.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [p.id]);
    expect(await read(c, p)).toEqual({ ok: false, reason: 'not_yours' });
  });

  it('every opening needs a reason and is logged first; no words, names or accounts of either man reach the audit log', async () => {
    const p = await pro(), { a, m, c } = await raised();
    await w.claimWorry(c, p.id);
    expect(await read(c, p, '  ')).toEqual({ ok: false, reason: 'reason_required' });
    await read(c, p, 'synthetic why');
    await w.closeWorry({ id: c, expertId: p.id, reason: 'closing-synthetic' });
    const rows = (await au.query(`SELECT actor, event_type, meta FROM audit.log WHERE meta->>'worryId' = $1 ORDER BY id`, [c])).rows;
    expect(rows.map((r) => r.event_type)).toEqual(['worry.raised', 'worry.claimed', 'worry.decrypt', 'worry.closed']);
    expect(rows[2].meta).toEqual({ worryId: c, reason: 'synthetic why', role: 'expert' });
    const text = JSON.stringify(rows);
    expect(text).not.toMatch(/something-synthetic|closing-synthetic/);
    for (const x of [a.id, a.handle, m.handle]) expect(text).not.toContain(x);
    const raw = (await cl.query(`SELECT note_enc FROM clinical.worry_reports WHERE worry_id = $1`, [c])).rows[0].note_enc as Buffer;
    expect(raw.toString('latin1')).toMatch(/^MCS2/);
    expect(raw.toString('latin1')).not.toContain('synthetic');
  });

  it('the man it is about finds nothing of it: not in his download, his access log or his notifications', async () => {
    const p = await pro(), { a, m, c } = await raised();
    await w.claimWorry(c, p.id); await read(c, p); await w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic' });
    const file = await rights.exportData(a.id), text = JSON.stringify(file);
    for (const x of [c, m.id, m.handle, 'something-synthetic', 'worry.']) expect(text).not.toContain(x);
    expect(file.worriesYouSent).toEqual([]);
    expect(await access.accessLogFor(a.id)).toEqual([]);
    expect((await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [a.id])).rowCount).toBe(0);
    // the download does not claim to be everything: the same sentence for every man, so it says nothing about him
    expect(file.notListed).toBe((await rights.exportData(m.id)).notListed);
    expect(file.notListed).toMatch(/worried about you/);
  });

  it('the man who sent it has it in his own download', async () => {
    const { a, m } = await raised();
    expect((await rights.exportData(m.id)).worriesYouSent).toEqual([{ about: a.handle, at: expect.any(Date), note: WORDS }]);
  });

  it('a staff moderator learns only that one is open; anyone else, and a moderator about himself, learns nothing', async () => {
    const { a, c } = await raised(), p = await pro(), none = await man();
    const mod = { accountId: randomUUID(), role: 'moderator' };
    expect(await w.worryOpen(a.id, mod)).toBe(true);
    expect(await w.worryOpen(none.id, mod)).toBe(false);
    expect(await w.worryOpen(a.id, { accountId: a.id, role: 'moderator' })).toBe(null);
    for (const role of ['member', 'expert', 'admin']) expect(await w.worryOpen(a.id, { accountId: randomUUID(), role })).toBe(null);
    await w.claimWorry(c, p.id);
    expect(await w.worryOpen(a.id, mod)).toBe(true);
    await read(c, p); await w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic' });
    expect(await w.worryOpen(a.id, mod)).toBe(false);
  });

  it('words that arrive after he looked are never closed unread, whatever the timing', async () => {
    const p = await pro(), { a, c } = await raised(), m2 = await man();
    await w.claimWorry(c, p.id);
    expect(await w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic' })).toEqual({ ok: false, reason: 'unread' });
    expect(await w.closeWorry({ id: c, expertId: p.id, reason: ' ' })).toEqual({ ok: false, reason: 'reason_required' });
    await read(c, p);
    const [sent, closed] = await Promise.all([send(m2, a, { note: 'late-synthetic' }), w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic' })]);
    expect(sent.ok).toBe(true);
    const cases = await caseOf(a);
    // either it was closed first and the late words opened a new case, or they came first and it could not be closed
    expect(closed.ok ? cases.length === 2 && cases[1].closed_at === null : cases.length === 1 && cases[0].closed_at === null).toBe(true);
  });

  it('a claim that goes quiet runs out: others can take it, and he can no longer read it; he can also put it back himself', async () => {
    const p = await pro(), p2 = await pro(), { c } = await raised();
    await w.claimWorry(c, p.id);
    expect(await waits(p2, c)).toBe(false);
    await cl.query(`UPDATE clinical.worries SET claimed_until = now() - interval '1 second' WHERE id = $1`, [c]);
    expect(await read(c, p)).toEqual({ ok: false, reason: 'not_yours' });
    expect(await waits(p2, c)).toBe(true);
    expect(await w.claimWorry(c, p2.id)).toBe('won');
    expect(await w.closeWorry({ id: c, expertId: p2.id, reason: 'x' }), 'the reading before his claim was another man\'s').toEqual({ ok: false, reason: 'unread' });
    expect(await w.putBackWorry(c, p.id)).toBe(false);
    expect(await w.putBackWorry(c, p2.id)).toBe(true);
    expect(await waits(p, c)).toBe(true);
  });

  it('everyone on call is alerted to a new case, with no name or words; later worries alert only the one who holds it', async () => {
    const p = await pro(), p2 = await pro(), off = await pro('off'), backup = await pro('backup');
    const { a, c } = await raised();
    expect(told.map((t) => t.who).sort()).toEqual([p.id, p2.id].sort());
    expect(new Set(told.map((t) => t.line))).toEqual(new Set([cfg.alertText]));
    told.length = 0;
    await send(await man(), a);
    expect(told, 'a waiting case somebody was told of lately does not alert again').toEqual([]);
    await w.claimWorry(c, p2.id);
    await send(await man(), a);
    expect(told.map((t) => t.who)).toEqual([p2.id]);
    expect([off.id, backup.id].some((x) => told.some((t) => t.who === x))).toBe(false);
  });

  it('he is told the truth about who is on duty; an alert that fails never loses the worry', async () => {
    const m = await man(), a = await man();
    expect(await send(m, a)).toEqual({ ok: true, onDuty: false });
    const backup = await pro('backup');
    expect(await send(m, await man())).toEqual({ ok: true, onDuty: true });
    expect(told.map((t) => t.who)).toEqual([backup.id]);
    const c = await man();
    expect(await w.raiseWorry({ accountId: m.id, aboutHandle: c.handle, from: 'brother' }, async () => { throw new Error('synthetic'); })).toEqual({ ok: true, onDuty: true });
    expect(await caseOf(c)).toHaveLength(1);
  });

  // Review, 26 Dec: a worry must never wait with nobody told
  const toldOf = async (c: string) => (await cl.query(`SELECT told_at FROM clinical.worries WHERE id = $1`, [c])).rows[0].told_at as Date | null;
  const quiet = () => cl.query(`UPDATE clinical.worries SET told_at = now(), tried_at = now(), told_to = '{}' WHERE closed_at IS NULL`); // the ones other tests left are not due
  const onNow = (p: Who) => op.query(`UPDATE operational.on_call SET active = true WHERE account_id = $1`, [p.id]);
  const who = () => told.map((t) => t.who).sort();

  it('raised with nobody on call: the background check tells whoever is on call next, once', async () => {
    await quiet();
    const p = await pro('off'), { c } = await raised();
    await w.alertWaiting(tell);
    expect([told, await toldOf(c)]).toEqual([[], null]);
    await onNow(p);
    await w.alertWaiting(tell);
    expect(who()).toEqual([p.id]); expect(new Set(told.map((t) => t.line))).toEqual(new Set([cfg.alertText]));
    await w.alertWaiting(tell);
    expect(told).toHaveLength(1);
  });

  it('he goes on call while a worry waits: he is told at once, though the others were told before; never of one about himself', async () => {
    await quiet();
    const p = await pro(), late = await pro('off'); await raised(); told.length = 0;
    const { setOnCall } = await import('../../src/lib/server/bookings');
    expect((await setOnCall(late.id, true, tell)).ok).toBe(true);
    expect(who()).toEqual([late.id]);
    await cl.query(`UPDATE clinical.worries SET claimed_by = $1, claimed_at = now(), claimed_until = now() + interval '1 hour' WHERE closed_at IS NULL AND about_ref <> $1`, [p.id]);
    const him = await pro('off'); told.length = 0; await send(await man(), him); told.length = 0;
    // requests for help that other files left waiting are set aside: he is told of those too
    const left = (await cl.query(`WITH w AS (SELECT id, status FROM clinical.crisis_tickets WHERE status IN ('open', 'broadcast', 'fallback') FOR UPDATE)
      UPDATE clinical.crisis_tickets t SET status = 'closed' FROM w WHERE t.id = w.id RETURNING t.id, w.status AS was`)).rows;
    await setOnCall(him.id, true, tell);
    for (const t of left) await cl.query(`UPDATE clinical.crisis_tickets SET status = $2 WHERE id = $1`, [t.id, t.was]);
    expect(told, 'the only one waiting is about him').toEqual([]);
    await cl.query(`UPDATE clinical.worries SET claimed_by = NULL, claimed_at = NULL, claimed_until = NULL, read_at = NULL WHERE closed_at IS NULL AND claimed_by = $1`, [p.id]);
  });

  it('put back, or the claim ran out: the others are told', async () => {
    await quiet();
    const p = await pro(), p2 = await pro(), { c } = await raised();
    await w.claimWorry(c, p.id); told.length = 0;
    await w.putBackWorry(c, p.id, tell);
    expect(who(), 'not the one who has just put it back').toEqual([p2.id]);
    await w.claimWorry(c, p.id); told.length = 0;
    await w.alertWaiting(tell);
    expect(told, 'held: nobody is told').toEqual([]);
    await cl.query(`UPDATE clinical.worries SET told_at = now() - interval '2 minutes', claimed_until = now() - interval '1 minute' WHERE id = $1`, [c]);
    await w.alertWaiting(tell); await w.alertWaiting(tell);
    expect(who()).toEqual([p.id, p2.id].sort());
  });

  it('a second man\'s report alerts again when the last alert reached nobody, or was long ago', async () => {
    await quiet();
    const { a, c } = await raised(), p = await pro();
    await send(await man(), a);
    expect(who()).toEqual([p.id]);
    await cl.query(`UPDATE clinical.worries SET told_at = now() - make_interval(hours => $2) - interval '1 minute' WHERE id = $1`, [c, cfg.alertAgainHours]);
    await send(await man(), a);
    expect(who()).toEqual([p.id, p.id]);
  });

  it('an alert that failed counts as nobody told, and is tried again; several waiting are one alert each', async () => {
    await quiet();
    const p = await pro(), one = await raised(), two = await raised(); told.length = 0;
    await cl.query(`UPDATE clinical.worries SET told_at = NULL WHERE id = ANY($1::uuid[])`, [[one.c, two.c]]);
    await w.alertWaiting(async () => { throw new Error('synthetic'); });
    expect(await toldOf(one.c)).toBeNull();
    await w.alertWaiting(tell);
    expect(who()).toEqual([p.id]); expect(await toldOf(two.c)).not.toBeNull();
  });

  // the real alert, with a synthetic phone: ALERT_SENDER 'none' = no push service takes it, 'fake' = it does
  const phone = async (p: Who) => {
    const { createECDH } = await import('node:crypto'); const e = createECDH('prime256v1'); e.generateKeys();
    const { addDevice } = await import('../../src/lib/server/staff-push');
    expect(await addDevice(p.id, { subscription: { endpoint: `https://fcm.googleapis.com/send/${randomBytes(12).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } }, userAgent: 'synthetic' })).toBe('added');
  };
  const inApp = async (p: Who) => (await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [p.id])).rowCount;
  const phoned = async (p: Who) => (await op.query(`SELECT accepted_at FROM operational.staff_alert_devices WHERE account_id = $1`, [p.id])).rows[0].accepted_at as Date | null;
  const later = (c: string) => cl.query(`UPDATE clinical.worries SET tried_at = now() - make_interval(mins => $2) - interval '1 second' WHERE id = $1`, [c, cfg.alertRetryMinutes]);

  it('no phone took the alert: it is tried again, with one line in the app and not one each time, and the admins see it (the real alert)', async () => {
    const was = process.env.ALERT_SENDER;
    try {
      await quiet(); process.env.ALERT_SENDER = 'none';
      const before = await w.worriesUnheard();
      const p = await pro(); await phone(p);
      const m = await man(), a = await man();
      expect((await w.raiseWorry({ accountId: m.id, aboutHandle: a.handle, from: 'brother' })).ok).toBe(true);
      const c = (await caseOf(a))[0].id as string;
      expect([await inApp(p), await phoned(p)]).toEqual([1, null]);
      expect((await w.worriesUnheard()).count).toBe(before.count + 1);
      await w.alertWaiting(); await w.alertWaiting();
      expect(await inApp(p)).toBe(1);
      process.env.ALERT_SENDER = 'fake';
      await w.alertWaiting();
      expect(await phoned(p), 'not every 30 seconds').toBeNull();
      await later(c); await w.alertWaiting();
      expect(await phoned(p)).not.toBeNull();
      expect(await inApp(p), 'a new try of the same alert adds no line').toBe(1);
      expect((await w.worriesUnheard()).count).toBe(before.count);
      const at = +(await phoned(p))!;
      await later(c); await w.alertWaiting();
      expect(+(await phoned(p))!, 'a phone took it: no more until alertAgainHours').toBe(at);
    } finally { if (was === undefined) delete process.env.ALERT_SENDER; else process.env.ALERT_SENDER = was; }
  });

  it('everyone who was told goes off call: whoever is left is told at once, a backup too', async () => {
    await quiet();
    const { setOnCall } = await import('../../src/lib/server/bookings');
    const p = await pro(), p2 = await pro(), b = await pro('backup'); await raised();
    expect(who()).toEqual([p.id, p2.id].sort()); told.length = 0;
    await setOnCall(p.id, false, tell);
    expect(told, 'one who was told is still there').toEqual([]);
    await setOnCall(p2.id, false, tell);
    expect(who()).toEqual([b.id]);
    await w.alertWaiting(tell); expect(told).toHaveLength(1);
    // he came later and was told then; when he goes, too
    const late = await pro('off'); await setOnCall(late.id, true, tell); told.length = 0;
    await setOnCall(b.id, false, tell); expect(told).toEqual([]);
    await op.query(`UPDATE operational.on_call SET active = true WHERE account_id = $1`, [p.id]);
    await setOnCall(late.id, false, tell); expect(who()).toEqual([p.id]);
  });

  it('a professional the worry is about is never told, by any of these ways', async () => {
    await quiet();
    const p = await pro(); await send(await man(), p);
    await w.alertWaiting(tell);
    expect(told).toEqual([]);
    const p2 = await pro(); await w.alertWaiting(tell);
    expect(who()).toEqual([p2.id]);
  });

  // operator, 25 Dec: "a professional can re-read a worry he has already claimed during a lockdown, every read is logged, and unclaimed worries stay closed"
  const lockdown = () => owner.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', gen_random_uuid(), 'synthetic') RETURNING id`).then((r) => r.rows[0].id as string);
  const reads = async (c: string) => (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'worry.decrypt' AND meta->>'worryId' = $1 ORDER BY id`, [c])).rows.map((r) => r.meta);

  it('lockdown: he keeps reading a worry he claimed before it began, every read logged as made during it, with no words', async () => {
    const p = await pro(), { c } = await raised();
    await w.claimWorry(c, p.id); await read(c, p);
    const lock = await lockdown();
    try {
      for (let i = 0; i < 3; i++) expect(await read(c, p, `again ${i}`)).toMatchObject({ ok: true, reports: [{ note: WORDS }] });
      const during = (await reads(c)).slice(1);
      expect(during).toEqual([0, 1, 2].map((i) => ({ worryId: c, reason: `again ${i}`, role: 'expert', breakGlass: true, lockdownId: lock })));
      expect(await read(c, p, ' ')).toEqual({ ok: false, reason: 'reason_required' });
    } finally { await owner.query(END); }
  });

  it('lockdown: a worry nobody claimed stays closed to everyone; one whose claim began after it cannot be read', async () => {
    const p = await pro(), p2 = await pro(), one = await raised(), late = await raised(), old = await raised();
    await w.claimWorry(old.c, p.id);
    await lockdown();
    try {
      expect(await w.claimWorry(one.c, p.id)).toBe('lockdown');
      expect(await read(one.c, p)).toEqual({ ok: false, reason: 'not_yours' });
      expect(await w.claimWorry(old.c, p.id), 'the one he holds is still his').toBe('yours');
      expect(await read(old.c, p2), 'never another man\'s').toEqual({ ok: false, reason: 'not_yours' });
      // claimed in the same moment it began: the claim stands, the words wait
      await cl.query(`UPDATE clinical.worries SET claimed_by = $2, claimed_at = now(), claimed_until = now() + interval '1 hour' WHERE id = $1`, [late.c, p.id]);
      expect(await read(late.c, p)).toEqual({ ok: false, reason: 'lockdown' });
    } finally { await owner.query(END); }
    expect(await w.claimWorry(one.c, p.id)).toBe('won');
  });

  it('only the worry code asks whether a lockdown is on: claiming a help request never does (source check)', () => {
    const using = (fs.readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|js|svelte)$/.test(f) && fs.readFileSync(`src/${f}`, 'utf8').includes('worriesLocked')).sort();
    expect(using).toEqual(['lib/server/decrypt-guard.ts', 'lib/server/worried.ts']);
  });

  it('lockdown: the claim ends or is put back, and he loses the read at once; a held account reads nothing', async () => {
    const p = await pro(), one = await raised(), two = await raised(), three = await raised();
    for (const x of [one, two, three]) { await w.claimWorry(x.c, p.id); await read(x.c, p); }
    await lockdown();
    try {
      await cl.query(`UPDATE clinical.worries SET claimed_until = now() - interval '1 second' WHERE id = $1`, [one.c]);
      expect(await read(one.c, p)).toEqual({ ok: false, reason: 'not_yours' });
      await w.putBackWorry(two.c, p.id);
      expect(await read(two.c, p)).toEqual({ ok: false, reason: 'not_yours' });
      await owner.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 1)`, [p.id]);
      expect(await read(three.c, p)).toEqual({ ok: false, reason: 'held' });
    } finally {
      await owner.query(END);
      await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE released_at IS NULL AND account_id = $1`, [p.id]);
    }
  });

  it('lockdown: if the log cannot be written, the read is refused, and nothing is marked read', async () => {
    const p = await pro(), { c } = await raised();
    await w.claimWorry(c, p.id);
    await lockdown();
    const pool = (await import('../../src/lib/server/db')).getPool('audit'), real = pool.query;
    const spy = vi.spyOn(pool, 'query').mockImplementation(function (this: pg.Pool, ...a: unknown[]) {
      return String(a[0]).startsWith('INSERT') ? Promise.reject(new Error('synthetic: down')) : (real as (...x: unknown[]) => unknown).apply(pool, a);
    } as never);
    try {
      expect(await read(c, p)).toEqual({ ok: false, reason: 'try_later' });
      expect(spy.mock.calls.some((x) => String((x as unknown[])[0]).startsWith('INSERT'))).toBe(true);
      expect((await caseOf({ id: (await cl.query('SELECT about_ref FROM clinical.worries WHERE id = $1', [c])).rows[0].about_ref, handle: '' }))[0].read_at).toBeNull();
    } finally { spy.mockRestore(); await owner.query(END); }
  });

  it('held, he reads nothing; too many worries pauses worries only, never help requests', async () => {
    const p = await pro(), { c } = await raised(), rate = guard.decryptRate().perWindow;
    await w.claimWorry(c, p.id);
    for (let i = 0; i < rate; i++) await au.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'worry.decrypt', $2)`, [p.id, { worryId: randomUUID() }]);
    expect(await read(c, p)).toEqual({ ok: false, reason: 'paused' });
    const help = () => guard.beforeDecrypt({ accountId: p.id, role: 'expert' }, { ticketId: randomUUID(), reason: 'synthetic', claimed: true });
    for (let i = 0; i < rate; i++) expect(await help(), `help request ${i}`).toEqual({ ok: true });
    expect(await help()).toEqual({ ok: false, held: true });
    expect(await read(c, p)).toEqual({ ok: false, reason: 'held' });
    await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE released_at IS NULL AND account_id = $1`, [p.id]);
  });

  it('deletion: the sender\'s words go with him and the worry stays; the man it is about takes the whole case with him', async () => {
    const { a, m, c } = await raised();
    const purge = async (x: Who) => {
      await rights.requestDeletion(x.id);
      await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [x.id]);
      expect((await rights.purgeDueDeletions()).purged).toContain(x.id);
    };
    await purge(m);
    expect(await sentBy(m)).toBe(0);
    const p = await pro();
    await w.claimWorry(c, p.id);
    expect(await read(c, p)).toEqual({ ok: true, about: a.handle, reports: [] });
    await purge(a);
    expect(await caseOf(a)).toEqual([]);
  });

  it('a malformed id is an ordinary no, never an error', async () => {
    const p = await pro();
    expect(await w.claimWorry('x', p.id)).toBe('gone');
    expect(await read('x', p)).toEqual({ ok: false, reason: 'not_yours' });
    expect(await w.closeWorry({ id: 'x', expertId: p.id, reason: 'x' })).toEqual({ ok: false, reason: 'not_yours' });
    expect(await w.putBackWorry('x', p.id)).toBe(false);
  });
});
