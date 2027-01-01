import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import cfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * LF1 (resilience addendum v1) — written first. The audit writer is fail-open by design: a man's
 * request and its alert never wait for the log, and his answer waits for it a set time at most. So when the audit store cannot be written, three things must be
 * true: the Tier-1 ticket is still created and broadcast; the loss is COUNTED; and the monitor's
 * net-health detector fires on its next tick — carrying numbers, never the lost event.
 * Real database: the audit role's INSERT is revoked for the duration of the test.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.PG_URL_MONITOR);
const HAVE_KEY = /^[0-9a-f]{64}$/i.test(process.env.CLINICAL_FIELD_KEY ?? '');
if (!HAVE_DB || !HAVE_KEY) console.error('TIER-1 audit-failopen SKIPPED: database/key not configured.');

describe.skipIf(!HAVE_DB || !HAVE_KEY)('audit store failure is loud (LF1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let metrics: typeof import('../../src/lib/server/metrics');
  let owner: pg.Client, clinical: pg.Pool, mon: pg.Pool;

  beforeAll(async () => {
    triage = await import('../../src/lib/server/triage');
    metrics = await import('../../src/lib/server/metrics');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    clinical = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    return async () => { await owner.end(); await clinical.end(); await mon.end(); };
  });

  it('with the audit store unwritable: the Tier-1 ticket is still created and broadcast, the loss is counted, the detector fires', async () => {
    metrics.snapshotAndReset(); // start this window clean
    await owner.query('REVOKE INSERT ON audit.log FROM mcsa_au_role');
    let res: Awaited<ReturnType<typeof triage.raiseTicket>>;
    try {
      res = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    } finally {
      await owner.query('GRANT INSERT ON audit.log TO mcsa_au_role');
    }
    // 1. the man's path was never blocked
    expect(res!.tier).toBe(1);
    expect(res!.broadcast).toBe(true);
    const { rows } = await clinical.query('SELECT status FROM clinical.crisis_tickets WHERE id = $1', [res!.ticketId]);
    expect(rows[0].status).toBe('broadcast');
    // 2. the loss was counted — and the counter is numbers only
    const snap = metrics.snapshotAndReset();
    expect(snap.failOpen.audit_write_failed).toBeGreaterThanOrEqual(1);
    expect(Object.values(snap.failOpen).every((v) => typeof v === 'number')).toBe(true);
    // (the counter's own key is "ticketEndpoint" — what must be absent is the EVENT: its id, its hint, its source)
    expect(JSON.stringify(snap)).not.toContain(res!.ticketId);
    expect(JSON.stringify(snap)).not.toMatch(/not_safe|help|raisedBy|event_type/);
    // 3. the detector fires on its next tick, from the counter alone, through the metadata-only credential
    const alerts = await runDetectors({ q: (sql: string, p?: unknown[]) => mon.query(sql, p), now: new Date(), cfg, metrics: snap, only: ['audit_write_failures'] });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ detector: 'audit_write_failures', class: 'net-health', severity: 'page' });
    expect(alerts[0].summary.auditWriteFailures).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(alerts[0].summary)).not.toContain(res!.ticketId);
  });
  it('L942: a new index holds back every line in the log: the request is stored, the alert starts at once, his answer waits two seconds at most, and the lines are written after', async () => {
    await owner.query('BEGIN'); await owner.query('LOCK TABLE audit.log IN SHARE MODE'); // what CREATE INDEX takes
    const t0 = Date.now(); let alerted = -1, res: Awaited<ReturnType<typeof triage.raiseTicket>>, waited: number;
    try { res = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' }, (r) => { if (r.broadcast) alerted = Date.now() - t0; }); waited = Date.now() - t0; } finally { await owner.query('ROLLBACK'); }
    expect(alerted).toBeGreaterThan(-1); expect(alerted).toBeLessThan(1000); expect(waited).toBeGreaterThan(1000); expect(waited).toBeLessThan(3000);
    await expect.poll(async () => (await owner.query(`SELECT count(*)::int AS n FROM audit.log WHERE meta->>'ticketId' = $1`, [res!.ticketId])).rows[0].n).toBe(2);
  });

  it('L942: he says Yes in the moment and the log is shut: the request is stored and the alert started at once, whatever the line about his Yes waits for', async () => {
    const outbox = await import('../../src/lib/server/alert-outbox'); let rang = -1, t0 = 0; const ring = vi.spyOn(outbox, 'requestTick').mockImplementation((() => { if (rang < 0) rang = Date.now() - t0; }) as never);
    const id = await import('../../src/lib/server/identity'), { ticketIdentity } = await import('../../src/lib/server/crisis-consent');
    const me = await id.signUp({ handle: 'AF_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!me.ok) throw new Error('sign-up failed');
    const { POST } = await import('../../src/routes/api/crisis/tickets/+server'), ref = randomUUID(), body = { source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: ref };
    await owner.query('BEGIN'); await owner.query('LOCK TABLE audit.log IN SHARE MODE'); t0 = Date.now(); let there = -1, answered = -1, status = 0;
    try {
      const sent = Promise.resolve(POST({ request: new Request('http://localhost/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), locals: { session: { accountId: me.accountId, handle: 'x', role: 'member' } }, getClientAddress: () => '198.51.100.' + (1 + Math.floor(Math.random() * 250)), url: new URL('http://localhost/api/crisis/tickets') } as never)).then((r) => { status = r.status; answered = Date.now() - t0; });
      while (there < 0 && Date.now() - t0 < 6000) { if ((await clinical.query('SELECT 1 FROM clinical.crisis_tickets WHERE client_ref = $1 AND raised_by = $2', [ref, me.accountId])).rowCount) there = Date.now() - t0; else await new Promise((r) => setTimeout(r, 25)); }
      await sent;
    } finally { await owner.query('ROLLBACK'); }
    ring.mockRestore(); expect([status, there >= 0, rang >= 0]).toEqual([200, true, true]); expect(rang).toBeLessThan(1000); expect(there).toBeLessThan(1000); expect(answered).toBeLessThan(3000);
    await expect.poll(async () => (await owner.query(`SELECT event_type FROM audit.log WHERE actor = $1 ORDER BY 1`, [me.accountId])).rows.map((r) => r.event_type)).toEqual(expect.arrayContaining(['consent.changed', 'ticket.created']));
    expect(await ticketIdentity({ accountId: me.accountId, consented: true, askedNow: false })).toMatchObject({ ok: false }); // still only that one Yes
  });

  it('L942: a yes that waited on his phone with his request: while the log is shut, the yes is stored and answered at once, so the request that comes after it is stored too', async () => {
    const id = await import('../../src/lib/server/identity'), me = await id.signUp({ handle: 'AF_' + randomUUID().slice(0, 8), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!me.ok) throw new Error('sign-up failed');
    const { POST: consent } = await import('../../src/routes/api/consent/+server'), { POST: ask } = await import('../../src/routes/api/crisis/tickets/+server'), ref = randomUUID(), locals = { session: { accountId: me.accountId, handle: 'x', role: 'member' } };
    const post = async (to: unknown, path: string, body: object) => ((await (to as (e: unknown) => Promise<Response>)({ request: new Request('http://localhost' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), locals, getClientAddress: () => '198.51.100.7' }).catch((e: unknown) => { throw e; })) as Response).status;
    const help = { source: 'help', hint: 'not_safe', consented: true, clientRef: ref, attemptedSeconds: 60 }; expect(await post(ask, '/api/crisis/tickets', help), 'the yes is not here yet').toBe(403);
    await owner.query('BEGIN'); await owner.query('LOCK TABLE audit.log IN SHARE MODE'); const t0 = Date.now(); let yes = -1, there = 0;
    try { expect(await post(consent, '/api/consent', { purpose: 'crisis_features', granted: true, clientRef: randomUUID(), queuedSeconds: 0 })).toBe(200); yes = Date.now() - t0; expect(await post(ask, '/api/crisis/tickets', help)).toBe(200); there = (await clinical.query(`SELECT 1 FROM clinical.crisis_tickets t JOIN clinical.ticket_events e ON e.ticket_id = t.id AND e.kind = 'broadcast' WHERE t.client_ref = $1`, [ref])).rowCount ?? 0; } finally { await owner.query('ROLLBACK'); }
    expect(yes).toBeLessThan(1000); expect(there).toBe(1);
    await expect.poll(async () => (await owner.query(`SELECT count(*)::int AS n FROM audit.log WHERE actor = $1 AND event_type = 'consent.changed' AND meta->>'purpose' = 'crisis_features' AND meta->>'granted' = 'true'`, [me.accountId])).rows[0].n).toBe(1);
  });
  it('L942: a request and its first record are stored together or not at all, and the same press again then stores both', async () => {
    const ref = randomUUID(), one = () => triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: ref }), here = async () => (await clinical.query(`SELECT array_agg(e.kind ORDER BY e.id) AS kinds FROM clinical.crisis_tickets t LEFT JOIN clinical.ticket_events e ON e.ticket_id = t.id WHERE t.client_ref = $1 GROUP BY t.id`, [ref])).rows;
    await owner.query(`CREATE FUNCTION clinical.synth_no() RETURNS trigger LANGUAGE plpgsql AS $f$ BEGIN RAISE EXCEPTION 'synthetic'; END $f$`); await owner.query(`CREATE TRIGGER synth_no BEFORE INSERT ON clinical.ticket_events FOR EACH ROW WHEN (NEW.kind = 'broadcast') EXECUTE FUNCTION clinical.synth_no()`);
    let told = 0; try { await expect(triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: ref }, () => { told++; })).rejects.toThrow('synthetic'); expect([await here(), told]).toEqual([[], 0]); } finally { await owner.query('DROP TRIGGER synth_no ON clinical.ticket_events'); await owner.query('DROP FUNCTION clinical.synth_no()'); }
    await one(); expect(await here()).toEqual([{ kinds: ['created', 'broadcast'] }]); await one(); expect(await here()).toEqual([{ kinds: ['created', 'broadcast'] }]);
  });

  it('a quiet window fires nothing', async () => {
    const snap = metrics.snapshotAndReset();
    const alerts = await runDetectors({ q: (sql: string, p?: unknown[]) => mon.query(sql, p), now: new Date(), cfg, metrics: snap, only: ['audit_write_failures'] });
    expect(alerts).toEqual([]);
  });
});
