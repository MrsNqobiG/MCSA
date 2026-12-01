import type { Handle } from '@sveltejs/kit';
import { env } from './lib/server/env';
import { getSession } from './lib/server/auth';
import { staffGate, gateResponse, normalisePath, recordRefusal, flushRefusalTallies, flushAllRefusals, buildGateContext } from './lib/server/staff-gate';
import { storeConfigured } from './lib/server/db';
import { sweepTimeouts } from './lib/server/triage';
import { log } from './lib/server/log';
import { ensureRooms } from './lib/server/posts';
import { purgeDueDeletions } from './lib/server/rights';
import { purgeRateBuckets } from './lib/server/ratelimit';
import { outboxTick } from './lib/server/alert-outbox';
import { monitorTick, monitorTickSeconds } from './lib/server/monitor';
import { recordTicketEndpoint, recordFailOpen, recordShed, setLagGauge } from './lib/server/metrics';
import { drainAuditQueue, releaseQueue } from './lib/server/audit-queue';
// @ts-expect-error plain JS module (unit-tested without the runtime)
import { decide, loadShedConfig, startLagSampler } from './lib/server/load-shed.js';
import shedCfgRaw from '../config/load-shed.v0.json';

// AD2: priority load-shedding. The config is validated at start (a tier that could reach the help
// path refuses to load); the trigger is the MEASURED event-loop delay; the order is fixed.
const SHED = loadShedConfig(shedCfgRaw);
let lag: { current: () => number; maxSeen: () => number } | null = null;
// Plain copy, no script, and the help route on it: the one page a shed request sees.
const BUSY_HTML = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Busy right now</title></head><body><main><h1>The app is busy right now</h1><p>Try again in a few seconds.</p><p><a href="/help">Need help now? The help numbers are here.</a></p></main></body></html>';

// One-time server init on the first request: env gate (refuses to serve without
// AGE_POLICY) + the Tier-1 timeout sweeper interval (no client polling).
// L46: every background timer is unref()'d — the HTTP server alone keeps the process alive, so SIGTERM
// (a Fly deploy, a CI tool stopping the server) ends it. Before this the timers kept a stopped server alive forever.
let initialised = false;
function initOnce() {
  if (initialised) return;
  env(); // throws REFUSING TO START if AGE_POLICY / SESSION_SECRET are missing
  lag = startLagSampler(SHED.sampleSeconds);
  setLagGauge(() => ({ eventLoopLagMs: lag!.current(), maxLagMs: lag!.maxSeen() }));
  if (storeConfigured('clinical')) {
    setInterval(() => {
      sweepTimeouts().catch(() => { log.error('sweep_failed', {}); recordFailOpen('sweep_failed'); });
    }, 30_000).unref();
  }
  // L101: the Tier-1 alert outbox (push → sms → escalation); run once at a time across servers
  if (storeConfigured('clinical') && storeConfigured('operational')) {
    setInterval(() => {
      outboxTick().catch(() => { log.error('alert_outbox_failed', {}); recordFailOpen('sweep_failed'); });
    }, 10_000).unref();
  }
  // AD1: buffered audit events are replayed in order whenever the audit store answers again
  if (storeConfigured('audit')) {
    setInterval(() => {
      drainAuditQueue().catch(() => { log.error('audit_drain_failed', {}); recordFailOpen('audit_drain_failed'); });
    }, 30_000).unref();
  }
  // L395 (operator 30 Nov, "Cap per account"): the count of refused staff-page tries past each account's 30 an hour is
  // written once that hour has ended
  setInterval(() => {
    flushRefusalTallies().catch(() => { log.error('refusal_tally_flush_failed', {}); });
  }, 60_000).unref();
  // L398 (gate F1): at shutdown (adapter-node emits this on SIGTERM/SIGINT), the current hour's counts are written too
  (process as NodeJS.EventEmitter).on('sveltekit:shutdown', () => { void flushAllRefusals().catch(() => { log.error('refusal_tally_flush_failed', {}); }).finally(() => releaseQueue()); });
  // rooms come from the mock-up's own list + operator-approved additions; idempotent
  if (storeConfigured('operational')) ensureRooms().catch(() => { log.error('ensure_rooms_failed', {}); recordFailOpen('ensure_rooms_failed'); });
  // s24: deletion requests past their grace period are purged (eligibility-checked) hourly
  if (storeConfigured('operational') && storeConfigured('clinical')) {
    setInterval(() => {
      purgeDueDeletions().catch(() => { log.error('deletion_sweep_failed', {}); recordFailOpen('deletion_sweep_failed'); });
      // L96: ended rate-limit windows go too (run once at a time, like every sweep here)
      purgeRateBuckets().catch(() => { log.error('rate_bucket_purge_failed', {}); recordFailOpen('rate_bucket_purge_failed'); });
    }, 60 * 60 * 1000).unref();
  }
  // Block M: the monitor runs BESIDE the sweeper, observe-and-alert only, on its own
  // metadata-only credential. It never touches a ticket.
  if (storeConfigured('monitor')) {
    setInterval(() => {
      monitorTick().catch(() => { log.error('monitor_tick_failed', {}); recordFailOpen('monitor_tick_failed'); });
    }, monitorTickSeconds * 1000).unref();
  }
  initialised = true;
}

