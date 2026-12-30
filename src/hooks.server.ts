import { sweepGoodbyes } from '$lib/server/goodbye';
import type { Handle } from '@sveltejs/kit/hooks'; // L722: Kit 3 moved the hook types here
import { env } from './lib/server/env';
import { getSession } from './lib/server/auth';
import { storeConfigured } from './lib/server/db';
import { sweepTimeouts } from './lib/server/triage';
import { settle } from '$lib/server/challenges';
import { closeGroups, sweepReminders } from '$lib/server/booking-followups';
import { log } from './lib/server/log';
import { ensureRooms } from './lib/server/posts';
import { sweepTalk } from './lib/server/talk';
import { sweepShoutouts } from './lib/server/shoutouts';
import { wipeDeletedPosts, retryPresort } from './lib/server/one-post';
import { purgeDueDeletions } from './lib/server/rights';
import { purgeRateBuckets } from './lib/server/ratelimit';
import { outboxTick } from './lib/server/alert-outbox';
import { monitorTick, monitorTickSeconds } from './lib/server/monitor';
import { stuckTick } from './lib/server/stuck-alerts';
import { recordTicketEndpoint, recordFailOpen, recordShed, setLagGauge } from './lib/server/metrics';
import { every, stopCleanly } from './lib/server/shutdown';
import { drainAuditQueue } from './lib/server/audit-queue';
import { decide, loadShedConfig, startLagSampler } from './lib/server/load-shed.js';
import { crisisLines } from '$lib/generated/crisis-lines';
import { busyPage, NUMBERS_CSP } from '$lib/offline-fallback';
import shedCfgRaw from '../config/load-shed.v0.json';

// AD2: priority load-shedding. The config is validated at start (a tier that could reach the help
// path refuses to load); the trigger is the MEASURED event-loop delay; the order is fixed.
const SHED = loadShedConfig(shedCfgRaw);
let lag: { current: () => number; maxSeen: () => number } | null = null;
// Plain copy, no script, and the numbers on it: the one page a shed request sees.
const BUSY_HTML = busyPage(crisisLines);

// One-time server init on the first request: env gate (refuses to serve without
// AGE_POLICY) + the Tier-1 timeout sweeper interval (no client polling).
// Every background job runs through shutdown.ts, so SIGTERM (a deploy, a CI tool stopping the server) finishes what is
// running, starts nothing new, and ends the process (F42; the timers alone being unref'd was not enough, L46).
let initialised = false;
function initOnce() {
  if (initialised) return;
  env(); // throws REFUSING TO START if AGE_POLICY / SESSION_SECRET are missing
  stopCleanly(); // F42
  lag = startLagSampler(SHED.sampleSeconds);
  setLagGauge(() => ({ eventLoopLagMs: lag!.current(), maxLagMs: lag!.maxSeen() }));
  if (storeConfigured('clinical')) {
    every(30_000, () => sweepTimeouts().catch(() => { log.error('sweep_failed', {}); recordFailOpen('sweep_failed'); }));
  }
  // L101: the Tier-1 alert outbox (push → sms → escalation); run once at a time across servers
  if (storeConfigured('clinical') && storeConfigured('operational')) {
    every(10_000, () => outboxTick().catch(() => { log.error('alert_outbox_failed', {}); recordFailOpen('sweep_failed'); }));
  }
  // AD1: buffered audit events are replayed in order whenever the audit store answers again
  if (storeConfigured('audit')) {
    every(30_000, () => drainAuditQueue().catch(() => { log.error('audit_drain_failed', {}); recordFailOpen('audit_drain_failed'); }));
  }
  // F1: posts whose words never got through the pre-sort (the clinical store did not answer) go through it now
  if (storeConfigured('operational') && storeConfigured('clinical')) {
    setInterval(() => {
      retryPresort().catch(() => { log.error('presort_retry_failed', {}); recordFailOpen('sweep_failed'); });
    }, 60_000).unref();
  }
  // F9: a Fireside challenge whose 7 days are up gets its result, and the men in it are told
  if (storeConfigured('operational')) {
    setInterval(() => {
      sweepReminders().catch(() => { log.error('booking_reminders_failed', {}); }); // F21: HP-27
      settle().catch(() => { log.error('challenge_settle_failed', {}); });
    }, 5 * 60_000).unref();
  }
  // rooms come from the mock-up's own list + operator-approved additions; idempotent
  if (storeConfigured('operational')) ensureRooms().catch(() => { log.error('ensure_rooms_failed', {}); recordFailOpen('ensure_rooms_failed'); });
  // s24: deletion requests past their grace period are purged (eligibility-checked) hourly
  if (storeConfigured('operational') && storeConfigured('clinical')) {
    every(60 * 60 * 1000, () => purgeDueDeletions().catch(() => { log.error('deletion_sweep_failed', {}); recordFailOpen('deletion_sweep_failed'); }));
    // F1: the words of a post he deleted go once no report or safety item about it is open
    every(60 * 60 * 1000, () => wipeDeletedPosts().catch(() => { log.error('post_wipe_failed', {}); recordFailOpen('deletion_sweep_failed'); }));
    every(60 * 60 * 1000, () => sweepShoutouts().catch(() => { log.error('shoutout_sweep_failed', {}); recordFailOpen('deletion_sweep_failed'); }));
    every(60 * 60 * 1000, () => closeGroups().catch(() => { log.error('rating_groups_failed', {}); })); // F21
    every(60 * 60 * 1000, () => sweepTalk().catch(() => { log.error('talk_sweep_failed', {}); recordFailOpen('deletion_sweep_failed'); }));
    every(60 * 60 * 1000, () => sweepGoodbyes().catch(() => { log.error('goodbye_sweep_failed', {}); recordFailOpen('deletion_sweep_failed'); })); // F34
    // L96: ended rate-limit windows go too (run once at a time, like every sweep here)
    every(60 * 60 * 1000, () => purgeRateBuckets().catch(() => { log.error('rate_bucket_purge_failed', {}); recordFailOpen('rate_bucket_purge_failed'); }));
  }
  // Block M: the monitor runs BESIDE the sweeper, observe-and-alert only, on its own
  // metadata-only credential. It never touches a ticket.
  if (storeConfigured('monitor')) {
    every(monitorTickSeconds * 1000, () => stuckTick().catch(() => { log.error('stuck_alert_failed', {}); recordFailOpen('monitor_tick_failed'); })); // L951
    every(monitorTickSeconds * 1000, () => monitorTick().catch(() => { log.error('monitor_tick_failed', {}); recordFailOpen('monitor_tick_failed'); }));
  }
  initialised = true;
}

