import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import cfg from '../../config/monitor.v0.json';
// @ts-expect-error plain JS core
import { runDetectors } from '../../src/lib/server/monitor-core.js';

/**
 * AD1 (resilience addendum v1.1) — written first. When the audit store cannot be written, the
 * event is BUFFERED durably instead of dropped, and replayed in order once the store recovers:
 *   · store fails, then recovers → every event is present afterwards, the chain verifies, nothing lost;
 *   · the queue holds only what the audit log may hold — ids and reasons, never content;
 *   · a queue that cannot drain within the stated limit fires a net-health alert.
 * The man's path never waits on the queue. Real database; the audit role's INSERT is revoked.
 */
const QUEUE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-audit-queue-')), 'audit-queue.jsonl');
process.env.AUDIT_QUEUE_PATH = QUEUE; // must be set before the modules load
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.PG_URL_MONITOR);
const HAVE_KEY = /^[0-9a-f]{64}$/i.test(process.env.CLINICAL_FIELD_KEY ?? '');
if (!HAVE_DB || !HAVE_KEY) console.error('TIER-1 audit-queue SKIPPED: database/key not configured.');

describe.skipIf(!HAVE_DB || !HAVE_KEY)('audit writes are buffered, not dropped (AD1)', () => {
  let audit: typeof import('../../src/lib/server/audit');
  let queue: typeof import('../../src/lib/server/audit-queue');
  let triage: typeof import('../../src/lib/server/triage');
  let metrics: typeof import('../../src/lib/server/metrics');
  let owner: pg.Client, au: pg.Pool, mon: pg.Pool;
  const q = (sql: string, p?: unknown[]) => mon.query(sql, p);

  beforeAll(async () => {
    audit = await import('../../src/lib/server/audit');
    queue = await import('../../src/lib/server/audit-queue');
    triage = await import('../../src/lib/server/triage');
    metrics = await import('../../src/lib/server/metrics');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    return async () => { await owner.end(); await au.end(); await mon.end(); };
  });

  it('store fails then recovers: every event is present afterwards, in order, with its original time; the chain verifies; nothing is lost', async () => {
    metrics.snapshotAndReset();
    const tag = 'ad1-' + Math.random().toString(36).slice(2, 8);
    let ticketId = '';
    await owner.query('REVOKE INSERT ON audit.log FROM mcsa_au_role');
    const t0 = Date.now();
    try {
      // a Tier-1 ticket (its own audit events) plus three direct events, all while the store is unwritable
      const res = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
      ticketId = res.ticketId;
      for (let i = 1; i <= 3; i++) await audit.auditEvent('synthetic-' + tag, 'test.' + tag, { seq: i });
      expect(Date.now() - t0).toBeLessThan(5000); // the man's path did not wait on anything
      expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = $1`, ['test.' + tag])).rows[0].n).toBe(0);
      const stats = queue.queueStats();
      expect(stats.depth).toBeGreaterThanOrEqual(3);
    } finally {
      await owner.query('GRANT INSERT ON audit.log TO mcsa_au_role');
    }
    const before = metrics.snapshotAndReset().auditQueue;
    expect(before.buffered).toBeGreaterThanOrEqual(3);

    const drained = await queue.drainAuditQueue();
    expect(drained.replayed).toBe(before.depth);
    expect(drained.failed).toBe(0);
    expect(queue.queueStats().depth).toBe(0);

    const rows = (await au.query(`SELECT event_type, meta, at FROM audit.log WHERE event_type = $1 ORDER BY id`, ['test.' + tag])).rows;
    expect(rows.map((r) => r.meta.seq)).toEqual([1, 2, 3]); // order preserved
    for (const r of rows) {
      expect(typeof r.meta.originalAt).toBe('string'); // the original time travels in the metadata
      expect(Date.parse(r.meta.originalAt)).toBeGreaterThanOrEqual(t0 - 1000);
      expect(r.meta.replayed).toBe(true);
    }
    const ticketEvents = (await au.query(`SELECT count(*)::int n FROM audit.log WHERE meta->>'ticketId' = $1 AND meta->>'replayed' = 'true'`, [ticketId])).rows[0].n;
    expect(ticketEvents).toBeGreaterThanOrEqual(1); // the ticket's own audit trail came back too
    expect((await au.query('SELECT audit.verify_chain() AS broken')).rows[0].broken).toBeNull();
    const after = metrics.snapshotAndReset().auditQueue;
    expect(after.lost).toBe(0);
  });

  it('an event buffered while the queue is being replayed is kept, and replayed next, in order (L764)', async () => {
    const actor = 'race_' + randomBytes(4).toString('hex');
    const trail = async () => (await owner.query(`SELECT event_type FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows.map((r) => r.event_type);
    await queue.drainAuditQueue();
    queue.enqueueAuditEvent(actor, 'test.first', {});
    await owner.query('BEGIN');
    await owner.query(`SELECT pg_advisory_xact_lock(hashtext('audit.log.chain'))`); // the store is slow: the replay's insert waits here
    const draining = queue.drainAuditQueue();
    try {
      await expect.poll(async () => (await owner.query(`SELECT count(*)::int n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted`)).rows[0].n, { timeout: 5000 }).toBeGreaterThan(0);
      queue.enqueueAuditEvent(actor, 'test.second', {});
    } finally { await owner.query('COMMIT'); }
    expect(await draining).toEqual({ replayed: 1, failed: 0, remaining: 1 });
    expect(queue.queueStats().depth).toBe(1);
    expect(await trail()).toEqual(['test.first']);
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 1, failed: 0, remaining: 0 });
    expect(await trail()).toEqual(['test.first', 'test.second']);
    expect(fs.existsSync(QUEUE)).toBe(false);
  });

  it('the queue file holds only what the audit log may hold: actor, event type, ids/reasons, time — never content', async () => {
    await owner.query('REVOKE INSERT ON audit.log FROM mcsa_au_role');
    try {
      await audit.auditEvent('synthetic-actor', 'test.shape', { reportId: '00000000-0000-4000-8000-000000000001', reason: 'a short reason' });
    } finally {
      await owner.query('GRANT INSERT ON audit.log TO mcsa_au_role');
    }
    const lines = fs.readFileSync(QUEUE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const last = lines[lines.length - 1];
    expect(Object.keys(last).sort()).toEqual(['actor', 'at', 'eventType', 'meta', 'queueId']);
    expect(last.queueId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-/); // F156: random, so it says nothing about anyone
    expect(last.meta).toEqual({ reportId: '00000000-0000-4000-8000-000000000001', reason: 'a short reason' });
    expect(JSON.stringify(last)).not.toMatch(/body|content|mood|passphrase|handle/);
    await queue.drainAuditQueue();
  });

  it('a queue that cannot drain within the limit fires a net-health alert; lost events fire it too', async () => {
    metrics.snapshotAndReset();
    await owner.query('REVOKE INSERT ON audit.log FROM mcsa_au_role');
    try {
      await audit.auditEvent('synthetic-actor', 'test.stall', { seq: 1 });
      const drained = await queue.drainAuditQueue(); // store still down: nothing moves, nothing lost
      expect(drained.replayed).toBe(0);
      expect(queue.queueStats().depth).toBeGreaterThanOrEqual(1);
      await new Promise((r) => setTimeout(r, 1200)); // let the oldest event become measurably old (whole seconds)
      const snap = metrics.snapshotAndReset();
      const stalled = { ...cfg, detectors: { ...cfg.detectors, audit_queue_stalled: { ...cfg.detectors.audit_queue_stalled, maxAgeSeconds: 0 } } };
      const alerts = await runDetectors({ q, now: new Date(Date.now() + 1000), cfg: stalled, metrics: snap, only: ['audit_queue_stalled'] });
      expect(alerts).toHaveLength(1);
      expect(alerts[0]).toMatchObject({ detector: 'audit_queue_stalled', class: 'net-health', severity: 'page' });
      expect(alerts[0].summary.queuedEvents).toBeGreaterThanOrEqual(1);
      expect(JSON.stringify(alerts[0].summary)).not.toMatch(/test\.stall|synthetic-actor/);
      // within the limit, a young queue is not an alert
      const quiet = await runDetectors({ q, now: new Date(), cfg, metrics: snap, only: ['audit_queue_stalled'] });
      expect(quiet).toEqual([]);
    } finally {
      await owner.query('GRANT INSERT ON audit.log TO mcsa_au_role');
    }
    const drained = await queue.drainAuditQueue();
    expect(drained.replayed).toBeGreaterThanOrEqual(1);
    console.log(`AD1 counts under injected failure: buffered=${metrics.snapshotAndReset().auditQueue.buffered} (cumulative) replayed=${drained.replayed} lost=0`);
  });

  // F156: the three cases beside L764, and an entry the store will never take.
  const newActor = () => 'f156_' + randomBytes(4).toString('hex');
  const trailOf = async (actor: string) => (await owner.query(`SELECT event_type FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows.map((r) => r.event_type);
  /** A second server process: its own copy of the module and its own connections, the same file. */
  const otherProcess = async () => { vi.resetModules(); return import('../../src/lib/server/audit-queue'); };

  it('F156: two server processes on one file write every entry once, in order', async () => {
    const actor = newActor(), other = await otherProcess();
    const wanted = Array.from({ length: 30 }, (_, i) => `test.n${i}`);
    for (const t of wanted) queue.enqueueAuditEvent(actor, t, {});
    const both = Promise.all([queue.drainAuditQueue(), other.drainAuditQueue()]);
    other.enqueueAuditEvent(actor, 'test.late', {});
    await both;
    await queue.drainAuditQueue(); await other.drainAuditQueue();
    expect(await trailOf(actor)).toEqual([...wanted, 'test.late']);
    expect(queue.queueStats().depth).toBe(0);
  });
  it('F156: a server that stops after the insert and before the file is rewritten does not write the entry twice', async () => {
    const actor = newActor();
    queue.enqueueAuditEvent(actor, 'test.once', {});
    queue.enqueueAuditEvent(actor, 'test.twin', { a: 1 });
    queue.enqueueAuditEvent(actor, 'test.twin', { a: 1 }); // the same thing really happened twice: both stay
    const asItWas = fs.readFileSync(QUEUE);
    await queue.drainAuditQueue();
    fs.writeFileSync(QUEUE, asItWas); // what the next start finds after such a stop
    await (await otherProcess()).drainAuditQueue();
    expect(await trailOf(actor)).toEqual(['test.once', 'test.twin', 'test.twin']);
    expect(queue.queueStats().depth).toBe(0);
  });
  it('F156: a half-written line is set aside and counted; the entries around it are still written', async () => {
    const actor = newActor(), lostBefore = metrics.snapshotAndReset().auditQueue.lost;
    queue.enqueueAuditEvent(actor, 'test.before', {});
    fs.appendFileSync(QUEUE, '{"at":"2026-12-25T10:00:00.000Z","actor":"f156_torn'); // the disk filled up, or the server stopped
    queue.enqueueAuditEvent(actor, 'test.after', {});
    expect(queue.queueStats().depth).toBe(3); // never "0 waiting"
    await queue.drainAuditQueue();
    expect(await trailOf(actor)).toEqual(['test.before', 'test.after']);
    expect(queue.queueStats().depth).toBe(0);
    expect(metrics.snapshotAndReset().auditQueue.lost).toBe(lostBefore + 1); // the monitor alerts on this
    expect(fs.readFileSync(QUEUE + '.damaged', 'utf8')).toContain('f156_torn'); // kept for a person to read
  });
  it('F156: an entry the store will never take does not hold up the ones behind it', async () => {
    const actor = newActor();
    queue.enqueueAuditEvent(actor, 'test.bad', { reason: 'a\u0000b' }); // PostgreSQL refuses this character in jsonb
    queue.enqueueAuditEvent(actor, 'test.behind', {});
    await queue.drainAuditQueue(); await queue.drainAuditQueue();
    expect(await trailOf(actor)).toEqual(['test.behind']);
    expect(queue.queueStats().depth).toBe(0);
  });
  it('F156: a file that cannot be read is an alert, not "nothing waiting"', () => {
    fs.mkdirSync(QUEUE); // reading it fails
    try {
      const a = queue.queueStats();
      expect(a.depth).toBeGreaterThan(0);
      expect(a.oldestAgeSeconds).toBeGreaterThan(cfg.detectors.audit_queue_stalled.maxAgeSeconds);
    } finally { fs.rmdirSync(QUEUE); }
  });
});