/**
 * Security headers on every response (CLAUDE.md §4). CSP script-src comes from
 * svelte.config.js (nonce-based, no unsafe-inline). Permissions-Policy denies
 * camera/mic/geolocation outright — the app never asks for them.
 */
/** L359: one place for the headers every answer carries, so the early answers below (busy, cross-origin) get them too. */
function secure(response: Response): Response {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  // same-origin, NOT no-referrer: under no-referrer browsers send `Origin: null` on plain form
  // posts, which SvelteKit's CSRF check rightly rejects — it broke every sign-in form.
  // same-origin still sends nothing at all to any other site.
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  response.headers.set('X-Frame-Options', 'DENY');
  // L365 (ASVS 5.0 V3.4.6): an answer with no policy of its own (the JSON API) still says no site may frame it.
  // Pages keep SvelteKit's nonce policy and /help its own; neither is touched here.
  if (!response.headers.has('Content-Security-Policy')) response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return response;
}
// L365 (ASVS 5.0 V14.3.2): staff pages and the privacy centre can show a registration number, a man's words or his own
// access list; the browser must not keep them. Their page data (__data.json) sits under the same paths.
const NO_STORE = /^\/(verify|admin|expert|moderate|review|privacy)(\/|$)/;
// the busy page and the cross-origin refusal hold no script, style or image, so they get the strictest policy
const PLAIN_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export const handle: Handle = async ({ event, resolve }) => {
  initOnce();

  // AD2: under measured strain, shed in the fixed order — never the help card, the ticket API, the
  // service worker, health or the help-failure beacon (hard-coded in load-shed.js, not config).
  const shedTier = lag ? decide(event.url.pathname, event.request.method, lag.current(), SHED) : null;
  if (shedTier) {
    recordShed(shedTier);
    const retry = String(SHED.retryAfterSeconds);
    if (event.url.pathname.startsWith('/api/')) {
      return secure(new Response(JSON.stringify({ ok: false, reason: 'busy', tier: shedTier, helpUrl: '/help' }), { status: 503, headers: { 'content-type': 'application/json', 'retry-after': retry, 'cache-control': 'no-store', 'content-security-policy': PLAIN_CSP } }));
    }
    return secure(new Response(BUSY_HTML, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'retry-after': retry, 'cache-control': 'no-store', 'content-security-policy': PLAIN_CSP } }));
  }

  // CSRF (CLAUDE.md §4): SvelteKit already origin-checks form posts; JSON API writes get
  // the same rule here. A state-changing request must come from our own origin.
  if (event.url.pathname.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(event.request.method)) {
    const origin = event.request.headers.get('origin');
    if (origin !== event.url.origin) {
      return secure(new Response(JSON.stringify({ ok: false, reason: 'cross_origin', helpUrl: '/help' }), {
        status: 403,
        headers: { 'content-type': 'application/json', 'content-security-policy': PLAIN_CSP }
      }));
    }
  }
  let lookupFailed = false; // L375: so the /admin gate can say "could not check", never a false "not signed in"
  try {
    event.locals.session = await getSession(event.cookies.get('mcsa_session'));
  } catch {
    event.locals.session = null; // a DB hiccup never blocks a page — least of all /crisis or /help
    lookupFailed = true;
  }

  // L374/L377: deny-by-default for every staff area (/admin, /verify, /expert, /moderate, /review). The wrong role is
  // refused here, before any route runs: every page, form action, page-data request and endpoint under them, including
  // routes added later. Each page's own requireStaff still runs.
  const gate = staffGate(event.url.pathname, event.locals.session, event.request.method);
  if (gate) {
    if (event.request.body && !event.request.bodyUsed) await event.request.arrayBuffer().catch(() => {}); // L48: drain, or Node resets
    const ctx = buildGateContext({ method: event.request.method, headers: event.request.headers, isDataRequest: event.isDataRequest,
      session: event.locals.session, lookupFailed, operationalConfigured: storeConfigured('operational') });
    // L401 (full gate): the per-address bound applies only when the server is told which header carries the real client
    // address (ADDRESS_HEADER, as adapter-node reads it). Without it, behind the host's proxy every request shares one
    // address, and the bound would become one site-wide bound: so then there is no address bound at all, stated.
    let source: string | null = null;
    if (process.env.ADDRESS_HEADER) { try { source = event.getClientAddress(); } catch { /* no address: the per-account cap still applies */ } }
    void recordRefusal(gate, event.locals.session, event.request.method, ctx.lookupFailed, event.route.id, Date.now(), source); // L377: every refusal audited; the answer never waits on the audit store. L398: the address bounds volume, in memory, never stored
    // L375: the answer (page, SvelteKit JSON for page data and enhanced actions, honest 503) is built and unit-tested in staff-gate.ts
    return secure(gateResponse(gate, ctx));
  }

  const response = await resolve(event);
  // L48: a route that answers without reading the body (e.g. 401 when signed out) left it unread, and Node
  // then reset the connection under the client — ECONNRESET instead of a 4xx. Drain it before answering.
  if (event.request.body && !event.request.bodyUsed) await event.request.arrayBuffer().catch(() => {});
  if (event.request.method === 'POST' && event.url.pathname === '/api/crisis/tickets') recordTicketEndpoint(response.status);
  if (NO_STORE.test(normalisePath(event.url.pathname))) response.headers.set('Cache-Control', 'private, no-store'); // L375: the router's reading of the path
  return secure(response);
};
