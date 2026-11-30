import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { auditQueueCount, setAuditQueueGauge } from './metrics';

/**
 * AD1 (resilience addendum v1.1): when the audit store cannot be written, the event is buffered
 * DURABLY here — an append-only JSONL file on the server's own disk, no dependency — and replayed
 * in order once the store recovers. The chain orders entries by insertion, so the event's original
 * time travels in its metadata (`originalAt`, `replayed: true`). The queue holds exactly what the
 * audit log holds (actor, event type, ids/reasons, time) plus a random queue id, and nothing else.
 * The man's path never waits on any of this: enqueue is one synchronous append; replay runs on a timer.
 *
 * L395 (full gate on L390: the drain re-parsed and rewrote the whole file every 25 events, and the gauge parsed it on
 * every scrape):
 *   · each event carries a random `qid`; a replay whose qid is already in the log is not written twice (partial index,
 *     migration 0040), so a hard stop at ANY point replays nothing twice;
 *   · progress is a small cursor file beside the queue (lines done), written after every insert: a few bytes, never the
 *     queue; the queue itself is compacted ONCE at the end of a drain (cursor reset first, so a stop between the two can
 *     only replay lines the qid check skips). If the cursor cannot be written, the drain stops and says so;
 *   · depth and oldest age are kept in memory (counted from the file once, at the first use), never re-read per scrape;
 *   · every append starts with a newline, so a line torn by a crash can never swallow the next one;
 *   · a damaged line is set aside as its time, length and sha256 only (its content is not kept: LEGAL-A), counted lost;
 *   · refused staff tries past the serial writer's backlog go to their OWN segment (`overflow`), drained after the main
 *     queue, so they can never sit in front of a crisis event's replay (gate CRISIS-1).
 * Limitation, stated: a hard stop loses nothing on disk, but the in-memory depth is recounted from the files at restart.
 *
 * Boundary [LOCKED, block AD]: this file changes no threshold, hides nothing, decides nothing about
 * a person. It only ever makes the record more complete.
 */
export type QueuedEvent = { at: string; actor: string; eventType: string; meta: Record<string, unknown>; qid: string };
export type Segment = 'main' | 'overflow';
const SEGMENTS: Segment[] = ['main', 'overflow'];

const MAIN_PATH = () => process.env.AUDIT_QUEUE_PATH ?? path.join(process.cwd(), 'data', 'audit-queue.jsonl');
const pathOf = (s: Segment) => (s === 'main' ? MAIN_PATH() : MAIN_PATH().replace(/\.jsonl$/, '') + '.overflow.jsonl');
const cursorOf = (s: Segment) => pathOf(s) + '.cursor';
const badOf = () => MAIN_PATH().replace(/\.jsonl$/, '') + '.bad.jsonl';

/** Non-empty lines of a segment's file, in order (one read; used by a drain, and once to seed the gauge). */
function lines(s: Segment): string[] {
  const p = pathOf(s);
  if (!fs.existsSync(p)) return [];
  return (fs.readFileSync(p, 'utf8') as string).split('\n').filter((x: string) => x.trim());
}
function readCursor(s: Segment): number {
  try { const n = Number((fs.readFileSync(cursorOf(s), 'utf8') as string).trim()); return Number.isInteger(n) && n > 0 ? n : 0; }
  catch { return 0; }
}
function writeCursor(s: Segment, n: number): void {
  const c = cursorOf(s);
  if (n === 0) { if (fs.existsSync(c)) fs.unlinkSync(c); return; }
  fs.writeFileSync(c + '.tmp', String(n));
  fs.renameSync(c + '.tmp', c);
}
function parse(line: string): QueuedEvent | null {
  try { const e = JSON.parse(line) as QueuedEvent; return e && typeof e.eventType === 'string' ? e : null; } catch { return null; }
}
function setAside(line: string): void {
  try { fs.appendFileSync(badOf(), '\n' + JSON.stringify({ at: new Date().toISOString(), bytes: Buffer.byteLength(line), sha256: createHash('sha256').update(line).digest('hex') }) + '\n'); }
  catch { /* the disk failed too; still counted below */ }
  auditQueueCount('lost'); log.error('audit_queue_bad_line', {});
}

/** In-memory gauge per segment: depth and the oldest waiting event's time. Seeded from the files once. */
type Gauge = { depth: number; oldest: number[] };
let gauge: Record<Segment, Gauge> | null = null;
function seed(): Record<Segment, Gauge> {
  if (gauge) return gauge;
  const g = { main: { depth: 0, oldest: [] }, overflow: { depth: 0, oldest: [] } } as Record<Segment, Gauge>;
  for (const s of SEGMENTS) {
    try {
      const rest = lines(s).slice(readCursor(s));
      g[s].depth = rest.length;
      const first = rest.map(parse).find(Boolean);
      if (first) g[s].oldest = [Date.parse(first.at)];
    } catch { /* unreadable: depth unknown, reported as 0 and the drain will log it */ }
  }
  gauge = g;
  return g;
}

