import { createHmac } from 'node:crypto';
import cfg from '../../../config/flood.v0.json';
import { env } from './env';
import { count } from './ratelimit';

/**
 * L95 — flood protection on the help path (Step-up item 4; pre-mortem A12: "fake-distress floods buried real
 * requests"; plan guardrail G4). A help request is NEVER refused, slowed or rate-limited: a burst from one source is
 * only MARKED, so the humans see it as one group instead of N separate emergencies. The mark:
 *   - is a short keyed hash of the source and the current window — not the address, and different in every window,
 *     so it cannot be used to follow a source over time;
 *   - goes into the ticket's clinical event only (never the audit log, never the analytics store);
 *   - never takes a ticket out of the Tier-1 broadcast, and never lowers its tier (CLAUDE.md §2).
 * Behind a proxy that hides client addresses (Fly: ADDRESS_HEADER unset; Render proposal: CF-Connecting-IP, unproven, and a
 * missing header gives 'unknown' via client-address.ts; a client may also forge the header if the edge passes it) every request can share
 * one address, so EVERY ticket could be marked: that is why the mark changes nothing about routing or alerts.
 * L930c: the mark is RECORDED (clinical.ticket_events.meta) but no screen shows it yet, so it does not yet help a person
 * see a flood as one group (docs/safety/stpa-crisis-path.md UCA-22b, docs/safety/findings/flood-mark-not-displayed-2026-12-08.md).
 * Fails open: if the shared count is slow or down, the request goes unmarked, within the limiter's small budget.
 * The threshold is a build PROPOSAL in config/flood.v0.json.
 */
/** the help path waits at most this long for the shared count; slower = unmarked */
const FLOOD_BUDGET_MS = 50;

export async function floodMark(source: string): Promise<string | null> {
  try {
    const n = await count('help-flood:' + source, cfg.windowSeconds * 1000, FLOOD_BUDGET_MS, 'flood'); // L98: its own pool
    if (n <= cfg.markAbovePerWindow) return null;
    const window = Math.floor(Date.now() / (cfg.windowSeconds * 1000));
    return createHmac('sha256', env().SESSION_SECRET).update(`mcsa-flood:${window}:${source}`).digest('hex').slice(0, 12);
  } catch {
    return null; // never let marking stand between a man and a person
  }
}
