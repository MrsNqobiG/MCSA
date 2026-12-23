import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F41 (supervisor, 23 Dec): "I'm not safe" from a page one man left open, on a phone where another man has signed in
 * since. It was raised under the second man's account, who could then see the first man's thread. The page now sends whose
 * page it is; when that is not the man signed in, the request goes at once, without a name, and is never refused.
 * Real database, the real route.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 shared-phone-help SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('"I\'m not safe" on a shared phone (F41, Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let POST: (e: never) => Promise<Response>;
  let cl: pg.Pool, op: pg.Pool;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    POST = (await import('../../src/routes/api/crisis/tickets/+server')).POST as never;
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await cl.end(); await op.end(); };
  });
  const man = async (crisis = true) => {
    const handle = 'sp_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisis, false, false] });
    if (!r.ok) throw new Error('sign-up failed');
    return { handle, accountId: r.accountId };
  };
  const press = async (session: { handle: string; accountId: string } | null, extra: Record<string, unknown>) => {
    const ref = randomUUID();
    const res = await POST({
      request: new Request('http://x/api/crisis/tickets', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true, clientRef: ref, ...extra }) }),
      locals: { session }, getClientAddress: () => '127.0.0.1'
    } as never);
    const row = (await cl.query(`SELECT id, raised_by, severity_tier, status FROM clinical.crisis_tickets WHERE client_ref = $1`, [extra.clientRef ?? ref])).rows[0];
    return { status: res.status, body: await res.json(), row, ref };
  };

  it('another man is signed in: raised at once, top tier, without a name, and the answer says so', async () => {
    const a = await man(), b = await man();
    const r = await press(b, { pageHandle: a.handle });
    expect(r.status).toBe(200);
    expect(r.row).toMatchObject({ raised_by: null, severity_tier: 1, status: 'broadcast' });
    expect(r.body).toEqual({ ok: true, tier: 1, named: false, helpUrl: '/help' }); // no ticket id in the other man's session
  });

  it("the second man's settings never refuse it, and no consent is written for him", async () => {
    const a = await man(), b = await man(false); // his Crisis-features switch is off
    const before = (await op.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1`, [b.accountId])).rows[0].n;
    for (const askedNow of [false, true]) {
      const r = await press(b, { pageHandle: a.handle, askedNow });
      expect([r.status, r.row.raised_by]).toEqual([200, null]);
    }
    expect((await op.query(`SELECT count(*)::int n FROM operational.consent_records WHERE account_id = $1`, [b.accountId])).rows[0].n).toBe(before);
  });

  it('the second man finds nothing of it: his export, his access list, his notices, his threads', async () => {
    const a = await man(), b = await man();
    const { row } = await press(b, { pageHandle: a.handle });
    const { exportData } = await import('../../src/lib/server/rights');
    const { accessLogFor } = await import('../../src/lib/server/access-log');
    const { listNotifications } = await import('../../src/lib/server/notifications');
    const care = await import('../../src/lib/server/care');
    expect(JSON.stringify(await exportData(b.accountId))).not.toContain(row.id);
    expect(await accessLogFor(b.accountId)).toEqual([]);
    expect(await listNotifications(b.accountId)).toEqual([]);
    expect(await care.ownThreads(b.accountId)).toEqual([]);
    expect((await care.readCareThread({ ticketId: row.id, readerId: b.accountId, reason: 'own thread' })).ok).toBe(false);
    expect((await care.postCareMessage({ ticketId: row.id, senderId: b.accountId, text: 'hello' })).ok).toBe(false);
  });

  it('his own page, or a page that does not know whose it is: his request, as before', async () => {
    const a = await man();
    for (const extra of [{ pageHandle: a.handle.toUpperCase() }, {}, { pageHandle: '' }]) {
      const r = await press(a, extra);
      expect([r.status, r.row.raised_by, typeof r.body.ticketId], JSON.stringify(extra)).toEqual([200, a.accountId, 'string']);
    }
  });

  it('nobody signed in: as before (401, so the phone keeps it); a request kept on the phone keeps its 409', async () => {
    const a = await man(), b = await man();
    expect((await press(null, { pageHandle: a.handle })).status).toBe(401);
    const kept = await press(b, { queuedBy: a.handle });
    expect([kept.status, kept.row]).toEqual([409, undefined]);
  });

  it('the first try reached us as his and the reply was lost: the repeat after the other man signed in is the same request', async () => {
    const a = await man(), b = await man();
    const first = await press(a, { pageHandle: a.handle });
    const again = await press(b, { pageHandle: a.handle, clientRef: first.ref });
    expect(again.status).toBe(200);
    expect(again.row).toMatchObject({ id: first.row.id, raised_by: a.accountId });
    expect(again.body).not.toHaveProperty('ticketId');
  });
});
