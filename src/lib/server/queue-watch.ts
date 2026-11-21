/**
 * L313 — the expert's live banner: how a server process learns the queue has a request waiting.
 *
 * NOT Postgres NOTIFY. Its channels are database-wide and any store's credential can LISTEN (every store connects to
 * the same database), so even an empty notice would tell the analytics, channel or operational role the exact moment
 * of every crisis ticket: a breach of the store separation (CLAUDE.md §2). Review of 20 Nov; never reintroduce it
 * (tests/unit/no-db-notify.test.ts fails if `pg_notify` or `LISTEN` appears in src).
 *
 * Instead: while at least one expert stream is open in THIS process, one timer (WATCH_MS, unref'd, never overlapping)
 * reads the queue's MARK once through the clinical credential and hands it to every open stream, which compares it
 * with its own. The man's path is untouched: nothing here runs on, or is called from, raising a ticket. With no stream
 * open, no timer runs and no query is made. The browser never polls (§9): this is the server reading its own store,
 * like the sweep and the alert outbox beside it in hooks.server.ts.
 *
 * The MARK is one definition, used by the /expert load (the page's baseline), the stream's first event and this tick:
 *   open   = how many tickets wait for someone to claim them (open, broadcast, fallback);
 *   latest = the newest time one of them ENTERED the queue: COALESCE(round_started_at, created_at). round_started_at
 *            is set only when a claimed ticket's lease lapses and it returns (triage.ts sweep), so a returned ticket
 *            counts as waiting again; a timeout round on a still-unclaimed ticket does not move it.
 */
import type pg from 'pg';
import { getPool } from './db';

export const WATCH_MS = 5_000;
const OPEN = `status IN ('open','broadcast','fallback')`;

export type QueueMark = { open: number; latest: string | null };
type Q = Pick<pg.PoolClient, 'query'>;

/** The queue's mark, on whatever connection the caller holds (the /expert load passes its snapshot's client). */
export async function queueMark(q: Q = getPool('clinical')): Promise<QueueMark> {
  const r = (await q.query(
    `SELECT count(*)::int AS open, max(COALESCE(round_started_at, created_at)) AS latest FROM clinical.crisis_tickets WHERE ${OPEN}`
  )).rows[0];
  return { open: r?.open ?? 0, latest: r?.latest ? new Date(r.latest).toISOString() : null };
}

/** Has a request started waiting since `before`? More waiting than before, or a later entry time. */
export function arrived(before: QueueMark, now: QueueMark): boolean {
  if (now.open > before.open) return true;
  if (now.latest && (!before.latest || Date.parse(now.latest) > Date.parse(before.latest))) return true;
  return false;
}

type Watcher = (mark: QueueMark) => void;
const watchers = new Set<Watcher>();
let timer: ReturnType<typeof setInterval> | null = null;
let ticking = false;
let queriesRun = 0;

/** One tick: read the mark once and hand it to every watcher. A failed read sends nothing (the pages' watchdogs notice). */
export async function watchTick(): Promise<void> {
  if (ticking || watchers.size === 0) return;
  ticking = true;
  try {
    queriesRun++;
    const mark = await queueMark();
    for (const w of [...watchers]) {
      try { w(mark); } catch { /* one stream never stops another */ }
    }
  } catch {
    /* the store did not answer: no pings go out, so each page shows "paused" after its watchdog */
  } finally {
    ticking = false;
  }
}

/** Watch the queue from this process; the returned function stops watching. The timer runs only while someone watches. */
export function watchQueue(w: Watcher): () => void {
  watchers.add(w);
  if (!timer) { timer = setInterval(() => { void watchTick(); }, WATCH_MS); timer.unref?.(); }
  return () => {
    watchers.delete(w);
    if (!watchers.size && timer) { clearInterval(timer); timer = null; }
  };
}

/** For tests and health: how many streams watch, and how many mark queries the tick has made. */
export const watcherCount = () => watchers.size;
export const _watchQueries = () => queriesRun;
export const _timerRunning = () => timer !== null;