/**
 * Security headers on every response (CLAUDE.md §4). CSP script-src comes from
 * vite.config.ts (nonce-based, no unsafe-inline). Permissions-Policy denies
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
  // Pages keep SvelteKit's nonce policy and /help its own; neither is touched here. Never on a 304 ("not changed"): the browser
  // writes a 304's headers over the copy it keeps, so this weak line would replace the help card's own strict policy.
  if (response.status !== 304 && !response.headers.has('Content-Security-Policy')) response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return response;
}
// L365 (ASVS 5.0 V14.3.2): staff pages and the privacy centre can show a registration number, a man's words or his own
// access list; the browser must not keep them. Their page data (__data.json) sits under the same paths.
const NO_STORE = /^\/(verify|admin|expert|moderate|review|privacy|care)(\/|$)/;
// the busy answers and the cross-origin refusal hold no script, style or image, so they get the strictest policy; the busy page has its one style (offline-fallback.ts)
const PLAIN_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

// Their HTML is the same for everyone, so Back may show them again with what he typed still there (the words under
// /settings/contact, say, after a look at Help). Anything not on this list is never kept, so a new page starts out safe.
// Some of them also show, once open, what the page asked for by itself (his crew, a brother's handle): typed-by.js (F320) opens such a
// page again, or empties its boxes, when somebody else has the phone. A page that shows other men's words (the Firesides, a private
// question) is not on it. Limit: a session that ended elsewhere is only noticed once he has typed something, or the page asks MCSA.
const SAME_FOR_ALL = /^\/(tools|welcome(\/[^/]+)?|settings\/contact|better-man\/lookback|goals|wins\/new|bookings\/(share|questions))?$/;
/** Told to the service worker (src/service-worker.ts): this 503 is our own "busy, try again" page, so it is shown, not the help card. */
const BUSY = 'x-mcsa-busy';
const NUMBERS = /^\/help(\/numbers)?\/?$/;
let lookupSaid = 0;

/** The session lookup FAILED, and a route that saw no session answered as if he were signed out, or as if what his phone kept
 *  were another man's. His phone acts on both: it deletes the kept request, block or post. Our fault, so: busy, try again.
 *  Only those answers: a wrong passphrase stays a wrong passphrase. */
