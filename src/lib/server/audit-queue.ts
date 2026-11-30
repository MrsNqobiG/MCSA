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
 * The man's path never waits on any of this: enqueue is one synchronous append (it never reads a queue
 * file); replay runs on a timer.
 *
 * L395/L398 (full gates on L390 and L395):
 *   · each event carries a random `qid` (a line from before L395 gets the sha256 of its own text); a replay whose id is
 *     already in the log is not written again (partial index, migration 0040). Tested with a SIMULATED stop (an insert
 *     that never returns, then a second module instance), not a killed process;
 *   · progress is a small cursor file beside each queue file (lines done), written after every insert; a queue file is
 *     compacted once per pass (cursor reset first, so a stop in between only replays lines the id check skips). If the
 *     cursor or a compaction cannot be written, the drain stops, says so, and the gauge is recounted from the files;
 *   · depth and oldest age are kept in memory, seeded from the files by the gauge or the drain, never by an enqueue;
 *   · every append starts with a newline, so a line torn by a crash can never swallow the next one;
 *   · a damaged line is set aside as its time, length and sha256 only (its content is not kept), counted lost once;
 *   · two segments: `main` (every audit event that failed, crisis events included) and `overflow` (refused staff-page
 *     tries only). The drain empties main first and goes back to main every OVERFLOW_BATCH overflow lines, so a crisis
 *     event never waits behind the refusals; only main can page the on-call (monitor: audit_queue_stalled);
 *   · operator 30 Nov ("have our cake and eat it"): an overflow append happens only while the overflow file is under
 *     OVERFLOW_MAX_BYTES AND the disk keeps DISK_RESERVE_BYTES free. Past either, the caller COUNTS the refusal
 *     instead (staff-gate.ts folds it into that account's hourly count), so the crisis record always has room and no
 *     refusal goes uncounted. Main is never refused for space here (only the disk itself can refuse it);
 *   · operator 30 Nov ("make it safe"): one writer per file. The first process takes the plain file names (an owner
 *     file holding its pid); any other live process on the same disk uses its own `.p<pid>` files, and the owner adopts
 *     the files of a process that is gone.
 *
 * Boundary [LOCKED, block AD]: this file changes no threshold, hides nothing, decides nothing about
 * a person. It only ever makes the record more complete.
 */
export type QueuedEvent = { at: string; actor: string; eventType: string; meta: Record<string, unknown>; qid?: string };
export type Segment = 'main' | 'overflow';
const SEGMENTS: Segment[] = ['main', 'overflow'];
let overflowMaxBytes = 50 * 1024 * 1024;
export const OVERFLOW_MAX_BYTES = (): number => overflowMaxBytes;
/** Tests only: a smaller overflow budget. */
export function _setOverflowBudget(bytes: number): void { overflowMaxBytes = bytes; }
export const DISK_RESERVE_BYTES = 200 * 1024 * 1024;
export const OVERFLOW_BATCH = 100;

const BASE = () => process.env.AUDIT_QUEUE_PATH ?? path.join(process.cwd(), 'data', 'audit-queue.jsonl');
const stem = () => BASE().replace(/\.jsonl$/, '');
const alive = (pid: number) => { if (pid === process.pid) return true; try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };

let owner: boolean | null = null;
/** True when this process owns the plain file names. Decided once, by an exclusive create of the owner file. */
function isOwner(): boolean {
  if (owner !== null) return owner;
  const f = stem() + '.owner';
  try { fs.mkdirSync(path.dirname(f), { recursive: true }); } catch { /* the append will report it */ }
  for (let i = 0; i < 2; i++) {
    try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); return (owner = true); }
    catch {
      let pid = NaN;
      try { pid = Number((fs.readFileSync(f, 'utf8') as string).trim()); } catch { /* unreadable: treat as gone */ }
      if (Number.isInteger(pid) && alive(pid)) return (owner = pid === process.pid);
      try { fs.unlinkSync(f); } catch { /* raced: try again */ }
    }
  }
  return (owner = false); // could not decide: use this process's own files, which is always safe
}
const fileOf = (s: Segment, pid: number | null = isOwner() ? null : process.pid) =>
  stem() + (pid === null ? '' : `.p${pid}`) + (s === 'main' ? '' : '.overflow') + '.jsonl';
const cursorOf = (file: string) => file + '.cursor';
const badOf = () => stem() + '.bad.jsonl';

