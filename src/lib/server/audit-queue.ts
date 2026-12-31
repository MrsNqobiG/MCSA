import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { auditQueueCount, setAuditQueueGauge } from './metrics';

/**
 * AD1 (resilience addendum v1.1): when the audit store cannot be written, the event is buffered
 * DURABLY here — an append-only JSONL file on the server's own disk, no dependency — and replayed
 * in order once the store recovers. The chain orders entries by insertion, so the event's original
 * time travels in its metadata (`originalAt`, `replayed: true`). The queue holds exactly what the
 * audit log holds (actor, event type, ids/reasons, time) and nothing else. The man's path never
 * waits on any of this: enqueue is one synchronous append; replay runs on a timer.
 *
 * F156: more than one server process may share the file. Entries are only ever ADDED to the queue file. A replay first
 * renames it to `.draining` and works from there, so nothing added meanwhile is in its way; one replay runs at a time
 * across processes (a lock in the audit database); and each entry carries a `queueId`, so one that was written just
 * before a server stopped is not written again.
 *
 * Boundary [LOCKED, block AD]: this file changes no threshold, hides nothing, decides nothing about
 * a person. It only ever makes the record more complete.
 */
export type QueuedEvent = { at: string; actor: string; eventType: string; meta: Record<string, unknown>; queueId?: string };

const QUEUE_PATH = () => process.env.AUDIT_QUEUE_PATH ?? path.join(process.cwd(), 'data', 'audit-queue.jsonl');
const DRAINING_PATH = () => QUEUE_PATH() + '.draining';
const DAMAGED_PATH = () => QUEUE_PATH() + '.damaged';

function linesOf(p: string): string[] {
  try {
    return fs.readFileSync(p, 'utf8').split('\n').filter((l) => l.trim());
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw e;
  }
}
/** Null for a line that is not a whole entry: the disk filled up, or the server stopped, half-way through it. */
function parse(line: string): QueuedEvent | null {
  try {
    const e = JSON.parse(line) as QueuedEvent | null;
    return e && typeof e.actor === 'string' && typeof e.eventType === 'string' && Number.isFinite(Date.parse(e.at)) ? e : null;
  } catch {
    return null;
  }
}
/** Take the first `n` lines off the file being replayed. It is read again here, with no wait before the write (L764). */
function takeOff(n: number): void {
  const p = DRAINING_PATH();
  const rest = linesOf(p).slice(n);
  if (!rest.length) { fs.rmSync(p, { force: true }); return; }
  fs.writeFileSync(p + '.tmp', rest.join('\n') + '\n');
  fs.renameSync(p + '.tmp', p); // atomic replace: a crash mid-write never truncates the queue
}
/** Keep an entry that can never be written for a person to look at, and count it lost so the monitor alerts. */
function setAside(line: string, why: 'damaged' | 'refused'): void {
  fs.appendFileSync(DAMAGED_PATH(), line + '\n');
  auditQueueCount('lost');
  log.error('audit_queue_entry_set_aside', { kind: why }); // never the entry
}

/** Append one event. Returns false (and counts a LOST event) only if the disk itself refused. */
export function enqueueAuditEvent(actor: string, eventType: string, meta: Record<string, unknown>, at = new Date()): boolean {
  try {
    const p = QUEUE_PATH();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    // the line break in front keeps a half-written line before it from swallowing this entry too
    fs.appendFileSync(p, '\n' + JSON.stringify({ at: at.toISOString(), actor, eventType, meta, queueId: randomUUID() } satisfies QueuedEvent) + '\n');
    auditQueueCount('buffered');
    return true;
  } catch {
    auditQueueCount('lost'); // the disk failed too
    log.error('audit_queue_write_failed', { eventType });
    return false;
  }
}

export function queueStats(): { depth: number; oldestAgeSeconds: number } {
  try {
    const lines = [...linesOf(DRAINING_PATH()), ...linesOf(QUEUE_PATH())];
    const oldest = lines.map(parse).find(Boolean);
    return { depth: lines.length, oldestAgeSeconds: oldest ? Math.max(0, Math.round((Date.now() - Date.parse(oldest.at)) / 1000)) : 0 };
  } catch {
    // The file is there and cannot be read. "0 waiting" would hide it, so it reads as one entry, a year old: the alert fires.
    log.error('audit_queue_unreadable', {});
    return { depth: 1, oldestAgeSeconds: 31_536_000 };
  }
}
setAuditQueueGauge(queueStats);

const LOCK = `hashtext('audit.queue.drain')`;
let draining = false;
/** Replay in order. Stops at the first failure (the store is still down) and keeps the rest — order is never broken. */
export async function drainAuditQueue(): Promise<{ replayed: number; failed: number; remaining: number }> {
  const waiting = queueStats().depth;
  if (draining || !waiting || !storeConfigured('audit')) return { replayed: 0, failed: 0, remaining: waiting };
  draining = true;
  let client: PoolClient | undefined;
  let replayed = 0, failed = 0;
  try {
    try {
      client = await getPool('audit').connect();
      const got = (await client.query(`SELECT pg_try_advisory_lock(${LOCK}) AS got`)).rows[0].got as boolean;
      if (!got) return { replayed, failed, remaining: queueStats().depth }; // another process is replaying
    } catch {
      return { replayed, failed: 1, remaining: queueStats().depth };
    }
    // What an earlier replay left goes first; only then is the queue file itself taken.
    if (!fs.existsSync(DRAINING_PATH())) {
      if (!fs.existsSync(QUEUE_PATH())) return { replayed, failed, remaining: 0 };
      fs.renameSync(QUEUE_PATH(), DRAINING_PATH());
    }
    const lines = linesOf(DRAINING_PATH());
    let done = 0;
    try {
      const events = lines.map(parse);
      const written = await alreadyWritten(client, events);
      for (const [i, e] of events.entries()) {
        if (!e) setAside(lines[i], 'damaged');
        else if (!e.queueId || !written.has(e.queueId)) {
          try {
            await client.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [
              e.actor, e.eventType, JSON.stringify({ ...e.meta, originalAt: e.at, replayed: true, ...(e.queueId ? { queueId: e.queueId } : {}) })
            ]);
            replayed++;
            auditQueueCount('replayed');
          } catch (err) {
            // class 22: the store read this entry and will never take it, so waiting would hold up every one behind it
            if (!String((err as { code?: string }).code ?? '').startsWith('22')) throw err;
            setAside(lines[i], 'refused');
          }
        }
        done++;
      }
    } catch {
      failed = 1;
    }
    if (done) takeOff(done);
    return { replayed, failed, remaining: queueStats().depth };
  } finally {
    draining = false;
    // Closing the connection also gives the lock back, whatever state the connection is in.
    client?.release(true);
  }
}

/** Which of these entries are in the log already: a server stopped between writing them and taking them off the file. */
async function alreadyWritten(client: PoolClient, events: (QueuedEvent | null)[]): Promise<Set<string>> {
  const own = events.filter((e): e is QueuedEvent & { queueId: string } => Boolean(e?.queueId));
  if (!own.length) return new Set();
  const oldest = own.reduce((a, e) => Math.min(a, Date.parse(e.at)), Infinity);
  // from a day before the oldest: the index on `at` keeps this short, and the two clocks may differ
  const { rows } = await client.query(`SELECT meta->>'queueId' AS id FROM audit.log WHERE at >= $1 AND meta->>'queueId' = ANY($2)`, [
    new Date(oldest - 86_400_000), own.map((e) => e.queueId)
  ]);
  return new Set(rows.map((r) => r.id as string));
}
