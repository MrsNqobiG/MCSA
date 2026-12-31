import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomBytes } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';

/**
 * L787: what the audit queue does when a replay goes wrong half-way, and what it tells the monitor. Planted bugs here passed
 * every test (tools/mutation-run.mjs audit-queue). Real database and real files; only the connection is made to fail.
 */
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-audit-queue-edges-'));
const QUEUE = path.join(DIR, 'deeper', 'audit-queue.jsonl'); // the folder does not exist yet
process.env.AUDIT_QUEUE_PATH = QUEUE;
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 audit-queue-edges SKIPPED: database not configured.');

type Query = (sql: string, params?: unknown[]) => Promise<pg.QueryResult>;

describe.skipIf(!HAVE_DB)('the audit queue when things go wrong (L787)', () => {
  let queue: typeof import('../../src/lib/server/audit-queue');
  let metrics: typeof import('../../src/lib/server/metrics');
  let logs: typeof import('../../src/lib/server/log');
  let db: typeof import('../../src/lib/server/db');
  let owner: pg.Client;

  beforeAll(async () => {
    queue = await import('../../src/lib/server/audit-queue');
    metrics = await import('../../src/lib/server/metrics');
    logs = await import('../../src/lib/server/log');
    db = await import('../../src/lib/server/db');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => { await owner.end(); fs.rmSync(DIR, { recursive: true, force: true }); };
  });
  afterEach(() => { vi.restoreAllMocks(); for (const f of ['', '.draining', '.damaged']) fs.rmSync(QUEUE + f, { recursive: true, force: true }); });

  const newActor = () => 'l787_' + randomBytes(4).toString('hex');
  const trail = async (actor: string) => (await owner.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows as { event_type: string; meta: Record<string, unknown> }[];
  const types = async (actor: string) => (await trail(actor)).map((r) => r.event_type);
  const counts = () => metrics.snapshotAndReset().auditQueue;
  const put = (file: string, ...entries: unknown[]) => { fs.mkdirSync(path.dirname(QUEUE), { recursive: true }); fs.writeFileSync(file, entries.map((e) => (typeof e === 'string' ? e : JSON.stringify(e)) + '\n').join('')); };
  const entry = (actor: string, eventType: string, more = {}) => ({ at: new Date().toISOString(), actor, eventType, meta: {}, ...more });

  /** the store's next connections answer through `through`; what each is told on release is kept */
  function connection(through: (sql: string, params: unknown[] | undefined, real: Query) => Promise<pg.QueryResult>) {
    const pool = db.getPool('audit'), connect = pool.connect.bind(pool) as () => Promise<pg.PoolClient>;
    const released: unknown[] = [];
    vi.spyOn(pool, 'connect').mockImplementation((async () => {
      const c = await connect(), real = c.query.bind(c) as unknown as Query, release = c.release.bind(c);
      c.query = ((sql: string, params?: unknown[]) => through(sql, params, real)) as typeof c.query;
      c.release = (x) => { released.push(x); release(x); };
      return c;
    }) as never);
    return released;
  }

  it('the store fails half-way: what was written comes off, the rest waits in order, and the next replay finishes it', async () => {
    const actor = newActor();
    for (const n of [1, 2, 3, 4]) expect(queue.enqueueAuditEvent(actor, `test.n${n}`, {})).toBe(true);
    const before = counts();
    const released = connection((sql, p, real) => (p?.[1] === 'test.n3' ? Promise.reject(Object.assign(new Error('gone'), { code: '57P01' })) : real(sql, p)));
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 2, failed: 1, remaining: 2 });
    expect(released).toEqual([true]); // the connection is closed, which gives the lock back
    vi.restoreAllMocks();
    expect(await types(actor)).toEqual(['test.n1', 'test.n2']);
    expect(fs.readFileSync(QUEUE + '.draining', 'utf8').trim().split('\n').map((l) => JSON.parse(l).eventType)).toEqual(['test.n3', 'test.n4']);
    expect(fs.existsSync(QUEUE + '.draining.tmp')).toBe(false);
    queue.enqueueAuditEvent(actor, 'test.n5', {});
    expect(queue.queueStats().depth).toBe(3); // both files count
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 2, failed: 0, remaining: 1 }); // the older file first
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 1, failed: 0, remaining: 0 });
    expect(await types(actor)).toEqual(['test.n1', 'test.n2', 'test.n3', 'test.n4', 'test.n5']);
    const after = counts();
    expect([after.replayed - before.replayed, after.lost - before.lost]).toEqual([5, 0]);
  });

  it('an error with no code at all also stops the replay: it is not taken for an entry the store refuses', async () => {
    const actor = newActor();
    queue.enqueueAuditEvent(actor, 'test.n1', {});
    connection((sql, p, real) => (/^INSERT/.test(sql) ? Promise.reject(new Error('Connection terminated')) : real(sql, p)));
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 0, failed: 1, remaining: 1 });
    expect(fs.existsSync(QUEUE + '.damaged')).toBe(false);
  });

  it('the store cannot be reached, or fails before the replay starts: said as a failure, nothing touched, and the next one runs', async () => {
    const actor = newActor();
    queue.enqueueAuditEvent(actor, 'test.n1', {});
    const file = fs.readFileSync(QUEUE, 'utf8');
    vi.spyOn(db.getPool('audit'), 'connect').mockRejectedValue(new Error('refused') as never);
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 0, failed: 1, remaining: 1 });
    vi.restoreAllMocks();
    const released = connection(() => Promise.reject(new Error('gone')));
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 0, failed: 1, remaining: 1 });
    expect(released).toEqual([true]);
    vi.restoreAllMocks();
    expect(fs.readFileSync(QUEUE, 'utf8')).toBe(file);
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 1, failed: 0, remaining: 0 });
  });

  it('another process holds the lock: nothing is replayed, no failure is claimed, and the queue is left as it was', async () => {
    const actor = newActor();
    queue.enqueueAuditEvent(actor, 'test.n1', {});
    const file = fs.readFileSync(QUEUE, 'utf8');
    await owner.query(`SELECT pg_advisory_lock(hashtext('audit.queue.drain'))`);
    try { expect(await queue.drainAuditQueue()).toEqual({ replayed: 0, failed: 0, remaining: 1 }); }
    finally { await owner.query(`SELECT pg_advisory_unlock(hashtext('audit.queue.drain'))`); }
    expect(fs.readFileSync(QUEUE, 'utf8')).toBe(file);
    expect(await types(actor)).toEqual([]);
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 1, failed: 0, remaining: 0 });
  });

  it('a second replay in the same process steps aside; an empty queue does not even open a connection', async () => {
    const actor = newActor();
    queue.enqueueAuditEvent(actor, 'test.n1', {});
    const spy = vi.spyOn(db.getPool('audit'), 'connect');
    const first = queue.drainAuditQueue();
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 0, failed: 0, remaining: 1 });
    expect(await first).toEqual({ replayed: 1, failed: 0, remaining: 0 });
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 0, failed: 0, remaining: 0 });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('a whole line that is not an entry is set aside, each kind, word for word, counted, and never logged', async () => {
    const actor = newActor(), error = vi.spyOn(logs.log, 'error');
    const bad = ['null', '7', JSON.stringify(entry(actor, 'x', { actor: 7 })), JSON.stringify({ ...entry(actor, 'x'), eventType: undefined }), JSON.stringify(entry(actor, 'x', { at: 'yesterday' })), '{"actor":"' + actor];
    const lost = counts().lost;
    put(QUEUE, ...bad, '   ', entry(actor, 'test.good'));
    expect(queue.queueStats().depth).toBe(7); // a blank line is not an entry
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 1, failed: 0, remaining: 0 });
    expect(await types(actor)).toEqual(['test.good']);
    expect(fs.readFileSync(QUEUE + '.damaged', 'utf8')).toBe(bad.join('\n') + '\n');
    expect(counts().lost - lost).toBe(6);
    expect(error.mock.calls).toEqual(bad.map(() => ['audit_queue_entry_set_aside', { kind: 'damaged' }]));
  });

  it('an entry the store refuses is kept word for word, counted, and logged without its words', async () => {
    const actor = newActor(), error = vi.spyOn(logs.log, 'error'), lost = counts().lost;
    const line = JSON.stringify(entry(actor, 'test.bad', { meta: { reason: 'a\u0000b' } }));
    put(QUEUE, line);
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 0, failed: 0, remaining: 0 });
    expect(fs.readFileSync(QUEUE + '.damaged', 'utf8')).toBe(line + '\n');
    expect(counts().lost - lost).toBe(1);
    expect(error.mock.calls).toEqual([['audit_queue_entry_set_aside', { kind: 'refused' }]]);
  });

  it('entries from the old code have no queueId: they are written, beside ones that do, with no made-up id', async () => {
    const actor = newActor(), at = '2026-12-01T08:00:00.000Z';
    put(QUEUE, entry(actor, 'test.old', { at, meta: { a: 1 } }), entry(actor, 'test.new', { at, queueId: `${actor}-id` }));
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 2, failed: 0, remaining: 0 });
    expect((await trail(actor)).map((r) => r.meta)).toEqual([{ a: 1, originalAt: at, replayed: true }, { originalAt: at, replayed: true, queueId: `${actor}-id` }]);
  });

  it('an entry already in the log is taken off and not counted as written again, though the file also holds much newer ones', async () => {
    const actor = newActor();
    const first = entry(actor, 'test.first', { at: new Date(Date.now() - 3_600_000).toISOString(), queueId: `${actor}-1` });
    put(QUEUE, first);
    await queue.drainAuditQueue();
    put(QUEUE, entry(actor, 'test.late', { at: new Date(Date.now() + 3 * 86_400_000).toISOString(), queueId: `${actor}-2` }), first);
    expect(await queue.drainAuditQueue()).toEqual({ replayed: 1, failed: 0, remaining: 0 });
    expect(await types(actor)).toEqual(['test.first', 'test.late']);
  });

  it('a clock a few hours ahead on this server does not write an entry twice', async () => {
    const actor = newActor(), ahead = entry(actor, 'test.ahead', { at: new Date(Date.now() + 5 * 3_600_000).toISOString(), queueId: `${actor}-1` });
    put(QUEUE, ahead); await queue.drainAuditQueue();
    put(QUEUE, ahead); await queue.drainAuditQueue();
    expect(await types(actor)).toEqual(['test.ahead']);
  });

  it('the monitor is told the age of the oldest whole entry in seconds, never less than nothing', () => {
    expect(queue.queueStats()).toEqual({ depth: 0, oldestAgeSeconds: 0 });
    const ago = (s: number) => new Date(Date.now() - s * 1000).toISOString();
    put(QUEUE + '.draining', '{"torn', entry('a', 'x', { at: ago(90) }));
    put(QUEUE, entry('a', 'x', { at: ago(10) }));
    const s = queue.queueStats();
    expect(s.depth).toBe(3);
    expect(s.oldestAgeSeconds).toBeGreaterThanOrEqual(90);
    expect(s.oldestAgeSeconds).toBeLessThan(95);
    put(QUEUE + '.draining', entry('a', 'x', { at: ago(-600) }));
    expect(queue.queueStats().oldestAgeSeconds).toBe(0);
    put(QUEUE + '.draining', '{"torn'); fs.rmSync(QUEUE);
    expect(queue.queueStats()).toEqual({ depth: 1, oldestAgeSeconds: 0 });
    expect(metrics.snapshotAndReset().auditQueue.depth).toBe(1); // the gauge reads this queue
  });

  it('the disk refuses too: he is told nothing is saved, it counts as lost, and the log names the kind only', () => {
    const error = vi.spyOn(logs.log, 'error'), before = counts();
    fs.mkdirSync(QUEUE, { recursive: true }); // adding to it fails
    expect(queue.enqueueAuditEvent('someone', 'test.gone', { reason: 'secret-word' })).toBe(false);
    expect(error.mock.calls[0]).toEqual(['audit_queue_write_failed', { eventType: 'test.gone' }]);
    error.mockClear();
    expect(queue.queueStats().depth).toBe(1);
    expect(error.mock.calls).toEqual([['audit_queue_unreadable', {}]]);
    fs.rmdirSync(QUEUE);
    const after = counts();
    expect([after.lost - before.lost, after.buffered - before.buffered]).toEqual([1, 0]);
  });
});
