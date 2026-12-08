import { endPools } from './db';
import { endLimiterPools } from './ratelimit';
import { log } from './log';

/**
 * L927 (backend audit gap 3): graceful shutdown of the background work. adapter-node drains HTTP on SIGTERM/SIGINT
 * (up to SHUTDOWN_TIMEOUT seconds) and then emits 'sveltekit:shutdown'. Then: no new background tick starts, the ticks
 * already running get up to SHUTDOWN_TICK_WAIT_MS to finish, and every pool closes (within SHUTDOWN_POOL_WAIT_MS, L927c)
 * so the process exits at once instead of waiting for idle connections to time out. Every tick — the timed ones (`every`) AND the Tier-1 "alert now" tick a
 * new crisis request starts (`track`, alert-outbox.ts requestTick) — is tracked, so none is cut by the pools closing.
 *
 * L927b (gate): what a HARD kill (past the platform's grace, or a crash) can still leave, stated plainly:
 *  - the Tier-1 outbox sends before it commits: an alert sent just before a kill is sent again by the next tick
 *    (at-least-once, alert-outbox.ts);
 *  - the timeout sweep commits the fallback, then writes its audit entries to the audit store: a kill between the two
 *    loses those entries (they never reached the on-disk queue); deletion purges also span two stores;
 *  - events already on the on-disk audit queue (audit-queue.ts) are replayed on the next start; writes not yet begun
 *    are not.
 * The help card and its numbers never depend on any of this (they are served without a database).
 */
const timers: ReturnType<typeof setInterval>[] = [];
const inflight = new Set<Promise<unknown>>();
let stopping = false;
export const SHUTDOWN_TICK_WAIT_MS = 8_000;
/** L927c (gate): pg-pool's end() waits for every CHECKED-OUT client, and a tick still running past its wait holds one,
 * so closing the pools gets its own bound; past it the process is told to exit (the database rolls back what that tick
 * had open). Stop budget: SHUTDOWN_TIMEOUT (drain) + SHUTDOWN_TICK_WAIT_MS + SHUTDOWN_POOL_WAIT_MS. */
export const SHUTDOWN_POOL_WAIT_MS = 2_000;

/** True once shutdown has begun: long-running ticks (the outbox send loop) stop starting new work. */
export const isStopping = () => stopping;

/** Runs `job` once now, tracked so shutdown waits for it; nothing starts once shutdown has begun. */
export function track(job: () => Promise<unknown>): void {
  if (stopping) return;
  const p: Promise<unknown> = job().catch(() => {}).finally(() => inflight.delete(p));
  inflight.add(p);
}

/** Runs `job` every `ms` (unref'd: the HTTP server alone keeps the process alive), unless shutdown has begun. */
export function every(ms: number, job: () => Promise<unknown>) {
  timers.push(setInterval(() => track(job), ms).unref());
}

/** @returns true when every pool closed in time; false when it had to give up (the caller then exits the process). */
export async function shutdownBackground(reason: string): Promise<boolean> {
  if (stopping) return true;
  stopping = true;
  const t0 = Date.now();
  for (const t of timers) clearInterval(t);
  const waiting = inflight.size;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([Promise.allSettled([...inflight]), new Promise((r) => { timer = setTimeout(r, SHUTDOWN_TICK_WAIT_MS); })]);
  clearTimeout(timer);
  let poolTimer: ReturnType<typeof setTimeout> | undefined;
  const closed = await Promise.race([
    Promise.allSettled([endPools(), endLimiterPools()]).then(() => true),
    new Promise<boolean>((r) => { poolTimer = setTimeout(() => r(false), SHUTDOWN_POOL_WAIT_MS); })
  ]);
  clearTimeout(poolTimer);
  if (!closed) log.error('shutdown_forced', { reason, count: inflight.size, ms: Date.now() - t0 });
  else log.info('shutdown_complete', { reason, count: waiting, ms: Date.now() - t0 });
  return closed;
}

// adapter-node's own event after the HTTP server has closed (a custom event name, so the cast)
// L927c: a tick that still holds a connection keeps the event loop alive; past the bounds the process exits on purpose
/** L928d: a forced exit (the pools would not close) exits 1, so the platform's log shows it was not a clean stop. */
export async function shutdownAndExit(reason: string, exit: (code: number) => void = (c) => process.exit(c)) {
  if (!(await shutdownBackground(reason))) exit(1);
}
process.once('sveltekit:shutdown' as 'beforeExit', (reason: unknown) => { void shutdownAndExit(String(reason)); });

/** For tests only: model shutdown having begun without closing the real pools. Refused in production: setting it
 * there would stop every background tick, the Tier-1 outbox included. */
export const _setStoppingForTest = (v: boolean) => {
  if (process.env.NODE_ENV === 'production') throw new Error('_setStoppingForTest is for tests only');
  stopping = v;
};
/** For tests: is shutdown under way, and how many ticks are running. */
export const _backgroundState = () => ({ stopping, timers: timers.length, inflight: inflight.size });
