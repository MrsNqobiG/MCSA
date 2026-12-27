import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F301: the list on the crisis desk: requests somebody holds, whose man still waits for an answer (operator, 27 Dec: "Yes, build it"). Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 held-waiting SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('held, and no answer yet', () => {
  let owner: pg.Client, triage: typeof import('../../src/lib/server/triage'), care: typeof import('../../src/lib/server/care'), db: typeof import('../../src/lib/server/db');
  const WORDS = 'synthetic words that must not travel';
  const account = async (role = 'member', status = 'none') => { const handle = 'hw_' + randomBytes(5).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string }; };
  type Who = { id: string; handle: string };
  /** taken `hours` ago; not_safe has messages, talk has none */
  async function held(hours: number, hint: 'not_safe' | 'talk' = 'not_safe', tier: number | null = 1) {
    const [pro, he] = [await account('expert', 'verified'), await account()], { ticketId } = await triage.raiseTicket({ raisedBy: he.id, source: 'help', hint });
    expect(await triage.claimTicket(ticketId, pro.id)).toBe(true);
    await owner.query(`UPDATE clinical.crisis_tickets SET severity_tier = $2, created_at = now() - interval '30 days', claimed_at = now() - make_interval(hours => $3), lease_until = now() + interval '1 hour' WHERE id = $1`, [ticketId, tier, hours]);
    return { t: ticketId, pro, he };
  }
  const says = async (t: string, who: Who, hoursAgo: number) => { const r = await care.postCareMessage({ ticketId: t, senderId: who.id, text: WORDS }, async () => {}); expect(r).toMatchObject({ ok: true }); await owner.query(`UPDATE clinical.care_messages SET created_at = now() - make_interval(hours => $2) WHERE ticket_id = $1 AND created_at > now() - interval '1 minute'`, [t, hoursAgo]); };
  const load = async (who: Who, role = 'expert', expertStatus = 'verified') => {
    const { load: run } = await import('../../src/routes/expert/+page.server');
    try { return await run({ locals: { session: { id: 's', accountId: who.id, handle: who.handle, role, expertStatus, mfaEnrolled: true } }, url: new URL('http://x/expert'), setHeaders: () => {} } as never) as unknown as { heldWaiting: { tier: number | null; since: string; written: boolean; stillAt: string | null }[] | null }; }
    catch (e) { return { status: (e as { status?: number }).status } as never; }
  };
  const hours = (l: { since: string }[]) => l.map((r) => Math.round((Date.now() - Date.parse(r.since)) / 3_600_000));

  beforeAll(async () => {
    [triage, care, db] = [await import('../../src/lib/server/triage'), await import('../../src/lib/server/care'), await import('../../src/lib/server/db')];
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); };
  });
  beforeEach(async () => { await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE status = 'claimed'`); });

  it('longest wait first, whatever the tier: from the taking when he wrote nothing, else from his unanswered message', async () => {
    const a = await held(5, 'talk', 2), b = await held(9, 'talk', null), c = await held(40), d = await held(2);
    await says(c.t, c.pro, 39); await says(c.t, c.he, 7); await says(c.t, c.he, 1); // his second message does not make his wait look shorter
    const l = (await load(await account('expert', 'verified'))).heldWaiting!;
    expect(hours(l)).toEqual([9, 7, 5, 2]); expect(l.map((r) => r.tier)).toEqual([null, 1, 2, 1]); expect(l.map((r) => r.written)).toEqual([false, true, false, false]);
    expect([a, b, d].length).toBe(3);
  });

  it('an answer takes it off, and a new message from him puts it back', async () => {
    const r = await held(6), me = await account('expert', 'verified'), n = async () => (await load(me)).heldWaiting!.length;
    expect(await n()).toBe(1); await says(r.t, r.pro, 4); expect(await n()).toBe(0); await says(r.t, r.he, 3); expect(hours((await load(me)).heldWaiting!)).toEqual([3]); await says(r.t, r.pro, 0); expect(await n()).toBe(0);
  });

  it('"still with him" does not take it off and shows as a time; first contact does, where he could not write', async () => {
    const r = await held(6, 'talk', 2), me = await account('expert', 'verified');
    expect(await triage.recordProgress(r.t, r.pro.id, 'still_with_him')).toEqual({ ok: true });
    const [x] = (await load(me)).heldWaiting!; expect(hours([x])).toEqual([6]); expect(Date.now() - Date.parse(x.stillAt!)).toBeLessThan(60_000);
    expect(await triage.recordProgress(r.t, r.pro.id, 'contact')).toEqual({ ok: true }); expect((await load(me)).heldWaiting).toEqual([]);
  });

  it('first contact answers only what came before it: he writes after that, and the request is back, counted from that message', async () => {
    const r = await held(9), me = await account('expert', 'verified'); await says(r.t, r.he, 8);
    expect(await triage.recordProgress(r.t, r.pro.id, 'contact')).toEqual({ ok: true }); await owner.query(`UPDATE clinical.ticket_events SET at = now() - interval '5 hours' WHERE ticket_id = $1 AND kind = 'progress'`, [r.t]);
    expect((await load(me)).heldWaiting).toEqual([]); await says(r.t, r.he, 3); await says(r.t, r.he, 1);
    const l = (await load(me)).heldWaiting!; expect(hours(l)).toEqual([3]); expect(l[0].written).toBe(true);
  });

  it('taken over by another: it counts from then, unless he was already waiting for an answer', async () => {
    const r = await held(20), q = await held(20), next = await account('expert', 'verified'); await says(r.t, r.pro, 15); await says(q.t, q.pro, 15); await says(q.t, q.he, 10);
    await owner.query(`UPDATE clinical.crisis_tickets SET claimed_by = $2, claimed_at = now() - interval '4 hours' WHERE id = ANY($1)`, [[r.t, q.t], next.id]);
    expect(hours((await load(next)).heldWaiting!)).toEqual([10, 4]);
  });

  it('only what somebody holds: not one that waits in the queue, and not a closed one', async () => {
    const r = await held(6), c = await held(6), me = await account('expert', 'verified');
    await owner.query(`UPDATE clinical.crisis_tickets SET status = 'fallback', claimed_by = NULL, claimed_at = NULL WHERE id = $1`, [r.t]); await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [c.t]);
    expect((await load(me)).heldWaiting).toEqual([]);
  });

  it('the server sends the urgency and times and nothing else: no name, no words, no professional, no id', async () => {
    const r = await held(6); await says(r.t, r.he, 5); const d = await load(await account('expert', 'verified'));
    expect(Object.keys(d.heldWaiting![0]).sort()).toEqual(['since', 'stillAt', 'tier', 'written']);
    for (const no of [WORDS, r.t, r.he.id, r.he.handle, r.pro.id, r.pro.handle]) expect(JSON.stringify(d.heldWaiting)).not.toContain(no);
  });

  it('nobody else gets it from the server', async () => {
    await held(6);
    for (const [role, st, status] of [['member', 'none', 403], ['moderator', 'none', 403], ['admin', 'none', 403], ['expert', 'pending', 303], ['expert', 'declined', 303]] as const) {
      const d = await load(await account(role, st), role, st) as unknown as { status?: number; heldWaiting?: unknown }; expect(d.status, `${role} ${st}`).toBe(status); expect(d.heldWaiting).toBeUndefined();
    }
  });

  it('it can not be read: null, never an empty list, and the queue still opens', async () => {
    const { heldWaiting } = await import('../../src/lib/server/held-waiting'), me = await account('expert', 'verified'), pool = db.getPool('clinical'), real = pool.query.bind(pool);
    const spy = vi.spyOn(pool, 'query').mockImplementation(((sql: string, args: unknown[]) => String(sql).includes('held-waiting') ? Promise.reject(new Error('down')) : real(sql, args)) as never);
    try { await expect(heldWaiting()).rejects.toThrow('down'); expect((await load(me)).heldWaiting).toBeNull(); } finally { spy.mockRestore(); }
  });
});
