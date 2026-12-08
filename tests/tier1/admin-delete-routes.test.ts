import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';

/**
 * L402 gate 7 (pre-gate coverage): the two server routes of this unit were only reached from the browser specs
 * (tests/e2e/admin-gate.spec.ts, privacy-checkin.spec.ts). These drive them directly, against the real database:
 *  - /admin/tickets: only an admin; paged with the whole total, a page out of range lands on a real page, the list view
 *    is audited with counts only; the close action refuses a bad id, asks before closing, refuses a short reason,
 *    passes a refusal through (409) and closes a request whose alerts ran out.
 *  - POST /api/me/delete: signed out 401, a bad body 400, cancel with nothing pending 409 (never "cancelled"),
 *    a request then a cancel.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 admin-delete-routes SKIPPED: database not configured. Not closable on a skip.');
const WAIT = (JSON.parse(fs.readFileSync('config/triage.v0.json', 'utf8')) as { adminCloseMinWaitMinutes: number }).adminCloseMinWaitMinutes;

describe.skipIf(!HAVE_DB)('L402 routes: admin unreachable list and the delete endpoint (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let id: typeof import('../../src/lib/server/identity');
  let cl: pg.Pool, au: pg.Pool;
  const made: string[] = [];
  const admin = { id: randomUUID(), accountId: randomUUID(), handle: 'adm', role: 'admin', expertStatus: 'none', mfaEnrolled: true };
  const member = { ...admin, accountId: randomUUID(), role: 'member' };
  const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return new Request('http://x/admin/tickets?/close', { method: 'POST', body: f }); };
  const page = () => import('../../src/routes/admin/tickets/+page.server');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const load = async (session: unknown, q = '') => ((await page()).load as any)({ locals: { session }, url: new URL('http://x/admin/tickets' + q), setHeaders: () => {} });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const close = async (o: Record<string, string>) => ((await page()).actions.close as any)({ locals: { session: admin }, request: form(o) });

  /** an anonymous Tier-1 request whose alert rounds ran out and whose wait has passed: an admin may close it */
  const closable = async () => {
    const t = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    made.push(t.ticketId);
    await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [t.ticketId]);
    await triage.sweepTimeouts();
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = created_at - make_interval(mins => $2), round_started_at = round_started_at - make_interval(mins => $2) WHERE id = $1`, [t.ticketId, WAIT + 60]);
    await cl.query(`UPDATE clinical.ticket_events SET at = at - make_interval(mins => $2) WHERE ticket_id = $1`, [t.ticketId, WAIT + 60]);
    return t.ticketId;
  };

  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    id = await import('../../src/lib/server/identity');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
  });
  afterAll(async () => {
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[]) AND status <> 'closed'`, [made]);
    await Promise.all([cl.end(), au.end()]);
  });

  it('the list is for admins only, paged with the whole total, and its view is audited with counts only', async () => {
    await expect(load(member)).rejects.toMatchObject({ status: 403 });
    await expect(load(null)).rejects.toMatchObject({ status: 403 });
    await closable();
    const total = await triage.unreachableCount();
    const pages = Math.max(1, Math.ceil(total / 50));
    const first = await load(admin);
    expect(first).toMatchObject({ total, page: 1, pages });
    expect(first.tickets.length).toBe(Math.min(50, total));
    for (const q of ['?page=99999', '?page=0', '?page=abc']) {
      const d = await load(admin, q);
      expect(d.page, q).toBe(q === '?page=99999' ? pages : 1);
    }
    const ev = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'admin.unreachable_list_viewed' AND actor = $1 ORDER BY at`, [admin.accountId])).rows;
    expect(ev.length).toBe(4);
    expect(Object.keys(ev[0].meta).sort()).toEqual(['page', 'shown', 'total']);
  });

  it('close: a bad id is refused, the first tap only asks, a short reason is refused, a refusal is passed on, a confirmed close closes', async () => {
    expect((await close({ ticketId: 'nope', reason: 'x' })).status).toBe(400);
    const t = await closable();
    const why = 'raised signed out; nobody can reach him (synthetic)';
    expect((await close({ ticketId: t, reason: 'short' })).data).toEqual({ error: 'bad_reason', ticketId: t });
    expect((await close({ ticketId: t })).data, 'no reason field at all').toEqual({ error: 'bad_reason', ticketId: t });
    expect(await close({ ticketId: t, reason: `  ${why}  ` })).toEqual({ confirm: { ticketId: t, reason: why } });
    expect((await cl.query(`SELECT status FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].status, 'asking never closes').not.toBe('closed');
    const fresh = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    made.push(fresh.ticketId);
    const refused = await close({ ticketId: fresh.ticketId, reason: why, confirmed: 'yes' });
    expect(refused.status).toBe(409);
    expect(refused.data.ticketId).toBe(fresh.ticketId);
    expect(await close({ ticketId: t, reason: why, confirmed: 'yes' })).toEqual({ closed: t });
    expect((await cl.query(`SELECT status FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].status).toBe('closed');
  });

  it('POST /api/me/delete: 401 signed out, 400 on a bad body, 409 on a cancel with nothing pending, then request and cancel', async () => {
    const { POST } = await import('../../src/routes/api/me/delete/+server');
    const deleted: string[] = [];
    const cookies = { delete: (n: string) => deleted.push(n) };
    const call = (session: unknown, body: unknown) =>
      POST({ locals: { session }, cookies, request: new Request('http://x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }) } as never);
    expect((await call(null, { confirm: 'DELETE' })).status).toBe(401);
    const res = await id.signUp({ handle: 'ad_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    const s = { ...member, accountId: res.accountId };
    expect((await call(s, 'not json')).status).toBe(400);
    expect((await call(s, { confirm: 'yes' })).status).toBe(400);
    const none = await call(s, { cancel: true });
    expect(none.status).toBe(409);
    expect(await none.json()).toEqual({ ok: false, reason: 'nothing_pending' });
    const req = await call(s, { confirm: 'DELETE' });
    expect(req.status).toBe(200);
    expect(await req.json()).toMatchObject({ ok: true, helpUrl: '/help' });
    expect(deleted).toEqual(['mcsa_session']);
    // L402 gate 8 (#23): /api/me tells him when it is due: the request time plus the server's own grace days, to the ms
    const me = async () => (await (await import('../../src/routes/api/me/+server')).GET({ locals: { session: s } } as never)).json();
    const pending = await me();
    const { deletionGraceDays } = await import('../../src/lib/server/rights');
    expect(new Date(pending.deletionDueAt).getTime() - new Date(pending.deletionRequestedAt).getTime()).toBe(deletionGraceDays() * 86_400_000);
    const cancel = await call(s, { cancel: true });
    expect(cancel.status).toBe(200);
    expect(await me(), 'cancelled: nothing due').toMatchObject({ deletionRequestedAt: null, deletionDueAt: null });
    expect(await cancel.json()).toEqual({ ok: true, cancelled: true });
    // L402 gate 8 (#47): once the purge has marked the account, a cancel is refused as 'started' (it always finishes)
    expect((await call(s, { confirm: 'DELETE' })).status).toBe(200);
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    try { await owner.query(`UPDATE operational.accounts SET purge_started_at = now() WHERE id = $1`, [res.accountId]); } finally { await owner.end(); }
    const started = await call(s, { cancel: true });
    expect([started.status, await started.json()]).toEqual([409, { ok: false, reason: 'started' }]);
  });
});
