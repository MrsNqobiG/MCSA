import { endPools } from './db';
import { endLimiterPools } from './ratelimit';
import { log } from './log';

/**
 * L927 (backend audit gap 3): graceful shutdown of the background work. adapter-node drains HTTP on SIGTERM/SIGINT
 * (up to SHUTDOWN_TIMEOUT seconds) and then emits 'sveltekit:shutdown'. Then: no new background tick starts, the ticks
 * already running finish (a sweep or a Tier-1 outbox round is not cut between statements by this process; each runs in
 * its own transaction, so even a hard kill leaves no half-applied change), and every pool closes so the process exits
 * at once instead of waiting for idle connections to time out. The audit queue is on disk (audit-queue.ts) and replays
 * on the next start, so nothing buffered is lost.
 */
const timers: ReturnType<typeof setInterval>[] = [];
const inflight = new Set<Promise<unknown>>();
let stopping = false;
export const SHUTDOWN_TICK_WAIT_MS = 8_000;

/** Runs `job` every `ms` (unref'd: the HTTP server alone keeps the process alive), unless shutdown has begun. */
export function every(ms: number, job: () => Promise<unknown>) {
  timers.push(setInterval(() => {
    if (stopping) return;
    const p: Promise<unknown> = job().finally(() => inflight.delete(p));
    inflight.add(p);
  }, ms).unref());
}

export async function shutdownBackground(reason: string) {
  if (stopping) return;
  stopping = true;
  const t0 = Date.now();
  for (const t of timers) clearInterval(t);
  const waiting = inflight.size;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([Promise.allSettled([...inflight]), new Promise((r) => { timer = setTimeout(r, SHUTDOWN_TICK_WAIT_MS); })]);
  clearTimeout(timer);
  await Promise.allSettled([endPools(), endLimiterPools()]);
  log.info('shutdown_complete', { reason, count: waiting, ms: Date.now() - t0 });
}

// adapter-node's own event after the HTTP server has closed (a custom event name, so the cast)
process.once('sveltekit:shutdown' as 'beforeExit', (reason: unknown) => { void shutdownBackground(String(reason)); });

/** For tests: is shutdown under way, and how many ticks are running. */
export const _backgroundState = () => ({ stopping, timers: timers.length, inflight: inflight.size });
