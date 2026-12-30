import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
const SHAPE = ['0' + '1'.repeat(2), '1'.repeat(3), '1'.repeat(4)].join(' '); // the shape of a phone number, never a real one

/**
 * F267 (N48; the operator, 26 Dec: "The clinical lead" supervises the professionals). Written first. Real databases.
 * The rule: one person, given the job by two admins, may open ONE conversation at a time that its professional flagged himself,
 * says why each time, never sees whose it is, and can't open it a second after the flag is gone.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 supervision SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('supervision of the professionals', () => {
  let sv: typeof import('../../src/lib/server/supervision'), care: typeof import('../../src/lib/server/care'), ap: typeof import('../../src/lib/server/approvals'), auth: typeof import('../../src/lib/server/auth'), acc: typeof import('../../src/lib/server/access-log'), rr: typeof import('../../src/lib/server/role-removal'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client, cl: pg.Pool;
  const END = `INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`;
  type Who = { accountId: string; id: string; handle: string; role: string };
  const one = async (role: string, status = role === 'expert' ? 'verified' : 'none'): Promise<Who> => { const handle = 'sv_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id; return { accountId: id, id, handle, role }; };
  const talk = async (him: string, pro: string, tier = 1) => {
    const t = randomUUID();
    await cl.query(`INSERT INTO clinical.crisis_tickets (id, raised_by, source, severity_tier, status, claimed_by, claimed_at, lease_until) VALUES ($1, $2, 'help', $3, 'claimed', $4, now(), now() + interval '1 hour')`, [t, him, tier, pro]);
    await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', $2)`, [t, JSON.stringify({ source: 'help', tier, hint: 'not_safe' })]);
    await care.postCareMessage({ ticketId: t, senderId: him, text: 'My words, sealed.' }); return t;
  };
  const events = async (actor: string, type: string) => (await owner.query('SELECT meta FROM audit.log WHERE actor = $1 AND event_type = $2 ORDER BY id', [actor, type])).rows.map((r) => r.meta);
  let a: Who, b: Who;
  /** the job is given the only way there is: one admin asks, a different one says yes */
  const lead = async () => { await owner.query('DELETE FROM operational.supervisors'); const l = await one('expert'); expect(await ap.askSupervision(a, l.handle, 'she leads the clinical work')).toEqual({ ok: true }); const id = (await owner.query('SELECT id FROM operational.approvals WHERE subject_id = $1', [l.id])).rows[0].id; expect(await ap.approve(b, id)).toEqual({ ok: true }); return l; };
  const read = (who: Who, ticketId: string, reason = 'he asked what to say next') => sv.readFlagged(who, ticketId, reason);

  beforeAll(async () => {
    [sv, care, ap, auth, acc, rr, rights] = await Promise.all([import('../../src/lib/server/supervision'), import('../../src/lib/server/care'), import('../../src/lib/server/approvals'), import('../../src/lib/server/auth'), import('../../src/lib/server/access-log'), import('../../src/lib/server/role-removal'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL }); [a, b] = [await one('admin'), await one('admin')];
    await owner.query(END); // another file may have left a lockdown running, and in one nothing opens
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'sv\\_%'`); await owner.end(); await cl.end(); };
  });

  it('two admins and a reason give the job; nobody else can, and only a checked professional can hold it, one at a time', async () => {
    await owner.query('DELETE FROM operational.supervisors'); const [pro, next, waits, mod] = [await one('expert'), await one('expert'), await one('expert', 'pending'), await one('moderator')], sid = await auth.createSession(pro.id);
    expect(await sv.supervises(pro.id)).toBe(false); expect(await sv.whoSupervises()).toBeNull();
    for (const x of [pro, mod]) expect(await ap.askSupervision(x, pro.handle, 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await ap.askSupervision(a, pro.handle, ' ')).toEqual({ ok: false, reason: 'bad_reason' }); for (const x of [waits, mod, a]) expect(await ap.askSupervision(a, x.handle, 'x')).toEqual({ ok: false, reason: 'no_such' });
    expect(await ap.askSupervision(a, pro.handle, 'leads the clinical work')).toEqual({ ok: true }); expect(await ap.askSupervision(b, pro.handle, 'again')).toEqual({ ok: false, reason: 'already' });
    const id = (await owner.query('SELECT id FROM operational.approvals WHERE subject_id = $1', [pro.id])).rows[0].id;
    expect(await ap.approve(a, id)).toEqual({ ok: false, reason: 'own_request' }); expect(await sv.supervises(pro.id)).toBe(false);
    expect((await Promise.all([ap.approve(b, id), ap.approve(b, id)])).filter((r) => r.ok)).toHaveLength(1);
    expect(await sv.supervises(pro.id)).toBe(true); expect((await sv.whoSupervises())?.handle).toBe(pro.handle); expect(await auth.getSession(sid)).toBeNull();
    expect(await ap.askSupervision(a, next.handle, 'x')).toEqual({ ok: false, reason: 'taken' });
    await expect(owner.query('INSERT INTO operational.supervisors (account_id) VALUES ($1)', [next.id])).rejects.toThrow(/unique|duplicate/);
  });

  it('one admin takes the job away, with a reason; losing his check or his account ends it too, and coming back does not bring it back', async () => {
    const l = await lead(); expect(await sv.takeSupervision(l, 'x')).toBe('forbidden'); expect(await sv.takeSupervision(a, ' ')).toBe('bad_reason'); expect(await sv.supervises(l.id)).toBe(true);
    expect(await sv.takeSupervision(a, 'he asked to stop')).toBe('ok'); expect(await sv.supervises(l.id)).toBe(false); expect(await sv.takeSupervision(a, 'x')).toBe('gone');
    for (const change of [`expert_status = 'pending'`, `role = 'member', expert_status = 'none'`, 'deletion_requested_at = now()']) {
      const x = await lead(); await owner.query(`UPDATE operational.accounts SET ${change} WHERE id = $1`, [x.id]); expect(await sv.supervises(x.id), change).toBe(false);
      await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified', deletion_requested_at = NULL WHERE id = $1`, [x.id]); expect(await sv.supervises(x.id), change).toBe(false);
    }
  });

  it('only the professional who holds the conversation flags it; nothing else is ever on the list', async () => {
    const l = await lead(), him = await one('member'), pro = await one('expert'), other = await one('expert'), t = await talk(him.id, pro.id), quiet = await talk(him.id, pro.id);
    for (const x of [other, l, him, a]) expect(await sv.flag(x, t, 'words')).toBe('not_yours'); expect(await sv.flag(pro, randomUUID(), 'words')).toBe('not_yours'); expect(await sv.flag(pro, 'nonsense', 'words')).toBe('not_yours');
    expect(await sv.flag(pro, t, 'his name is …')).toBe('bad_topic'); expect(await sv.flag(pro, t, 'words')).toBe('ok'); expect(await sv.flag(pro, t, 'worry')).toBe('ok');
    const mine = await sv.myFlags(pro); expect(mine).toHaveLength(1); expect(mine[0]).toMatchObject({ ticketId: t, topic: 'worry', openedAt: null });
    const list = await sv.flagged(l); expect(list.filter((f) => f.pro === pro.handle).map((f) => f.ticketId)).toEqual([t]); expect(JSON.stringify(list)).not.toContain(him.id); expect(JSON.stringify(list)).not.toContain(him.handle); expect(JSON.stringify(list)).not.toContain(quiet);
    for (const x of [pro, other, a, b]) await expect(sv.flagged(x)).rejects.toThrow('forbidden');
  });

  it('he opens a flagged one after writing why: words without a name, one line in the log without the words, and the man can see it happened', async () => {
    const l = await lead(), him = await one('member'), pro = await one('expert'), t = await talk(him.id, pro.id), quiet = await talk(him.id, pro.id); await sv.flag(pro, t, 'words');
    for (const why of ['', '   ']) expect(await read(l, t, why)).toEqual({ ok: false, reason: 'reason_required' });
    for (const x of [pro, a, him, await one('expert')]) expect(await read(x, t)).toEqual({ ok: false, reason: 'not_open' }); expect(await read(l, quiet)).toEqual({ ok: false, reason: 'not_open' }); expect(await events(l.id, 'supervision.decrypt')).toEqual([]);
    const r = await read(l, t); expect(r).toMatchObject({ ok: true, messages: [{ role: 'member', text: 'My words, sealed.' }] }); expect(JSON.stringify(r)).not.toContain(him.id); expect(JSON.stringify(r)).not.toContain(him.handle);
    const seen = await events(l.id, 'supervision.decrypt'); expect(seen).toHaveLength(1); expect(seen[0]).toMatchObject({ ticketId: t, reason: 'he asked what to say next', role: 'expert' }); expect(JSON.stringify(seen)).not.toContain('sealed');
    expect((await sv.myFlags(pro))[0].openedAt).not.toBeNull(); expect((await acc.accessLogFor(him.id)).map((x) => x.what)).toContain('supervision');
  });

  it('it closes the moment the flag goes, the professional loses the conversation, the man stops the messages, or the job is taken away', async () => {
    const l = await lead(), him = await one('member'), pro = await one('expert'), ends: [string, (t: string) => Promise<unknown>][] = [
      ['the flag is taken off', (t) => sv.unflag(pro, t)], ['his claim ran out', (t) => cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 minute' WHERE id = $1`, [t])],
      ['it was closed', (t) => cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t])], ['the man stopped it', (t) => care.closeThread(t, him.id)]];
    for (const [what, end] of ends) { const t = await talk(him.id, pro.id); await sv.flag(pro, t, 'words'); expect((await read(l, t)).ok, what).toBe(true); await end(t); expect(await read(l, t), what).toEqual({ ok: false, reason: 'not_open' }); expect((await sv.flagged(l)).map((f) => f.ticketId), what).not.toContain(t); }
    const t = await talk(him.id, pro.id); await sv.flag(pro, t, 'words'); expect(await sv.unflag(l, t)).toBe(false); await sv.takeSupervision(a, 'x'); expect(await read(l, t)).toEqual({ ok: false, reason: 'not_open' }); await expect(sv.flagged(l)).rejects.toThrow('forbidden');
  });

  it('his own conversation is never his to supervise, nor one he had himself as a man', async () => {
    const l = await lead(), him = await one('member'), t = await talk(him.id, l.id); expect(await sv.flag(l, t, 'words')).toBe('ok'); expect(await read(l, t)).toEqual({ ok: false, reason: 'not_open' }); expect((await sv.flagged(l)).map((f) => f.ticketId)).not.toContain(t);
    const pro = await one('expert'), own = await talk(l.id, pro.id); await sv.flag(pro, own, 'words'); expect(await read(l, own)).toEqual({ ok: false, reason: 'not_open' }); expect((await sv.flagged(l)).map((f) => f.ticketId)).not.toContain(own);
  });

  it('a lockdown or a hold on his account shuts it like every other read', async () => {
    const l = await lead(), him = await one('member'), pro = await one('expert'), t = await talk(him.id, pro.id); await sv.flag(pro, t, 'words');
    await owner.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 1)`, [l.id]); expect(await read(l, t)).toEqual({ ok: false, reason: 'held' }); expect(await events(l.id, 'supervision.decrypt')).toEqual([]);
  });

  it('time: he offers it, one professional takes it, either lets it go; the support offer is a press and a press back', async () => {
    const l = await lead(), [p, q] = [await one('expert'), await one('expert')], at = new Date(Date.now() + 3 * 86_400_000);
    for (const x of [p, a]) expect(await sv.offerTime(x, at, 45, 'Video')).toBe('forbidden'); expect(await sv.offerTime(l, new Date(Date.now() - 1000), 45, 'Video')).toBe('past'); expect(await sv.offerTime(l, at, 45, `Call me on ${SHAPE}`)).toBe('number'); expect(await sv.offerTime(l, at, 45, 'Video')).toBe('ok'); expect(await sv.offerTime(l, at, 45, 'Video')).toBe('twice');
    const free = (await sv.times(p)).find((x) => x.free)!; expect((await Promise.all([sv.book(p, free.id), sv.book(q, free.id)])).filter(Boolean)).toHaveLength(1); const [won, lost] = (await sv.times(p)).some((x) => x.mine) ? [p, q] : [q, p];
    expect(await sv.times(lost)).toEqual([]); expect((await sv.times(l))[0].by).toBe(won.handle); expect(await sv.letGo(lost, free.id)).toBe(false); expect(await sv.letGo(won, free.id)).toBe(true); expect((await sv.times(lost))[0].free).toBe(true);
    await sv.askSupport(p, true); expect(await sv.supportAsked(p.id)).toBe(true); expect((await sv.supportList(l)).map((x) => x.handle)).toContain(p.handle); await expect(sv.supportList(q)).rejects.toThrow('forbidden');
    const copy = JSON.stringify(await rights.exportData(p.id)); expect(copy).toContain('supervision'); await sv.askSupport(p, false); expect((await sv.supportList(l)).map((x) => x.handle)).not.toContain(p.handle);
  });

  it('a professional who deletes his account takes his flags with him', async () => {
    const l = await lead(), him = await one('member'), pro = await one('expert'), t = await talk(him.id, pro.id); await sv.flag(pro, t, 'words'); expect((await cl.query('SELECT 1 FROM clinical.supervision_flags WHERE ticket_id = $1', [t])).rowCount).toBe(1);
    await sv.forgetFlags(pro.id); expect((await cl.query('SELECT 1 FROM clinical.supervision_flags WHERE ticket_id = $1', [t])).rowCount).toBe(0); expect(await read(l, t)).toEqual({ ok: false, reason: 'not_open' });
  });

  it('a request that stays after its man deleted his account is not opened, whoever marks it, and his going takes the flag with it', async () => {
    const l = await lead(), him = await one('member'), pro = await one('expert'), t = await talk(him.id, pro.id); await sv.flag(pro, t, 'words'); await sv.forgetFlags(him.id); expect((await cl.query('SELECT 1 FROM clinical.supervision_flags WHERE ticket_id = $1', [t])).rowCount, 'his request is still there, the flag is not').toBe(0);
    const u = await talk(him.id, pro.id); await sv.flag(pro, u, 'words'); await cl.query('UPDATE clinical.crisis_tickets SET raised_by = $2 WHERE id = $1', [u, '00000000-0000-0000-0000-000000000000']); // the Crisis builder's blank mark (F269)
    expect(await read(l, u)).toEqual({ ok: false, reason: 'not_open' }); expect((await sv.flagged(l)).map((f) => f.ticketId)).not.toContain(u);
  });
});
