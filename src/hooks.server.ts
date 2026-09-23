import type { Handle } from '@sveltejs/kit';
import { env } from './lib/server/env';
import { getSession } from './lib/server/auth';
import { storeConfigured } from './lib/server/db';
import { sweepTimeouts } from './lib/server/triage';
import { log } from './lib/server/log';
import { ensureRooms } from './lib/server/posts';
import { purgeDueDeletions } from './lib/server/rights';
import { monitorTick, monitorTickSeconds } from './lib/server/monitor';
import { recordTicketEndpoint, recordFailOpen } from './lib/server/metrics';
import { drainAuditQueue } from './lib/server/audit-queue';

// One-time server init on the first request: env gate (refuses to serve without
// AGE_POLICY) + the Tier-1 timeout sweeper interval (no client polling).
let initialised = false;
function initOnce() {
  if (initialised) return;
  env(); // throws REFUSING TO START if AGE_POLICY / SESSION_SECRET are missing
  if (storeConfigured('clinical')) {
    setInterval(() => {
      sweepTimeouts().catch(() => { log.error('sweep_failed', {}); recordFailOpen('sweep_failed'); });
    }, 30_000);
  }
  // AD1: buffered audit events are replayed in order whenever the audit store answers again
  if (storeConfigured('audit')) {
    setInterval(() => {
      drainAuditQueue().catch(() => { log.error('audit_drain_failed', {}); recordFailOpen('audit_drain_failed'); });
    }, 30_000);
  }
  // rooms come from the mock-up's own list + operator-approved additions; idempotent
  if (storeConfigured('operational')) ensureRooms().catch(() => { log.error('ensure_rooms_failed', {}); recordFailOpen('ensure_rooms_failed'); });
  // s24: deletion requests past their grace period are purged (eligibility-checked) hourly
  if (storeConfigured('operational') && storeConfigured('clinical')) {
    setInterval(() => {
      purgeDueDeletions().catch(() => { log.error('deletion_sweep_failed', {}); recordFailOpen('deletion_sweep_failed'); });
    }, 60 * 60 * 1000);
  }
  // Block M: the monitor runs BESIDE the sweeper, observe-and-alert only, on its own
  // metadata-only credential. It never touches a ticket.
  if (storeConfigured('monitor')) {
    setInterval(() => {
      monitorTick().catch(() => { log.error('monitor_tick_failed', {}); recordFailOpen('monitor_tick_failed'); });
    }, monitorTickSeconds * 1000);
  }
  initialised = true;
}

/**
 * Security headers on every response (CLAUDE.md §4). CSP script-src comes from
 * svelte.config.js (nonce-based, no unsafe-inline). Permissions-Policy denies
 * camera/mic/geolocation outright — the app never asks for them.
 */
export const handle: Handle = async ({ event, resolve }) => {
  initOnce();

  // CSRF (CLAUDE.md §4): SvelteKit already origin-checks form posts; JSON API writes get
  // the same rule here. A state-changing request must come from our own origin.
  if (event.url.pathname.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(event.request.method)) {
    const origin = event.request.headers.get('origin');
    if (origin !== event.url.origin) {
      return new Response(JSON.stringify({ ok: false, reason: 'cross_origin', helpUrl: '/help' }), {
        status: 403,
        headers: { 'content-type': 'application/json' }
      });
    }
  }
  try {
    event.locals.session = await getSession(event.cookies.get('mcsa_session'));
  } catch {
    event.locals.session = null; // a DB hiccup never blocks a page — least of all /crisis or /help
  }

  const response = await resolve(event);
  if (event.request.method === 'POST' && event.url.pathname === '/api/crisis/tickets') recordTicketEndpoint(response.status);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  // same-origin, NOT no-referrer: under no-referrer browsers send `Origin: null` on plain form
  // posts, which SvelteKit's CSRF check rightly rejects — it broke every sign-in form.
  // same-origin still sends nothing at all to any other site.
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  response.headers.set('X-Frame-Options', 'DENY');
  return response;
};
