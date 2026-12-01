import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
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
const OWNER = QUEUE.replace(/\.jsonl$/, '') + '.owner';
/** L401: ownership is a heartbeat. A crashed owner's heartbeat goes stale; a new process then takes the plain names over. */
const ownerGoesStale = () => { if (fs.existsSync(OWNER)) { const old = new Date(Date.now() - 10 * 60_000); fs.utimesSync(OWNER, old, old); } };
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

  it('the queue file holds only what the audit log may hold: actor, event type, ids/reasons, time — never content', async () => {
    await owner.query('REVOKE INSERT ON audit.log FROM mcsa_au_role');
    try {
      await audit.auditEvent('synthetic-actor', 'test.shape', { reportId: '00000000-0000-4000-8000-000000000001', reason: 'a short reason' });
    } finally {
      await owner.query('GRANT INSERT ON audit.log TO mcsa_au_role');
    }
    const lines = fs.readFileSync(QUEUE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const last = lines[lines.length - 1];
    expect(Object.keys(last).sort()).toEqual(['actor', 'at', 'eventType', 'meta', 'qid']); // qid: a random queue id (L395), never content
    expect(last.qid).toMatch(/^[0-9a-f-]{36}$/);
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
  it('an event buffered WHILE a drain runs is kept, not wiped when the drain writes back (L378, gate CR-1)', async () => {
    const tag = 'cr1-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue(); // start from an empty queue
    for (let i = 1; i <= 2; i++) queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: i });
    const running = queue.drainAuditQueue(); // reads the file, then awaits its first insert
    queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 3 }); // a write failed elsewhere meanwhile
    const first = await running;
    expect(first.replayed).toBe(2);
    expect(queue.queueStats().depth, 'the late event is still on disk').toBe(1);
    await queue.drainAuditQueue();
    const seqs = (await au.query(`SELECT meta->>'seq' AS seq FROM audit.log WHERE event_type = $1 ORDER BY id`, ['test.' + tag])).rows.map((r) => r.seq);
    expect(seqs).toEqual(['1', '2', '3']);
  });
  it('a damaged line never stops the drain, even one torn WITHOUT its newline: set aside as time, length and sha256 only (L395, gate TR-8/LEGAL-A)', async () => {
    const tag = 'bad-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 1 });
    const torn = '{"at":"2026-11-30T00:00:00Z","actor":"x","eventT';
    fs.appendFileSync(QUEUE, torn); // a crash mid-append: no newline after it
    queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 2 });
    const r = await queue.drainAuditQueue();
    expect(r.failed).toBe(0);
    const seqs = (await au.query(`SELECT meta->>'seq' AS seq FROM audit.log WHERE event_type = $1 ORDER BY id`, ['test.' + tag])).rows.map((x) => x.seq);
    expect(seqs, 'the torn line never swallows the next event').toEqual(['1', '2']);
    expect(queue.queueStats().depth).toBe(0);
    const bad = fs.readFileSync(QUEUE.replace(/\.jsonl$/, '') + '.bad.jsonl', 'utf8');
    expect(bad, 'its content is not kept').not.toContain('eventT');
    const { createHash } = await import('node:crypto');
    expect(bad).toContain(createHash('sha256').update(torn).digest('hex'));
  });

  it('a HARD stop mid-drain (an insert that never returns) then a restart: every event exactly once, none lost (L395, gate CRISIS-3/TR-3/SEC-4)', async () => {
    const tag = 'stop-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    for (let i = 1; i <= 60; i++) queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: i });
    // a second copy of the module, as a separate process would be, whose 30th insert hangs for ever (the process "stops")
    ownerGoesStale(); // the second instance stands for this process after a crash and restart: it takes over
    vi.resetModules();
    let inserts = 0;
    const real = au;
    vi.doMock('../../src/lib/server/db', () => ({
      storeConfigured: () => true,
      getPool: () => ({ query: (sql: string, p: unknown[]) => (/^INSERT/.test(sql) && ++inserts >= 30 ? new Promise(() => {}) : real.query(sql, p)) })
    }));
    const dying = await import('../../src/lib/server/audit-queue');
    void dying.drainAuditQueue();
    await vi.waitFor(() => expect(inserts).toBe(30), { timeout: 10_000 });
    vi.doUnmock('../../src/lib/server/db');
    vi.resetModules();
    ownerGoesStale(); // the "dying" instance stops: its heartbeat goes stale
    const cursor = Number(fs.readFileSync(QUEUE + '.cursor', 'utf8'));
    expect(cursor, 'progress was saved after each insert, not every 25').toBe(29);
    const restarted = await import('../../src/lib/server/audit-queue'); // a fresh process: no memory of the dead one
    const r = await restarted.drainAuditQueue();
    expect(r.replayed).toBe(31);
    const seqs = (await au.query(`SELECT meta->>'seq' AS seq FROM audit.log WHERE event_type = $1 ORDER BY id`, ['test.' + tag])).rows.map((x) => Number(x.seq));
    expect(seqs).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
    expect(restarted.queueStats().depth).toBe(0);
    ownerGoesStale(); queue._reseed(); // hand the plain names back to the test's own instance
  });

  it('a stop AFTER an insert but BEFORE its progress was saved: the queue id stops a second copy (L395, gate ARCH-6)', async () => {
    const tag = 'dup-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 1 });
    const kept = fs.readFileSync(QUEUE, 'utf8');
    await queue.drainAuditQueue();
    fs.writeFileSync(QUEUE, kept); // the queue as it was before the drain: the insert happened, nothing else did
    queue._reseed();
    const r = await queue.drainAuditQueue();
    expect(r.replayed, 'already in the log: not written again').toBe(0);
    const n = (await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = $1`, ['test.' + tag])).rows[0].n;
    expect(n).toBe(1);
    expect(queue.queueStats().depth).toBe(0);
  });

  it('refusal overflow has its own file and is replayed AFTER the main queue, so it never sits in front of a crisis event (L395, gate CRISIS-1)', async () => {
    const tag = 'seg-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 'overflow' }, new Date(), 'overflow');
    queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 'crisis' });
    expect(fs.existsSync(QUEUE.replace(/\.jsonl$/, '') + '.overflow.jsonl')).toBe(true);
    expect(fs.readFileSync(QUEUE, 'utf8')).not.toContain('"overflow"');
    expect(queue.queueStats()).toMatchObject({ depth: 1, overflowDepth: 1 }); // L398: the gauge keeps them apart
    await queue.drainAuditQueue();
    const seqs = (await au.query(`SELECT meta->>'seq' AS seq FROM audit.log WHERE event_type = $1 ORDER BY id`, ['test.' + tag])).rows.map((x) => x.seq);
    expect(seqs).toEqual(['crisis', 'overflow']);
  });

  it('the gauge reads no file once seeded: a scrape costs nothing however long the queue (L395, gate CORR-C/SEC-2)', async () => {
    await queue.drainAuditQueue();
    queue.queueStats(); // seeded (by the gauge or a drain), never by an enqueue
    for (let i = 0; i < 5; i++) queue.enqueueAuditEvent('synthetic-gauge', 'test.gauge', { i });
    const spy = vi.spyOn(fs, 'readFileSync');
    try {
      expect(queue.queueStats().depth).toBe(5);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
    await queue.drainAuditQueue();
    expect(queue.queueStats().depth).toBe(0);
  });

  it('L398: a crisis-side event that arrives WHILE a long refusal backlog drains is replayed before the rest of it', async () => {
    const tag = 'mid-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    for (let i = 1; i <= 350; i++) queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 'r' + i }, new Date(), 'overflow');
    // a second instance of the module whose 50th overflow insert first enqueues a crisis-side event (as a failed
    // crisis write elsewhere in the process would), then goes on
    ownerGoesStale();
    vi.resetModules();
    let inserts = 0;
    let q2: typeof import('../../src/lib/server/audit-queue') | null = null;
    vi.doMock('../../src/lib/server/db', () => ({
      storeConfigured: () => true,
      getPool: () => ({ query: async (sql: string, p: unknown[]) => {
        if (/^INSERT/.test(sql) && ++inserts === 50) q2!.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 'crisis' });
        return au.query(sql, p);
      } })
    }));
    q2 = await import('../../src/lib/server/audit-queue');
    await q2.drainAuditQueue();
    vi.doUnmock('../../src/lib/server/db');
    vi.resetModules();
    const seqs = (await au.query(`SELECT meta->>'seq' AS seq FROM audit.log WHERE event_type = $1 ORDER BY id`, ['test.' + tag])).rows.map((x) => x.seq);
    expect(seqs).toHaveLength(351);
    const at = seqs.indexOf('crisis');
    expect(at, 'within the next batch, not after all 350').toBeLessThanOrEqual(50 + 100);
    expect(seqs.filter((x) => x !== 'crisis')).toEqual(Array.from({ length: 350 }, (_, i) => 'r' + (i + 1)));
    ownerGoesStale(); queue._reseed();
  });

  it('L398: a line queued before L395 (no qid) gets the sha256 of its text, so a replay after a stop is not written twice', async () => {
    const tag = 'old-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    const legacy = JSON.stringify({ at: new Date().toISOString(), actor: 'synthetic-' + tag, eventType: 'test.' + tag, meta: { seq: 1 } });
    fs.appendFileSync(QUEUE, '\n' + legacy + '\n');
    queue._reseed();
    await queue.drainAuditQueue();
    fs.appendFileSync(QUEUE, '\n' + legacy + '\n'); // the same line again, as after a stop before its progress was saved
    queue._reseed();
    const r = await queue.drainAuditQueue();
    expect(r.replayed).toBe(0);
    const rows = (await au.query(`SELECT meta->>'qid' AS qid FROM audit.log WHERE event_type = $1`, ['test.' + tag])).rows;
    expect(rows).toHaveLength(1);
    const { createHash } = await import('node:crypto');
    expect(rows[0].qid).toBe('sha256:' + createHash('sha256').update(legacy).digest('hex'));
  });

  it('L398 (operator 30 Nov, "have our cake and eat it"): past its budget the overflow takes nothing more (the caller counts it); main still takes crisis events', async () => {
    const tag = 'full-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    queue._setOverflowBudget(300);
    try {
      let written = 0;
      for (let i = 0; i < 10; i++) if (queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: i }, new Date(), 'overflow')) written++;
      expect(written, 'stops once the file is past its budget').toBeLessThan(10);
      expect(written).toBeGreaterThan(0);
      expect(queue.overflowHasRoom()).toBe(false);
      expect(queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 'crisis' }), 'main is never refused for the budget').toBe(true);
    } finally { queue._setOverflowBudget(50 * 1024 * 1024); }
    await queue.drainAuditQueue();
    expect(queue.queueStats()).toMatchObject({ depth: 0, overflowDepth: 0 });
  });

  it('L401 (operator 30 Nov, "make it safe"; never a PID): another LIVE owner keeps the plain names; this one writes its own boot files; a gone boot\'s files are adopted, crisis-side first', async () => {
    const tag = 'proc-' + Math.random().toString(36).slice(2, 8);
    await queue.drainAuditQueue();
    const stem = QUEUE.replace(/\.jsonl$/, '');
    // a boot that has gone (no .alive heartbeat) left a main file and an overflow file behind
    const gone = 'deadbeef';
    const line = (seq: string) => '\n' + JSON.stringify({ at: new Date().toISOString(), actor: 'synthetic-' + tag, eventType: 'test.' + tag, meta: { seq }, qid: `q-${tag}-${seq}` }) + '\n';
    fs.writeFileSync(`${stem}.b${gone}.overflow.jsonl`, line('orphan-refusal'));
    fs.writeFileSync(`${stem}.b${gone}.jsonl`, line('orphan-crisis'));
    expect(queue.queueStats().depth, 'a stranded crisis-side backlog shows (and can page) before it is adopted').toBeGreaterThanOrEqual(1);
    await queue.drainAuditQueue();
    expect(fs.readdirSync(path.dirname(QUEUE)).filter((n) => n.includes(`.b${gone}.`)), 'adopted (rename-claimed) and emptied').toEqual([]);
    const seqs = (await au.query(`SELECT meta->>'seq' AS seq FROM audit.log WHERE event_type = $1 ORDER BY id`, ['test.' + tag])).rows.map((x) => x.seq);
    expect(seqs).toEqual(['orphan-crisis', 'orphan-refusal']);
    // another LIVE boot owns the plain names (fresh heartbeat): this one must not touch them, and writes its own file
    const mine = fs.readFileSync(OWNER, 'utf8');
    fs.writeFileSync(OWNER, 'cafebabe');
    queue._reseed();
    try {
      queue.enqueueAuditEvent('synthetic-' + tag, 'test.' + tag, { seq: 'second' });
      expect(fs.existsSync(`${stem}.b${queue._boot()}.jsonl`)).toBe(true);
      await queue.drainAuditQueue();
      expect(fs.readFileSync(OWNER, 'utf8'), 'a fresh owner is never taken over').toBe('cafebabe');
    } finally { fs.writeFileSync(OWNER, mine); queue._reseed(); }
    expect((await au.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = $1`, ['test.' + tag])).rows[0].n).toBe(3);
  });

  it('L401: when the owner has gone (stale heartbeat), the next drain of another process takes the plain names over', async () => {
    await queue.drainAuditQueue();
    fs.writeFileSync(OWNER, 'cafebabe');
    ownerGoesStale();
    queue._reseed();
    await queue.drainAuditQueue();
    expect(fs.readFileSync(OWNER, 'utf8')).toBe(queue._boot());
  });

  it('L398 (gate: seed on the request path): an enqueue never reads a queue file, even right after a restart', async () => {
    await queue.drainAuditQueue();
    for (let i = 0; i < 3; i++) queue.enqueueAuditEvent('synthetic-seed', 'test.seed', { i }, new Date(), 'overflow');
    queue._reseed(); // as after a restart: no gauge in memory
    const spy = vi.spyOn(fs, 'readFileSync');
    try {
      queue.enqueueAuditEvent('synthetic-seed', 'test.seed', { i: 'crisis' });
      expect(spy.mock.calls.filter((c) => /\.jsonl$/.test(String(c[0]))), 'only the tiny owner file may be read').toEqual([]);
    } finally { spy.mockRestore(); }
    expect(queue.queueStats()).toMatchObject({ depth: 1, overflowDepth: 3 }); // the gauge seeds from the files, counting both
    await queue.drainAuditQueue();
  });

  it('L401 (gate): with the disk below its crisis reserve, the overflow takes nothing (count entries included); main still does', async () => {
    await queue.drainAuditQueue();
    const spy = vi.spyOn(fs, 'statfsSync').mockReturnValue({ bavail: 1, bsize: 4096 } as unknown as ReturnType<typeof fs.statfsSync>);
    try {
      expect(queue.overflowHasRoom()).toBe(false);
      expect(queue.enqueueAuditEvent('synthetic-reserve', 'staff.area_refused', {}, new Date(), 'overflow')).toBe(false);
      expect(queue.enqueueAuditEvent('synthetic-reserve', 'staff.area_refused_more', { count: 3 }, new Date(), 'overflow', true), 'a count entry ignores the byte budget, never the reserve').toBe(false);
      expect(queue.enqueueAuditEvent('synthetic-reserve', 'test.crisis_side', { seq: 1 })).toBe(true);
    } finally { spy.mockRestore(); }
    await queue.drainAuditQueue();
  });

  it('L401: the files of a LIVE process (fresh .alive heartbeat) are never adopted, even by the owner', async () => {
    await queue.drainAuditQueue();
    const stem = QUEUE.replace(/\.jsonl$/, '');
    const live = 'feedface';
    fs.writeFileSync(`${stem}.b${live}.alive`, String(Date.now()));
    fs.writeFileSync(`${stem}.b${live}.jsonl`, '\n' + JSON.stringify({ at: new Date().toISOString(), actor: 'synthetic-live', eventType: 'test.live', meta: {}, qid: 'q-live-' + Date.now() }) + '\n');
    try {
      await queue.drainAuditQueue();
      expect(fs.existsSync(`${stem}.b${live}.jsonl`), 'its own writer still holds it').toBe(true);
    } finally { for (const f of [`${stem}.b${live}.alive`, `${stem}.b${live}.jsonl`]) try { fs.unlinkSync(f); } catch { /* gone */ } }
  });
});
