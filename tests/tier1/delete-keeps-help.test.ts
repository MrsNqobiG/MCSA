import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * Deleting an account while a help request is open (operator, 29 Nov to 8 Dec and 26 Dec): the account goes on its day; his OWN help
 * request, and his yes to a check-in, stay with the team without his name. Everything else of his goes. Real database, synthetic words.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 delete-keeps-help SKIPPED: database not configured. Not closable on a skip.');
const DAY = 86_400_000;

describe.skipIf(!HAVE_DB)('deleting an account with a help request open', () => {
  let id: typeof import('../../src/lib/server/identity'), triage: typeof import('../../src/lib/server/triage'), care: typeof import('../../src/lib/server/care');
  let rights: typeof import('../../src/lib/server/rights'), guard: typeof import('../../src/lib/server/decrypt-guard'), desk: typeof import('../../src/lib/server/desk');
  let page: any;
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;
  const him = async () => {
    const r = await id.signUp({ handle: 'K_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r.accountId;
  };
  const purge = async (a: string) => {
    await rights.requestDeletion(a);
    return rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
  };
  const row = async (t: string) => (await cl.query(`SELECT * FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0];
  const notSafe = async (a: string) => (await triage.raiseTicket({ raisedBy: a, source: 'help', hint: 'not_safe' })).ticketId;
  /** his own request, held by a professional, with a line from each */
  const talking = async () => {
    const a = await him(), p = await him(), t = await notSafe(a);
    expect(await triage.claimTicket(t, p)).toBe(true);
    expect((await care.postCareMessage({ ticketId: t, senderId: a, text: 'synthetic: his line' })).ok).toBe(true);
    expect((await care.postCareMessage({ ticketId: t, senderId: p, text: 'synthetic: our line' })).ok).toBe(true);
    return { a, p, t };
  };
  /** every column of every clinical table, looked at for his id */
  const left = async (a: string) => {
    const tables = (await cl.query(`SELECT table_name AS t FROM information_schema.tables WHERE table_schema = 'clinical' AND table_type = 'BASE TABLE'`)).rows.map((r) => r.t as string);
    const found: string[] = [];
    for (const t of tables) if ((await cl.query(`SELECT 1 FROM clinical."${t}" x WHERE to_jsonb(x)::text LIKE '%' || $1 || '%' LIMIT 1`, [a])).rowCount) found.push(t);
    return found;
  };
  const act = async (name: string, p: string, t: string, form: Record<string, string> = {}) => {
    const body = new FormData();
    for (const [k, v] of Object.entries({ why: 'synthetic reason', text: 'synthetic', ref: randomUUID(), ...form })) body.set(k, v);
    const r = await page.actions[name]({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, params: { id: t }, request: new Request('http://x', { method: 'POST', body }) });
    return r.data ?? r;
  };

  beforeAll(async () => {
    [id, triage, care, rights, guard, desk, page] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/triage'), import('../../src/lib/server/care'), import('../../src/lib/server/rights'),
      import('../../src/lib/server/decrypt-guard'), import('../../src/lib/server/desk'), import('../../src/routes/expert/care/[id]/+page.server')]);
    [op, cl, au] = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
  });
  beforeEach(() => guard._resetForTests());
  afterAll(async () => { guard?._setOverallCeilingForTests(null); await Promise.all([op, cl, au].map((p) => p?.end())); });

  it('his account goes on its day, and his open request stays where it was in the queue, without his name', async () => {
    const a = await him(), t = await notSafe(a), was = await row(t);
    expect((await purge(a)).purged).toContain(a);
    expect((await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1`, [a])).rowCount).toBe(0);
    expect(await row(t)).toEqual({ ...was, raised_by: null });
    expect(await left(a)).toEqual([]);
  });

  it('a request without a severity that he raised himself stays too; a yes to a check-in stays', async () => {
    const a = await him(), t = (await triage.raiseTicket({ raisedBy: a, source: 'manual' })).ticketId;
    const yes = (await triage.raiseTicket({ raisedBy: a, source: 'manual', hint: 'check_in_yes' })).ticketId;
    await cl.query(`UPDATE clinical.crisis_tickets SET derived_from = $2 WHERE id = $1`, [yes, triage.CHECK_IN]);
    await purge(a);
    expect((await row(t)).raised_by).toBeNull();
    expect((await row(yes)).raised_by).toBeNull();
  });

  it('what he did not raise himself goes with him, and so does a request that was closed', async () => {
    const a = await him(), auto = [];
    for (const source of ['checkin', 'composer', 'dm'] as const) auto.push((await triage.raiseTicket({ raisedBy: a, source })).ticketId);
    const shut = await notSafe(a);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [shut]);
    await purge(a);
    for (const t of [...auto, shut]) expect(await row(t)).toBeUndefined();
    expect(await left(a)).toEqual([]);
  });

  it('the lines in a kept request stay, with a blank mark where his id was; ours keep the professional', async () => {
    const { a, p, t } = await talking();
    await purge(a);
    const m = (await cl.query(`SELECT sender_role, sender_ref FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [t])).rows;
    expect(m).toEqual([{ sender_role: 'member', sender_ref: rights.NIL_REF }, { sender_role: 'expert', sender_ref: p }]);
    expect(await left(a)).toEqual([]);
  });

  it('a request closed while the purge runs is judged as it is then: gone with him, never half kept', async () => {
    const { a, t } = await talking(), c = await cl.connect();
    await c.query('BEGIN');
    await c.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]);
    const run = purge(a);
    await new Promise((r) => setTimeout(r, 400));
    await c.query('COMMIT'); c.release();
    expect((await run).purged).toContain(a);
    expect(await row(t)).toBeUndefined();
    expect(await left(a)).toEqual([]);
  });

  it('the professional who holds it can read it with a reason, logged as today, and nobody can write in it', async () => {
    const { a, p, t } = await talking();
    await purge(a);
    const d = await page.load({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, params: { id: t } });
    expect(d).toMatchObject({ deleted: true, quiet: null, suggest: null });
    expect((await act('read', p, t, { why: '' })).messages).toBeUndefined();
    const seen = await act('read', p, t);
    expect(seen.messages.map((m: { role: string; text: string }) => [m.role, m.text])).toEqual([['member', 'synthetic: his line'], ['expert', 'synthetic: our line']]);
    expect(seen.handle).toBeUndefined();
    const logged = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type IN ('clinical.decrypt', 'clinical.care_read') AND meta->>'ticketId' = $2`, [p, t])).rows;
    expect(logged.map((r) => r.event_type).sort()).toEqual(['clinical.care_read', 'clinical.decrypt']);
    expect(logged.every((r) => r.meta.reason === 'synthetic reason')).toBe(true);

    expect((await act('reply', p, t)).message).toContain('He deleted his account');
    expect((await act('gentle', p, t)).message).toContain('He deleted his account');
    for (const senderId of [p, a, rights.NIL_REF]) expect((await care.postCareMessage({ ticketId: t, senderId, text: 'synthetic' })).ok).toBe(false);
    expect((await cl.query(`SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1`, [t])).rows[0].n).toBe(2);
    expect((await desk.deskTicket(t, p))?.route).toBe('deleted');
  });

  it('nobody else can read it: not another professional, not one whose claim ran out, not the blank mark', async () => {
    const { a, p, t } = await talking(), other = await him();
    await purge(a);
    const read = (readerId: string) => care.readCareThread({ ticketId: t, readerId, reason: 'synthetic' });
    for (const who of [other, a, rights.NIL_REF]) expect((await read(who)).ok).toBe(false);
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
    expect((await read(p)).ok).toBe(false);
  });

  it('a request that never had a name has no messages page', async () => {
    const p = await him(), t = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    expect(await triage.claimTicket(t, p)).toBe(true);
    expect(await care.careHeldBy(t, p)).toBeNull();
    expect((await desk.deskTicket(t, p))?.route).toBe('no_name');
  });
});
