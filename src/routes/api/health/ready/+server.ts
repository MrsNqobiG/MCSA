import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { probePool, storeConfigured } from '$lib/server/db';

/**
 * L926 (backend audit gap 2): READINESS — can this instance reach every store it is configured for? Each configured
 * store answers a real `SELECT 1` within READY_BUDGET_MS, or counts as down. 200 when all answer, 503 otherwise.
 * Booleans only (never a host, error text or timing per store).
 *
 * /api/health stays the LIVENESS check and the platform's health check, on purpose: it answers 200 while the process
 * runs, even with every store down, because the help card, the numbers and the ticket API's help pointer are served
 * without a database (CLAUDE.md §4–5: fail-open on the crisis path). Pointing the platform at THIS endpoint would let a
 * database outage take the instance — and /help with it — out of rotation. Use it for deploy smoke checks and monitors.
 * Under /api/health, so load shedding never touches it (src/lib/server/load-shed.js NEVER_SHED, prefix match).
 *
 * L926b (gate): unauthenticated and never shed, so it must not be a way to fill the crisis pools. Each store is probed on
 * its OWN one-connection pool (db.ts probePool: connect and query cut at the budget), never the app pools; concurrent
 * callers share one in-flight probe, and its answer is reused for CACHE_MS. At most one probe query per store at a time.
 */
const STORES = ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor'] as const;
const READY_BUDGET_MS = 1000;
const CACHE_MS = 2000;
type Answer = { ready: boolean; stores: Record<string, boolean> };
let inFlight: Promise<Answer> | null = null;
let last: { at: number; answer: Answer } | null = null;
/** For tests: forget the cached answer. */
export const _resetReady = () => { inFlight = null; last = null; };

async function answers(store: (typeof STORES)[number]): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      probePool(store, READY_BUDGET_MS).query('SELECT 1 AS ok').then((r) => r.rows[0]?.ok === 1),
      new Promise<boolean>((r) => { timer = setTimeout(() => r(false), READY_BUDGET_MS); })
    ]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function probe(): Promise<Answer> {
  const configured = STORES.filter((s) => storeConfigured(s));
  const results = await Promise.all(configured.map(answers));
  return { ready: configured.length > 0 && results.every(Boolean), stores: Object.fromEntries(configured.map((s, i) => [s, results[i]])) };
}

export const GET: RequestHandler = async () => {
  let answer: Answer;
  if (last && Date.now() - last.at < CACHE_MS) answer = last.answer;
  else {
    inFlight ??= probe().then((a) => { last = { at: Date.now(), answer: a }; return a; }).finally(() => { inFlight = null; });
    answer = await inFlight;
  }
  return json(answer, { status: answer.ready ? 200 : 503, headers: { 'cache-control': 'no-store' } });
};
