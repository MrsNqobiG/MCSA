import fs from 'node:fs';
import path from 'node:path';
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
 * Boundary [LOCKED, block AD]: this file changes no threshold, hides nothing, decides nothing about
 * a person. It only ever makes the record more complete.
 */
export type QueuedEvent = { at: string; actor: string; eventType: string; meta: Record<string, unknown> };

const QUEUE_PATH = () => process.env.AUDIT_QUEUE_PATH ?? path.join(process.cwd(), 'data', 'audit-queue.jsonl');

function readAll(): QueuedEvent[] {
  const p = QUEUE_PATH();
  if (!fs.existsSync(p)) return [];
  const out: QueuedEvent[] = [];
  let bad = 0;
  // L380 gate (CORR-5): one damaged line (a crash mid-append) must never stop every later drain: it is set aside ONCE (to
  // a .bad file beside the queue, kept for a person to look at), counted as lost, and the queue is rewritten without it
  for (const l of (fs.readFileSync(p, 'utf8') as string).split('\n').filter((x: string) => x.trim())) {
    try { out.push(JSON.parse(l) as QueuedEvent); }
    catch {
      bad++;
      try { fs.appendFileSync(p.replace(/\.jsonl$/, '') + '.bad.jsonl', l + '\n'); } catch { /* the disk failed too */ }
      auditQueueCount('lost'); log.error('audit_queue_bad_line', {});
    }
  }
  if (bad) writeAll(out);
  return out;
}
function writeAll(events: QueuedEvent[]): void {
  const p = QUEUE_PATH();
  if (!events.length) { if (fs.existsSync(p)) fs.unlinkSync(p); return; }
  const tmp = p + '.tmp';
  fs.writeFileSync(tmp, events.map((e) => JSON.stringify(e)).join('\n') + '\n');
  fs.renameSync(tmp, p); // atomic replace: a crash mid-write never truncates the queue
}

/** Append one event. Returns false (and counts a LOST event) only if the disk itself refused. */
export function enqueueAuditEvent(actor: string, eventType: string, meta: Record<string, unknown>, at = new Date()): boolean {
  try {
    const p = QUEUE_PATH();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.appendFileSync(p, JSON.stringify({ at: at.toISOString(), actor, eventType, meta } satisfies QueuedEvent) + '\n');
    auditQueueCount('buffered');
    return true;
  } catch {
    auditQueueCount('lost'); // the only way an audit event is lost now: the disk failed too
    log.error('audit_queue_write_failed', { eventType });
    return false;
  }
}

export function queueStats(): { depth: number; oldestAgeSeconds: number } {
  try {
    const events = readAll();
    const oldest = events.length ? Math.max(0, (Date.now() - Date.parse(events[0].at)) / 1000) : 0;
    return { depth: events.length, oldestAgeSeconds: Math.round(oldest) };
  } catch {
    return { depth: 0, oldestAgeSeconds: 0 };
  }
}
setAuditQueueGauge(queueStats);

let draining = false;
/** Replay in order. Stops at the first failure (the store is still down) and keeps the rest — order is never broken. */
export async function drainAuditQueue(): Promise<{ replayed: number; failed: number; remaining: number }> {
  if (draining || !storeConfigured('audit')) return { replayed: 0, failed: 0, remaining: queueStats().depth };
  draining = true;
  try {
    const events = readAll();
    let replayed = 0, failed = 0;
    for (const e of events) {
      try {
        await getPool('audit').query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [
          e.actor, e.eventType, JSON.stringify({ ...e.meta, originalAt: e.at, replayed: true })
        ]);
        replayed++;
        auditQueueCount('replayed');
        // L380 gate (CORR-4): write back as it goes, so a stop mid-drain replays at most 25 events, never the whole queue
        if (replayed % 25 === 0) { writeAll(readAll().slice(25)); }
      } catch {
        failed = 1;
        break;
      }
    }
    // L378 (gate CR-1): re-read before writing back, so an event buffered WHILE this drain ran (a failed write elsewhere)
    // is kept; only the replayed lines, which are the first ones of the file, are removed
    if (replayed % 25) writeAll(readAll().slice(replayed % 25));
    return { replayed, failed, remaining: Math.max(0, queueStats().depth) };
  } finally {
    draining = false;
  }
}
