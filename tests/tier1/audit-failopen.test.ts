import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import cfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * LF1 (resilience addendum v1) — written first. The audit writer is fail-open by design: a man's
 * path never waits for the log. So when the audit store cannot be written, three things must be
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

  it('a quiet window fires nothing', async () => {
    const snap = metrics.snapshotAndReset();
    const alerts = await runDetectors({ q: (sql: string, p?: unknown[]) => mon.query(sql, p), now: new Date(), cfg, metrics: snap, only: ['audit_write_failures'] });
    expect(alerts).toEqual([]);
  });
});