function readLines(file: string): string[] {
  if (!fs.existsSync(file)) return [];
  return (fs.readFileSync(file, 'utf8') as string).split('\n').filter((x: string) => x.trim());
}
function readCursor(file: string): number {
  try { const n = Number((fs.readFileSync(cursorOf(file), 'utf8') as string).trim()); return Number.isInteger(n) && n > 0 ? n : 0; }
  catch { return 0; }
}
function writeCursor(file: string, n: number): void {
  const c = cursorOf(file);
  if (n === 0) { if (fs.existsSync(c)) fs.unlinkSync(c); return; }
  fs.writeFileSync(c + '.tmp', String(n));
  fs.renameSync(c + '.tmp', c);
}
function parse(line: string): QueuedEvent | null {
  try { const e = JSON.parse(line) as QueuedEvent; return e && typeof e.eventType === 'string' ? e : null; } catch { return null; }
}
const sha = (t: string) => createHash('sha256').update(t).digest('hex');
/** The replay id: the event's own qid, or for a line queued before L395 the sha256 of its text (L398 gate). */
const replayId = (e: QueuedEvent, line: string) => e.qid ?? 'sha256:' + sha(line);
function setAside(line: string): void {
  const digest = sha(line);
  try {
    if (fs.existsSync(badOf()) && (fs.readFileSync(badOf(), 'utf8') as string).includes(digest)) return; // already set aside and counted
    fs.appendFileSync(badOf(), '\n' + JSON.stringify({ at: new Date().toISOString(), bytes: Buffer.byteLength(line), sha256: digest }) + '\n');
  } catch { /* the disk failed too; still counted below */ }
  auditQueueCount('lost'); log.error('audit_queue_bad_line', {});
}

/** In-memory gauge per segment (this process's own files): depth and the oldest waiting event's time. */
type Gauge = { depth: number; oldest: number | null };
let gauge: Record<Segment, Gauge> | null = null;
function seed(): Record<Segment, Gauge> {
  if (gauge) return gauge;
  const g = { main: { depth: 0, oldest: null }, overflow: { depth: 0, oldest: null } } as Record<Segment, Gauge>;
  for (const s of SEGMENTS) {
    try {
      const f = fileOf(s);
      const rest = readLines(f).slice(readCursor(f));
      g[s].depth = rest.length;
      const first = rest.map(parse).find(Boolean);
      g[s].oldest = first ? Date.parse(first.at) : null;
    } catch { /* unreadable: reported as 0; the drain logs it */ }
  }
  return (gauge = g);
}

/** Room for a refusal in the overflow file: under its budget AND the disk keeps its reserve (operator 30 Nov). */
export function overflowHasRoom(): boolean {
  try {
    const f = fileOf('overflow');
    const size = fs.existsSync(f) ? fs.statSync(f).size : 0;
    if (size >= overflowMaxBytes) return false;
    const st = fs.statfsSync(path.dirname(f));
    return st.bavail * st.bsize >= DISK_RESERVE_BYTES;
  } catch { return false; }
}

/**
 * Append one event. Returns false only when it was NOT written: for `main`, the disk itself refused (counted LOST); for
 * `overflow`, there was no room (counted `folded`: the caller counts the refusal instead) or the disk refused.
 */
export function enqueueAuditEvent(actor: string, eventType: string, meta: Record<string, unknown>, at = new Date(), segment: Segment = 'main'): boolean {
  if (segment === 'overflow' && !overflowHasRoom()) { auditQueueCount('folded'); return false; }
  try {
    const f = fileOf(segment);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.appendFileSync(f, '\n' + JSON.stringify({ at: at.toISOString(), actor, eventType, meta, qid: randomUUID() } satisfies QueuedEvent) + '\n');
    if (gauge) { gauge[segment].depth++; if (gauge[segment].oldest === null) gauge[segment].oldest = at.getTime(); } // never seeds here
    auditQueueCount(segment === 'main' ? 'buffered' : 'overflow');
    return true;
  } catch {
    if (segment === 'main') auditQueueCount('lost'); // the only way an audit event is lost now: the disk failed too
    else auditQueueCount('folded');
    log.error('audit_queue_write_failed', { eventType });
    return false;
  }
}

const age = (t: number | null) => (t === null ? 0 : Math.round(Math.max(0, (Date.now() - t) / 1000)));
/** Main (crisis side) and overflow (refusals) separately. Reads the files once, to seed; never again per scrape. */
export function queueStats(): { depth: number; oldestAgeSeconds: number; overflowDepth: number; overflowOldestAgeSeconds: number } {
  const g = seed();
  return { depth: g.main.depth, oldestAgeSeconds: age(g.main.oldest), overflowDepth: g.overflow.depth, overflowOldestAgeSeconds: age(g.overflow.oldest) };
}
setAuditQueueGauge(queueStats);

/** Compact a file: drop the lines the cursor says are done; returns what is left. Cursor reset FIRST. */
function compact(file: string, done: number): string[] {
  const rest = readLines(file).slice(done); // re-read: an event appended while the drain ran is kept
  if (!done) return rest;
  writeCursor(file, 0);
  if (!rest.length) { if (fs.existsSync(file)) fs.unlinkSync(file); return rest; }
  fs.writeFileSync(file + '.tmp', rest.join('\n') + '\n');
  fs.renameSync(file + '.tmp', file); // atomic replace: a crash mid-write never truncates the queue
  return rest;
}

