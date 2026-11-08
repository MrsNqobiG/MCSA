import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { storeConfigured } from '$lib/server/db';
import { monitorStatus } from '$lib/server/monitor';
import { loadStatus } from '$lib/server/metrics';

/**
 * Which stores are configured — booleans only, no detail. Used by tests and uptime checks.
 * AD6: also the operator's visible clock — how many incidents and evidence packs are open and how
 * long the oldest pack has waited for a person (counts and seconds; never what is in them).
 * Fail-open: if the monitor store cannot answer, health still answers.
 */
const NO_MONITOR = { incidentsOpen: null, evidencePacksOpen: null, oldestOpenPackSeconds: null, lastTickAgeSeconds: null };
/** L138: a store that STALLS (accepts, never answers) must not make health slow: the monitor figures get 1 s, then null. */
const MONITOR_BUDGET_MS = 1000;

export const GET: RequestHandler = async () => {
  const monitor = await Promise.race([
    monitorStatus().catch(() => NO_MONITOR),
    new Promise<typeof NO_MONITOR>((r) => setTimeout(() => r(NO_MONITOR), MONITOR_BUDGET_MS).unref?.())
  ]);
  return json({ ok: true, accounts: storeConfigured('operational'), clinical: storeConfigured('clinical'), monitor, load: loadStatus() });
};
