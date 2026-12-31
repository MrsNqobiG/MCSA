import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import pg from 'pg';
import { randomUUID as id } from 'node:crypto';
import monitorCfg from '../../config/monitor.v0.json';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * M21 review (23 Dec): the professional's messages page, through its own form actions on the real database. A normal
 * conversation must not hold his account; reading many different requests still must; and whatever is refused, the page
 * says only what is true at that moment and keeps the write box while the request is his. Synthetic words only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
onlyOnTestDb(HAVE_DB, 'care-conversation'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 care-conversation SKIPPED: database not configured. Not closable on a skip.');
const LIMIT = (monitorCfg as any).detectors.decrypt_volume.hardCeilingPerActor as number;

describe.skipIf(!HAVE_DB)('the professional\'s messages page (Tier 1)', () => {
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let care: typeof import('../../src/lib/server/care');
  let actions: any;
  let cl: pg.Pool, au: pg.Pool, op: pg.Pool, owner: pg.Pool;
  const experts: string[] = [], tickets: string[] = [];
  const END = `INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`;

  beforeAll(async () => {
    guard = await import('../../src/lib/server/decrypt-guard');
    care = await import('../../src/lib/server/care');
    actions = (await import('../../src/routes/expert/care/[id]/+page.server')).actions;
    [cl, au, op, owner] = ['CLINICAL', 'AUDIT', 'OPERATIONAL', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    await owner.query(END);
  });
  afterAll(async () => {
    await owner.query(END);
    await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE released_at IS NULL AND account_id = ANY($1::uuid[])`, [experts]);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [tickets]);
    guard._setOverallCeilingForTests(null);
    await Promise.all([cl.end(), au.end(), op.end(), owner.end()]);
  });
  beforeEach(() => guard._resetForTests());

  const expert = () => { const e = id(); experts.push(e); return e; };
  async function ticket(ex: string) {
    const t = id(); tickets.push(t);
    await cl.query(`INSERT INTO clinical.crisis_tickets (id, raised_by, source, severity_tier, status, claimed_by, claimed_at, lease_until) VALUES ($1, $2, 'help', 1, 'claimed', $3, now(), now() + interval '10 minutes')`, [t, id(), ex]);
    await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', '{"source":"help","tier":1,"hint":"not_safe"}')`, [t]);
    return t;
  }
  async function act(name: 'read' | 'reply', ex: string, t: string, text = '') {
    const form = new FormData();
    form.set('why', 'talking with him (synthetic)'); form.set('text', text); form.set('ref', id());
    const r = await actions[name]({ locals: { session: { accountId: ex, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, params: { id: t }, request: new Request('http://x', { method: 'POST', body: form }) });
    return (r.data ?? r) as { message?: string; done?: string; messages?: unknown[]; mine?: boolean };
  }
  const logged = async (ex: string) => (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'clinical.decrypt' ORDER BY chain_seq`, [ex])).rows.map((r) => r.meta);
  const others = async (ex: string, n: number) => { for (let i = 0; i < n; i++) await owner.query(`INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, 'clinical.decrypt', $2)`, [ex, JSON.stringify({ ticketId: id(), reason: 'synthetic' })]); };

  it('25 replies and 25 checks in one conversation never hold him, and every read is logged with its reason', async () => {
    const ex = expert(), t = await ticket(ex);
    for (let i = 0; i < 25; i++) {
      expect((await act('reply', ex, t, `synthetic ${i}`)).messages, `reply ${i}`).toHaveLength(i + 1);
      expect((await act('read', ex, t)).messages, `check ${i}`).toHaveLength(i + 1);
    }
    expect(await guard.isHeld(ex)).toBe(false);
    const all = await logged(ex);
    expect(all).toHaveLength(50);
    expect(all.every((m) => m.reason === 'talking with him (synthetic)' && m.ticketId === t)).toBe(true);
    expect(all.filter((m) => !m.again), 'the first read still counts').toHaveLength(1);
  });

  it('the same holds after a restart, and while the audit store cannot be read', async () => {
    const ex = expert(), t = await ticket(ex);
    for (let i = 0; i < LIMIT + 5; i++) { guard._resetForTests(); expect((await act('read', ex, t)).messages, `check ${i}`).toBeDefined(); }
    guard._blindAuditForTests(true);
    try { for (let i = 0; i < LIMIT + 5; i++) expect((await act('read', ex, t)).messages, `blind check ${i}`).toBeDefined(); } finally { guard._blindAuditForTests(false); }
    expect(await guard.isHeld(ex)).toBe(false);
  });

  it('reading more than the limit of DIFFERENT requests still holds him, and a hold stops re-reads too', async () => {
    const ex = expert(), mine: string[] = [];
    for (let i = 0; i < LIMIT; i++) { const t = await ticket(ex); mine.push(t); expect((await act('read', ex, t)).messages).toBeDefined(); await act('read', ex, t); }
    expect((await act('read', ex, await ticket(ex))).messages).toBeUndefined();
    expect(await guard.isHeld(ex)).toBe(true);
    expect((await act('read', ex, mine[0])).messages, 'a held account reads nothing more').toBeUndefined();
  });

  it('only this page gets that: re-reading a request anywhere else still counts, and so does one he does not hold', async () => {
    const ex = expert(), t = id(), me = { accountId: ex, role: 'expert' };
    for (let i = 0; i < LIMIT; i++) expect((await guard.beforeDecrypt(me, i % 2 ? { ticketId: t, reason: 'x', claimed: true } : { ticketId: t, reason: 'x', thread: true })).ok).toBe(true);
    expect(await guard.beforeDecrypt(me, { ticketId: t, reason: 'x', claimed: true })).toMatchObject({ ok: false, held: true });
  });

  it('held in the middle of a conversation: told the truth, the request stays his, and he can still write', async () => {
    const ex = expert(), t = await ticket(ex);
    await act('read', ex, t);
    await others(ex, LIMIT);
    expect(await guard.beforeDecrypt({ accountId: ex, role: 'expert' }, { ticketId: id(), reason: 'x', claimed: true })).toMatchObject({ held: true });
    const r = await act('read', ex, t);
    expect(r.messages).toBeUndefined();
    expect(r.message).toMatch(/still yours/);
    expect(r.message).not.toMatch(/gone back|went back/);
    expect(r.mine, 'the write box stays').toBe(true);
    const s = await act('reply', ex, t, 'synthetic: I am still here');
    expect(s.done).toMatch(/^Sent\./);
    expect(`${s.done} ${s.message}`).not.toMatch(/gone back|went back|not sent/i);
    expect(s.mine).toBe(true);
    expect((await cl.query(`SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1`, [t])).rows[0].n).toBe(1);
  });

  it('held before he ever read it: it has gone back, the page says so, and there is no write box', async () => {
    const ex = expert(), t = await ticket(ex);
    await others(ex, LIMIT);
    const r = await act('read', ex, t);
    expect(r.message).toMatch(/gone back to the queue/);
    expect(r.mine).toBe(false);
    expect((await cl.query(`SELECT claimed_by FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].claimed_by).toBeNull();
    const s = await act('reply', ex, t, 'synthetic: too late');
    expect(s.done).toBeUndefined();
    expect(s.message).toMatch(/Not sent/);
  });

  it('his message was stored and the answer was lost: sent again, it is one message, the professional is told once and it is in the log', async () => {
    const ex = expert(), t = await ticket(ex), him = (await cl.query(`SELECT raised_by FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].raised_by as string, { getPool } = await import('../../src/lib/server/db'), told: string[] = [];
    const say = (ref: string, text = 'synthetic: are you there') => care.postCareMessage({ ticketId: t, senderId: him, text, clientRef: ref }, async (who) => { told.push(who); }), posts = async () => (await au.query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type = 'clinical.care_posted'`, [him])).rowCount;
    const pool = getPool('clinical'), real = pool.query.bind(pool), breaks = (at: 'before' | 'after') => vi.spyOn(pool, 'query').mockImplementation((async (q: string, a: unknown[]) => { if (!/INSERT INTO clinical.care_messages/.test(q)) return real(q, a); if (at === 'after') await real(q, a); throw new Error('SYNTH no answer'); }) as never);
    expect(await care.closeThread(t, him)).toBe(true); const shut = async () => (await care.ownThreads(him))[0].closed, ref = id(); expect(await shut()).toBe(true);
    let spy = breaks('before'); await expect(say(ref)).rejects.toThrow('SYNTH'); spy.mockRestore(); expect([await shut(), told, await posts()], 'nothing stored, nothing opened').toEqual([true, [], 0]);
    spy = breaks('after'); await expect(say(ref)).rejects.toThrow('SYNTH'); spy.mockRestore(); expect([await shut(), told, await posts()], 'stored, so open again; nobody told yet').toEqual([false, [], 0]);
    for (let i = 0; i < 2; i++) expect(await say(ref)).toMatchObject({ ok: true }); expect([told, await posts()]).toEqual([[ex], 1]);
    expect((await act('reply', ex, t, 'synthetic: I am here')).done).toMatch(/^Sent/); expect((await cl.query(`SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1 AND sender_role = 'member'`, [t])).rows[0].n).toBe(1);
    // he stopped it again since: the late second press of the old message does not open it
    expect(await care.closeThread(t, him)).toBe(true); expect(await say(ref)).toMatchObject({ ok: true }); expect(await shut()).toBe(true);
    // the log can't be read: his retry still ends well, and the professional is told once more
    const log = vi.spyOn(getPool('audit'), 'query').mockRejectedValue(new Error('SYNTH down') as never); try { expect(await say(ref)).toMatchObject({ ok: true }); } finally { log.mockRestore(); } expect(told).toEqual([ex, ex]);
  });

  it('the server stopped while the professional was being told: his next try tells him, with one line that it was posted', async () => {
    const ex = expert(), t = await ticket(ex), him = (await cl.query(`SELECT raised_by FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].raised_by as string, ref = id(), told: string[] = [];
    const say = (tell: (who: string) => Promise<unknown>) => care.postCareMessage({ ticketId: t, senderId: him, text: 'synthetic: stopped halfway', clientRef: ref }, tell), log = async () => (await au.query(`SELECT event_type FROM audit.log WHERE actor = $1 AND event_type LIKE 'clinical.care_%' ORDER BY id`, [him])).rows.map((r) => r.event_type.split('.')[1]);
    let reached!: () => void; const started = new Promise<void>((r) => { reached = r; }); void say(() => { reached(); return new Promise(() => {}); }); await started; await expect.poll(log, 'it is on record that he wrote, and not that anybody was told').toEqual(['care_posted']);
    for (let i = 0; i < 2; i++) expect(await say(async (who) => { told.push(who); })).toMatchObject({ ok: true }); expect([told, await log()]).toEqual([[ex], ['care_posted', 'care_told']]);
  });

  const lockdown = () => owner.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', gen_random_uuid(), 'synthetic') RETURNING id`).then((r) => r.rows[0].id as string);

  it('a lockdown never cuts off a conversation he already held: he keeps reading that one, every read logged as break-glass', async () => {
    const ex = expert(), t = await ticket(ex);
    await act('read', ex, t);
    const id = await lockdown();
    try {
      for (let i = 0; i < LIMIT + 5; i++) expect((await act(i % 2 ? 'read' : 'reply', ex, t, `synthetic ${i}`)).messages, `read ${i}`).toBeDefined();
      const during = (await logged(ex)).slice(1);
      expect(during).toHaveLength(LIMIT + 5);
      for (const m of during) expect(m).toMatchObject({ breakGlass: true, lockdownId: id, ticketId: t, reason: 'talking with him (synthetic)' });
      const me = { accountId: ex, role: 'expert' };
      expect(await guard.beforeDecrypt(me, { ticketId: t, reason: 'x', claimed: true }), 'the queue page keeps the old rule: once').toMatchObject({ lockdown: true });
      expect(await guard.beforeDecrypt(me, { ticketId: globalThis.crypto.randomUUID(), reason: 'x', thread: true, claimedSince: new Date(0) }), 'never one he does not hold').toMatchObject({ lockdown: true });
    } finally { await owner.query(END); }
  });

  it('a request claimed after the lockdown began: one read, then no more; he can still write and is told it is still his', async () => {
    const ex = expert();
    await lockdown();
    try {
      const t = await ticket(ex);
      expect((await act('read', ex, t)).messages).toBeDefined();
      const s = await act('reply', ex, t, 'synthetic: still with you');
      expect(s.done).toMatch(/^Sent\./);
      expect(s.messages).toBeUndefined();
      expect(s.message).toMatch(/lockdown/);
      expect(s.message).toMatch(/still yours/);
      expect(s.mine).toBe(true);
    } finally { await owner.query(END); }
  });

  it('claimed again during the lockdown, or a claim time that cannot be read: back to one read', async () => {
    for (const change of [`claimed_at = now()`, `claimed_at = NULL`]) {
      const ex = expert(), t = await ticket(ex);
      await lockdown();
      try {
        await cl.query(`UPDATE clinical.crisis_tickets SET ${change} WHERE id = $1`, [t]);
        expect((await act('read', ex, t)).messages, change).toBeDefined();
        expect((await act('read', ex, t)).messages, change).toBeUndefined();
      } finally { await owner.query(END); }
    }
  });

  it('a held account reads nothing in a lockdown either, even in his own conversation', async () => {
    const ex = expert(), t = await ticket(ex);
    await act('read', ex, t);
    await others(ex, LIMIT);
    await guard.beforeDecrypt({ accountId: ex, role: 'expert' }, { ticketId: id(), reason: 'x', claimed: true });
    await lockdown();
    try { expect((await act('read', ex, t)).messages).toBeUndefined(); } finally { await owner.query(END); }
  });

  it('a reused reference never loses words: only the same ticket, sender and text is a repeat', async () => {
    const ex = expert(), t = await ticket(ex), t2 = await ticket(ex), ref = id();
    const he = (await cl.query(`SELECT raised_by FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].raised_by;
    const send = async (ticketId: string, senderId: string, text: string) => { const r = await care.postCareMessage({ ticketId, senderId, text, clientRef: ref }, async () => true); expect(r.ok).toBe(true); return (r as { messageId: string }).messageId; };
    const first = await send(t, he, 'synthetic: one');
    expect(await send(t, he, 'synthetic: one'), 'a double tap').toBe(first);
    const changed = await send(t, he, 'synthetic: two');
    expect(changed).not.toBe(first);
    expect(await send(t, he, 'synthetic: two'), 'a double tap of the changed words').toBe(changed);
    expect(new Set([first, changed, await send(t, ex, 'synthetic: one'), await send(t2, ex, 'synthetic: one')]).size).toBe(4);
    const read = await care.readCareThread({ ticketId: t, readerId: he, reason: 'x' });
    expect(read.ok && read.messages.map((m) => m.text)).toEqual(['synthetic: one', 'synthetic: two', 'synthetic: one']);
    const both = await Promise.all([1, 2].map(() => send(t, he, 'synthetic: at once')));
    expect(both[0]).toBe(both[1]);
  });
});