type Pass = { done: number; replayed: number; failed: boolean; checkpointFailed: boolean };
/** Replay lines [from, to) of an already-read file, in order; stops at the first failed insert. */
async function replayLines(file: string, all: string[], from: number, to: number, onLine: () => void): Promise<Pass> {
  let done = from, replayed = 0, failed = false, checkpointFailed = false;
  while (done < to) {
    const line = all[done];
    const e = parse(line);
    if (e) {
      try {
        const pool = getPool('audit');
        const id = replayId(e, line);
        const seen = (await pool.query(`SELECT 1 FROM audit.log WHERE meta ? 'qid' AND meta->>'qid' = $1 LIMIT 1`, [id])).rows.length > 0;
        if (!seen) {
          await pool.query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [
            e.actor, e.eventType, JSON.stringify({ ...e.meta, originalAt: e.at, replayed: true, qid: id })
          ]);
          replayed++;
          auditQueueCount('replayed');
        }
      } catch { failed = true; break; }
    } else setAside(line);
    done++;
    onLine();
    try { writeCursor(file, done); }
    catch { checkpointFailed = true; log.error('audit_queue_cursor_failed', {}); break; }
  }
  return { done, replayed, failed, checkpointFailed };
}

/** Files of processes that are gone (the owner adopts them): `<stem>.p<pid>[.overflow].jsonl`. */
function orphanFiles(s: Segment): string[] {
  if (!isOwner()) return [];
  const dir = path.dirname(BASE());
  const base = path.basename(stem());
  let names: string[] = [];
  try { names = fs.readdirSync(dir); } catch { return []; }
  const re = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.p(\\d+)${s === 'main' ? '' : '\\.overflow'}\\.jsonl$`);
  return names.map((n) => [n, n.match(re)] as const).filter(([, m]) => m && !alive(Number(m[1]))).map(([n]) => path.join(dir, n));
}

let draining = false;
/**
 * Replay in order. Main first, always: the overflow file is read ONCE per drain and replayed OVERFLOW_BATCH lines at a
 * time; after each batch, if anything arrived in main, main is replayed before the next batch. Each file is compacted
 * once per drain (never per batch: that would be quadratic again). Stops at the first failure and keeps the rest.
 */
export async function drainAuditQueue(): Promise<{ replayed: number; failed: number; remaining: number; checkpointFailed?: boolean }> {
  if (draining || !storeConfigured('audit')) return { replayed: 0, failed: 0, remaining: queueStats().depth };
  draining = true;
  const g = seed();
  let replayed = 0, failed = false, checkpointFailed = false;
  const tally = (r: Pass) => { replayed += r.replayed; failed ||= r.failed; checkpointFailed ||= r.checkpointFailed; };
  const settle = (file: string, done: number, s: Segment | null) => {
    let left: string[] = [];
    if (!checkpointFailed) {
      try { left = compact(file, done); }
      catch { checkpointFailed = true; log.error('audit_queue_compact_failed', {}); return; }
    } else return;
    if (s) { const next = left.map(parse).find(Boolean); g[s].oldest = next ? Date.parse(next.at) : null; g[s].depth = left.length; }
  };
  /** One whole file (main, or an adopted one). */
  const whole = async (file: string, s: Segment | null) => {
    const all = readLines(file);
    const from = Math.min(readCursor(file), all.length);
    const r = await replayLines(file, all, from, all.length, () => { if (s) g[s].depth = Math.max(0, g[s].depth - 1); });
    tally(r);
    settle(file, r.done, s);
  };
  try {
    for (const f of orphanFiles('main')) { if (failed || checkpointFailed) break; await whole(f, null); }
    if (!failed && !checkpointFailed) await whole(fileOf('main'), 'main');
    if (!failed && !checkpointFailed) {
      const ov = fileOf('overflow');
      const all = readLines(ov);
      let done = Math.min(readCursor(ov), all.length);
      while (done < all.length && !failed && !checkpointFailed) {
        const r = await replayLines(ov, all, done, Math.min(all.length, done + OVERFLOW_BATCH), () => { g.overflow.depth = Math.max(0, g.overflow.depth - 1); });
        tally(r);
        done = r.done;
        if (!failed && !checkpointFailed && g.main.depth > 0) await whole(fileOf('main'), 'main'); // a crisis-side event arrived: it goes first
      }
      settle(ov, done, 'overflow');
    }
    if (!failed && !checkpointFailed) for (const f of orphanFiles('overflow')) { if (failed || checkpointFailed) break; await whole(f, null); }
    if (checkpointFailed) gauge = null; // recount from the files: the in-memory depth may be off after a failed write
    return { replayed, failed: failed ? 1 : 0, remaining: queueStats().depth, ...(checkpointFailed ? { checkpointFailed } : {}) };
  } finally {
    draining = false;
  }
}

/** Tests only: forget the in-memory gauge and ownership (as a restart would). */
export function _reseed(): void { gauge = null; owner = null; }
