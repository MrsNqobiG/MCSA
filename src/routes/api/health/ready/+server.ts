import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPool, storeConfigured } from '$lib/server/db';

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
 */
const STORES = ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor'] as const;
const READY_BUDGET_MS = 1000;

async function answers(store: (typeof STORES)[number]): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      getPool(store).query('SELECT 1 AS ok').then((r) => r.rows[0]?.ok === 1),
      new Promise<boolean>((r) => { timer = setTimeout(() => r(false), READY_BUDGET_MS); })
    ]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export const GET: RequestHandler = async () => {
  const configured = STORES.filter((s) => storeConfigured(s));
  const results = await Promise.all(configured.map(answers));
  const stores = Object.fromEntries(configured.map((s, i) => [s, results[i]]));
  const ready = configured.length > 0 && results.every(Boolean);
  return json({ ready, stores }, { status: ready ? 200 : 503, headers: { 'cache-control': 'no-store' } });
};