/** Append one event. Returns false (and counts a LOST event) only if the disk itself refused. */
export function enqueueAuditEvent(actor: string, eventType: string, meta: Record<string, unknown>, at = new Date(), segment: Segment = 'main'): boolean {
  try {
    const g = seed();
    const p = pathOf(segment);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.appendFileSync(p, '\n' + JSON.stringify({ at: at.toISOString(), actor, eventType, meta, qid: randomUUID() } satisfies QueuedEvent) + '\n');
    g[segment].depth++;
    if (!g[segment].oldest.length) g[segment].oldest = [at.getTime()];
    auditQueueCount(segment === 'main' ? 'buffered' : 'overflow');
    return true;
  } catch {
    auditQueueCount('lost'); // the only way an audit event is lost now: the disk failed too
    log.error('audit_queue_write_failed', { eventType });
    return false;
  }
}

/** Depth (both segments) and the oldest waiting event's age. Reads no file after the first use. */
export function queueStats(): { depth: number; oldestAgeSeconds: number } {
  const g = seed();
  const oldest = Math.min(...SEGMENTS.flatMap((s) => g[s].oldest), Infinity);
  return { depth: g.main.depth + g.overflow.depth, oldestAgeSeconds: Number.isFinite(oldest) ? Math.round(Math.max(0, (Date.now() - oldest) / 1000)) : 0 };
}
setAuditQueueGauge(queueStats);

/** Compact a segment: drop the lines the cursor says are done. Cursor reset FIRST (a stop in between only replays lines the qid check skips). */
function compact(s: Segment, done: number): void {
  if (!done) return;
  const rest = lines(s).slice(done); // re-read: an event appended while the drain ran is kept
  writeCursor(s, 0);
  const p = pathOf(s);
  if (!rest.length) { if (fs.existsSync(p)) fs.unlinkSync(p); return; }
  fs.writeFileSync(p + '.tmp', rest.join('\n') + '\n');
  fs.renameSync(p + '.tmp', p); // atomic replace: a crash mid-write never truncates the queue
}

let draining = false;
/** Replay in order, main segment first. Stops at the first failure (the store is still down) and keeps the rest — order is never broken. */
export async function drainAuditQueue(): Promise<{ replayed: number; failed: number; remaining: number; checkpointFailed?: boolean }> {
  if (draining || !storeConfigured('audit')) return { replayed: 0, failed: 0, remaining: queueStats().depth };
  draining = true;
  const g = seed();
  let replayed = 0, failed = 0, checkpointFailed = false;
  try {
    for (const s of SEGMENTS) {
      const all = lines(s);
      let done = Math.min(readCursor(s), all.length);
      for (const line of all.slice(done)) {
        const e = parse(line);
        if (e) {
          try {
            const pool = getPool('audit');
            const seen = e.qid ? (await pool.query(`SELECT 1 FROM audit.log WHERE meta ? 'qid' AND meta->>'qid' = $1 LIMIT 1`, [e.qid])).rows.length > 0 : false;
            if (!seen) {
              await pool.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [
                e.actor, e.eventType, JSON.stringify({ ...e.meta, originalAt: e.at, replayed: true, ...(e.qid ? { qid: e.qid } : {}) })
              ]);
              replayed++;
              auditQueueCount('replayed');
            }
          } catch {
            failed = 1;
            break;
          }
        } else setAside(line);
        done++;
        g[s].depth = Math.max(0, g[s].depth - 1);
        try { writeCursor(s, done); }
        catch { checkpointFailed = true; log.error('audit_queue_cursor_failed', {}); break; }
      }
      const next = all.slice(done).map(parse).find(Boolean);
      g[s].oldest = next ? [Date.parse(next.at)] : g[s].depth ? g[s].oldest : [];
      if (!checkpointFailed) {
        try { compact(s, done); }
        catch { checkpointFailed = true; log.error('audit_queue_compact_failed', {}); }
      }
      if (failed || checkpointFailed) break;
    }
    return { replayed, failed, remaining: queueStats().depth, ...(checkpointFailed ? { checkpointFailed } : {}) };
  } finally {
    draining = false;
  }
}

/** Tests only: forget the in-memory gauge (as a restart would). */
export function _reseed(): void { gauge = null; }