async function notSignedOut(path: string, response: Response, inApp: 'data' | 'form' | ''): Promise<Response> {
  const headers = { 'retry-after': '10', 'cache-control': 'no-store', 'content-security-policy': PLAIN_CSP };
  if (!path.startsWith('/api/')) {
    // Inside the app a redirect is JSON with status 200 (SvelteKit), so it is read there. The answers below are the shapes its own
    // code reads: a page's data as {message}, a form's as an ActionResult. A form's page keeps what he typed.
    const said = inApp && response.headers.get('content-type')?.includes('json') ? ((await response.clone().json().catch(() => null)) as { type?: unknown; location?: unknown } | null) : null;
    const to = said ? (said.type === 'redirect' ? String(said.location) : '') : response.status >= 300 && response.status < 400 ? response.headers.get('location') ?? '' : '';
    if (!/^\/signin(\?|$)/.test(to)) return response;
    if (!inApp) return new Response(BUSY_HTML, { status: 503, headers: { ...headers, 'content-security-policy': NUMBERS_CSP, 'content-type': 'text/html; charset=utf-8' } });
    const message = 'The app is busy right now. Try again in a few seconds.'; // ⟦COPY-UNREVIEWED⟧ the busy page's own words
    return new Response(JSON.stringify(inApp === 'data' ? { message } : { type: 'error', status: 503, error: { message } }), { status: 503, headers: { ...headers, 'content-type': 'application/json' } });
  }
  if (![200, 401, 403, 409].includes(response.status) || !response.headers.get('content-type')?.includes('json')) return response;
  const reason = ((await response.clone().json().catch(() => null)) as { reason?: unknown } | null)?.reason;
  const bare = response.status === 401 && reason === undefined && !path.startsWith('/api/auth/');
  // 'not_expert' and 'not_staff': he may be on call, so never "you are not allowed"
  if (!['signed_out', 'queued_by_someone_else', 'not_expert', 'not_staff'].includes(String(reason)) && !bare) return response;
  return new Response(JSON.stringify({ ok: false, reason: 'busy', helpUrl: '/help' }), { status: 503, headers: { ...headers, 'content-type': 'application/json' } }); // 'busy': every store on the phone keeps the thing and tries later
}

/** The path as the router reads it: an escaped /%61pi/... reaches /api, so the rules below must see /api too. */
const routed = (pathname: string) => { try { return pathname.split('%25').map(decodeURI).join('%25'); } catch { return pathname; } };

export const handle: Handle = async ({ event, resolve }) => {
  initOnce();
  const path = routed(event.url.pathname);

  // AD2: under measured strain, shed in the fixed order — never the help card, the ticket API, the
  // service worker, health or the help-failure beacon (hard-coded in load-shed.js, not config).
  const shedTier = lag ? decide(path, event.request.method, lag.current(), SHED) : null;
  if (shedTier) {
    recordShed(shedTier);
    const retry = String(SHED.retryAfterSeconds);
    if (path.startsWith('/api/')) {
      return secure(new Response(JSON.stringify({ ok: false, reason: 'busy', tier: shedTier, helpUrl: '/help' }), { status: 503, headers: { 'content-type': 'application/json', 'retry-after': retry, 'cache-control': 'no-store', 'content-security-policy': PLAIN_CSP } }));
    }
    return secure(new Response(BUSY_HTML, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'retry-after': retry, 'cache-control': 'no-store', 'content-security-policy': NUMBERS_CSP, [BUSY]: '1' } }));
  }

  // CSRF (CLAUDE.md §4): SvelteKit already origin-checks form posts; JSON API writes get
  // the same rule here. A state-changing request must come from our own origin.
  if (path.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(event.request.method)) {
    const origin = event.request.headers.get('origin');
    if (origin !== event.url.origin) {
      return secure(new Response(JSON.stringify({ ok: false, reason: 'cross_origin', helpUrl: '/help' }), {
        status: 403,
        headers: { 'content-type': 'application/json', 'content-security-policy': PLAIN_CSP }
      }));
    }
  }
  try {
    // the numbers ask nothing about him, so they never wait for a database that hangs
    event.locals.session = NUMBERS.test(path) ? null : await getSession(event.cookies.get('mcsa_session'));
  } catch {
    recordFailOpen('session_lookup_failed');
    if (Date.now() - lookupSaid > 60_000) { lookupSaid = Date.now(); log.error('session_lookup_failed', {}); } // one line a minute at most: the count says how many
    event.locals.sessionUnknown = true;
    event.locals.session = null; // a DB hiccup never blocks a page — least of all /crisis or /help
  }

  let response = await resolve(event);
  // F320: a browser going Back may use its own old copy of an answer (seen in Firefox): "signed in", after the log-out. An answer about a man is never kept
  if (path.startsWith('/api/') && !response.headers.has('cache-control')) response.headers.set('cache-control', 'no-store');
  // L48: a route that answers without reading the body (e.g. 401 when signed out) left it unread, and Node
  // then reset the connection under the client — ECONNRESET instead of a 4xx. Drain it before answering.
  if (event.request.body && !event.request.bodyUsed) await event.request.arrayBuffer().catch(() => {});
  if (event.locals.sessionUnknown) response = await notSignedOut(path, response, event.isDataRequest ? 'data' : event.request.headers.get('x-sveltekit-action') === 'true' ? 'form' : '');
  if (event.locals.sessionUnknown && response.status === 503) response.headers.set(BUSY, '1');
  if (event.request.method === 'POST' && path === '/api/crisis/tickets') recordTicketEndpoint(response.status);
  // An answer that says nothing about being kept is never kept: a browser may otherwise hold his name, messages or notices
  // and show them after he has logged out. What is public says so itself (the help card, the directory, the expert list).
  if (NO_STORE.test(path) || !response.headers.has('Cache-Control')) {
    const same = event.request.method === 'GET' && response.status === 200 && SAME_FOR_ALL.test(path);
    response.headers.set('Cache-Control', same ? 'private, no-cache' : 'private, no-store');
  }
  return secure(response);
};
