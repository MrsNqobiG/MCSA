/**
 * L313 — the expert's live banner: how a server process learns the queue has a request waiting.
 *
 * NOT Postgres NOTIFY. Its channels are database-wide and any store's credential can LISTEN (every store connects to
 * the same database), so even an empty notice would tell the analytics, channel or operational role the exact moment
 * of every crisis ticket: a breach of the store separation (CLAUDE.md §2). Review of 20 Nov; never reintroduce it
 * (tests/unit/no-db-notify.test.ts fails if `pg_notify` or `LISTEN` appears in src).
 *
 * Instead: while at least one expert stream is open in THIS process, one timer (WATCH_MS, unref'd, never overlapping)
 * reads who waits once through the clinical credential and hands it to every open stream, which compares it
 * with its own. The man's path is untouched: nothing here runs on, or is called from, raising a ticket. With no stream
 * open, no timer runs and no query is made. The browser never polls (§9): this is the server reading its own store,
 * like the sweep and the alert outbox beside it in hooks.server.ts.
 *
 * L970: what counts is WHICH requests wait, not how many or how new. A request saved a moment late, or in the same
 * millisecond as the newest, does not look newer; with another claimed before the next check the number stayed the same
 * too, and the banner said nothing until the page was loaded again. So:
 *  - each stream keeps the SET it last saw (id + when that one entered the queue) and speaks when one is there that was
 *    not. The sets stay in this process: never in an event, a page or a log.
 *  - between the page's list and the stream's first event only the MARK can be compared, and only short values may leave:
 *      open    = how many tickets wait for someone to claim them (open, broadcast, fallback);
 *      latest  = the newest time one of them ENTERED the queue: COALESCE(round_started_at, created_at). round_started_at
 *                is set only when a claimed ticket returns (triage.ts), so a returned ticket counts as waiting again; a
 *                timeout round on a still-unclaimed ticket does not move it.
 *      entered = how many times a ticket has entered the queue, ever: each ticket once, and once more for each return
 *                (alert_round). It rises when a late one is saved, whatever its time. It can fall when an account is
 *                deleted with its tickets (rights.ts), so the other two are still compared.
 */
import type pg from 'pg';
import { getPool } from './db';

export const WATCH_MS = 5_000;
const OPEN = `status IN ('open','broadcast','fallback')`;
const SINCE = `COALESCE(round_started_at, created_at)`;
const MARK = `count(*) FILTER (WHERE ${OPEN})::int AS open, max(${SINCE}) FILTER (WHERE ${OPEN}) AS latest, (count(*) + COALESCE(sum(alert_round), 0))::int AS entered`;
const WAITING = `COALESCE(array_agg(id::text || ' ' || extract(epoch FROM ${SINCE})::text) FILTER (WHERE ${OPEN}), '{}') AS waiting`;

export type QueueMark = { open: number; latest: string | null; entered: number };
/** Who waits, for this process only. */
export type Waiting = ReadonlySet<string>;
type Q = Pick<pg.PoolClient, 'query'>;
const asMark = (r: { open: number; latest: Date | null; entered: number }): QueueMark => ({ open: r.open, latest: r.latest ? r.latest.toISOString() : null, entered: r.entered });

/** The queue's mark, on whatever connection the caller holds (the /expert load passes its snapshot's client). */
export async function queueMark(q: Q = getPool('clinical')): Promise<QueueMark> {
  return asMark((await q.query(`SELECT ${MARK} FROM clinical.crisis_tickets`)).rows[0]);
}

/** A stream's start: the mark for its first event and the set it compares with from then on, from one statement. */
export async function queueStart(): Promise<{ mark: QueueMark; waiting: Waiting }> {
  const r = (await getPool('clinical').query(`SELECT ${MARK}, ${WAITING} FROM clinical.crisis_tickets`)).rows[0];
  return { mark: asMark(r), waiting: new Set(r.waiting as string[]) };
}

/** Has a request started waiting since the page's mark? ExpertLiveBanner.svelte uses the same rule. */
export function arrived(before: QueueMark, now: QueueMark): boolean {
  if (now.open > before.open || (now.open > 0 && now.entered > before.entered)) return true;
  return !!now.latest && (!before.latest || Date.parse(now.latest) > Date.parse(before.latest));
}

/** Does one wait now that did not wait before? A ticket that came back has a new time, so it is one of them. */
export function someoneNew(before: Waiting, now: Waiting): boolean {
  for (const one of now) if (!before.has(one)) return true;
  return false;
}

type Watcher = (waiting: Waiting) => void;
const watchers = new Set<Watcher>();
let timer: ReturnType<typeof setInterval> | null = null;
let ticking = false;
let queriesRun = 0;

/** One tick: read who waits once and hand it to every watcher. A failed read sends nothing (the pages' watchdogs notice). */
export async function watchTick(): Promise<void> {
  if (ticking || watchers.size === 0) return;
  ticking = true;
  try {
    queriesRun++;
    const waiting: Waiting = new Set((await getPool('clinical').query(`SELECT ${WAITING} FROM clinical.crisis_tickets WHERE ${OPEN}`)).rows[0].waiting as string[]);
    for (const w of [...watchers]) {
      try { w(waiting); } catch { /* one stream never stops another */ }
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

/** For tests and health: how many streams watch, and how many queries the tick has made. */
export const watcherCount = () => watchers.size;
export const _watchQueries = () => queriesRun;
export const _timerRunning = () => timer !== null;
