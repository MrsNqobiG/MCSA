import { closePools } from './db';
import { log } from './log';

/**
 * F42 — a clean stop. On SIGTERM or SIGINT the server starts no new background work, lets what is already running finish
 * (above all an alert on its way to a professional), ends the live streams, closes the database pools and exits.
 * It never waits longer than STOP_WITHIN_MS. An alert cut off there is not lost: its row is only marked sent when the
 * whole delivery commits, so the next server sends it (perhaps a second time, never zero times).
 * STOP_WITHIN_MS covers one slow push (5 s, config sendTimeoutMs) plus one slow query (8 s, db.ts). The host must allow at
 * least this long before it kills the process: docs/DEPLOY.md.
 * adapter-node closes the web server itself on the same signal and says 'sveltekit:shutdown' when the last request is done.
 */
const STOP_WITHIN_MS = 15_000;
const timers = new Set<ReturnType<typeof setInterval>>();
const running = new Set<Promise<unknown>>();
const onStop = new Set<() => void>();
let stopping = false;
let installed = false;

/** A long job looks here between its steps. */
export const isStopping = (): boolean => stopping;

/** Run one background job unless the server is stopping, and remember it until it ends. The job handles its own errors. */
export function background(job: () => Promise<unknown>): void {
  if (!stopping) void finishing(job());
}
/** Work a request has already started: always let it finish, even one begun while stopping. */
export function finishing<T>(work: Promise<T>): Promise<T> {
  const p: Promise<unknown> = work.catch(() => {}).finally(() => running.delete(p));
  running.add(p);
  return work;
}
/** A man's answer waits for this work at most `ms`; it still goes on to its end after that. For the lines in the audit log: that store may be slow while his own words are safely stored (L942). */
export async function waitAtMost(work: Promise<unknown>, ms = 1500): Promise<void> {
  let t: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([finishing(Promise.resolve(work)).catch(() => {}), new Promise<void>((r) => { t = setTimeout(r, ms); })]);
  clearTimeout(t);
}

/** Everything running, and whatever it starts, has ended. The stop waits on this; so do tests, instead of guessing a time (L788). */
export async function workDone(): Promise<void> {
  while (running.size) await Promise.all(running);
}
/** The same, on a timer. L46: unref'd, so a timer alone never keeps the process alive. */
export function every(ms: number, job: () => Promise<unknown>): void {
  const t = setInterval(() => background(job), ms);
  t.unref();
  timers.add(t);
}
/** Something open that would hold the web server, ended as soon as the stop begins. */
export function whenStopping(end: () => void): void { onStop.add(end); }

/** At the server's start; a second call does nothing. Not in `vite dev`, which never says its web server closed. */
export function stopCleanly(): void {
  if (installed || import.meta.env.DEV) return;
  installed = true;
  const webServerClosed = new Promise<void>((r) => { process.once('sveltekit:shutdown' as never, (() => r()) as never); });
  const stop = () => {
    if (stopping) process.exit(1); // asked twice: at once
    stopping = true;
    for (const t of timers) clearInterval(t);
    for (const end of onStop) end();
    setTimeout(() => { log.error('shutdown_cut_off', { count: running.size }); process.exit(1); }, STOP_WITHIN_MS).unref();
    void (async () => {
      await webServerClosed; // first: a last request may still start a job or need the database
      await workDone();
      await closePools();
      process.exit(0);
    })();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
