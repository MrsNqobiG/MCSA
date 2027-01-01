import { remindMen } from '$lib/server/my-reminders';
import { sweepGoodbyes } from '$lib/server/goodbye';
import type { Handle } from '@sveltejs/kit/hooks'; // L722: Kit 3 moved the hook types here
import { env } from './lib/server/env';
import { readSession } from './lib/server/auth';
import { seen, STAFF_PAGE, withWarning } from './lib/server/staff-idle';
import { staffGate } from './lib/server/staff-gate';
import { storeConfigured } from './lib/server/db';
import { sweepTimeouts } from './lib/server/triage';
import { settle } from '$lib/server/challenges';
import { tellBreakGlass } from '$lib/server/break-glass';
import { finishStaffStepBacks } from '$lib/server/staff-step-back';
import { finishStepBacks } from '$lib/server/grootman-step-back';
import { forgetComing, tellOff, tellOn } from '$lib/server/crew-linkups';
import { sweepCheckIns } from '$lib/server/grootman-check-in';
import { forgetWhoCame } from '$lib/server/events';
import { forgetQuestions } from '$lib/server/talk-questions';
import { callOffLostTalks } from '$lib/server/pro-talks';
import { sweepTasks } from '$lib/server/grootman-task';
import { closeGroups, sweepReminders } from '$lib/server/booking-followups';
import { sweepWaits } from '$lib/server/session-pools';
import { log } from './lib/server/log';
import { ensureRooms } from './lib/server/posts';
import { isPendingExpert } from './lib/server/authz';
import { bannedNow, openToApplicant, openToBanned } from './lib/server/bans';
import { sweepTalk } from './lib/server/talk';
import { sweepShoutouts } from './lib/server/shoutouts';
import { wipeDeletedPosts, retryPresort } from './lib/server/one-post';
import { purgeDueDeletions } from './lib/server/rights';
import { purgeRateBuckets } from './lib/server/ratelimit';
import { outboxTick } from './lib/server/alert-outbox';
import { monitorTick, monitorTickSeconds } from './lib/server/monitor';
import { recordTicketEndpoint, recordFailOpen, recordShed, setLagGauge } from './lib/server/metrics';
import { every, stopCleanly } from './lib/server/shutdown';
import { drainAuditQueue } from './lib/server/audit-queue';
import { BUSY_HTML } from './lib/server/busy-page';
import { anotherMans } from './lib/server/as-guard';
import { decide, loadShedConfig, startLagSampler } from './lib/server/load-shed.js';
import shedCfgRaw from '../config/load-shed.v0.json';

// AD2: priority load-shedding. The config is validated at start (a tier that could reach the help
// path refuses to load); the trigger is the MEASURED event-loop delay; the order is fixed.
const SHED = loadShedConfig(shedCfgRaw);
let lag: { current: () => number; maxSeen: () => number } | null = null;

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
      remindMen().catch(() => { log.error('my_reminders_failed', {}); }); // F392: MS-26
      sweepWaits().catch(() => { log.error('session_wait_sweep_failed', {}); }); // F384: HP-25
      finishStepBacks().catch(() => { log.error('step_back_sweep_failed', {}); }); // F151: GM-35
      finishStaffStepBacks().catch(() => { log.error('staff_step_back_sweep_failed', {}); }); // F190: PR-45
      tellBreakGlass().catch(() => { log.error('break_glass_sweep_failed', {}); }); // F192: AD-04
      sweepCheckIns().catch(() => { log.error('check_in_sweep_failed', {}); }); // F153: GM-13
      sweepTasks().catch(() => { log.error('task_sweep_failed', {}); }); // F157: GM-47
      forgetQuestions().catch(() => { log.error('question_sweep_failed', {}); }); // F387: BM-16
      tellOff().then(tellOn).catch(() => { log.error('linkup_sweep_failed', {}); }); // F446, F463: N12
      forgetComing().catch(() => { log.error('linkup_sweep_failed', {}); });
      forgetWhoCame().catch(() => { log.error('event_sweep_failed', {}); }); // F173: N12
      callOffLostTalks().catch(() => { log.error('talk_sweep_failed', {}); }); // F246: PR-39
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
  // Pages keep SvelteKit's nonce policy and /help its own; neither is touched here.
  if (!response.headers.has('Content-Security-Policy')) response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return response;
}
// L365 (ASVS 5.0 V14.3.2): staff pages and the privacy centre can show a registration number, a man's words or his own
// access list; the browser must not keep them. Their page data (__data.json) sits under the same paths.
const NO_STORE = /^\/(verify|admin|expert|moderate|review|privacy|care|staff|api\/expert|api\/staff|api\/verify)(\/|$)/;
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
  try {
    const read = await readSession(event.cookies.get('mcsa_session'));
    event.locals.session = read.session; event.locals.idle = read.idle; event.locals.idleEnded = read.ended;
  } catch {
    event.locals.sessionUnknown = true;
    event.locals.session = null; // a DB hiccup never blocks a page — least of all /crisis or /help
  }

  // X-12: a staff sign-in nobody used. Help is not a staff page, so nothing here can come before it.
  const staffPage = STAFF_PAGE.test(event.url.pathname), idle = event.locals.idle;
  if (event.locals.idleEnded && staffPage && event.request.headers.get('accept')?.includes('text/html')) {
    return secure(new Response(null, { status: 303, headers: { location: '/session-expired?next=' + encodeURIComponent(event.url.pathname), 'cache-control': 'no-store' } }));
  }
  // F498: what another man pressed on this phone is never done in this man's name
  if (anotherMans(event.request.headers.get('x-mcsa-as'), event.locals.session?.handle)) return secure(new Response(JSON.stringify({ ok: false, reason: 'other_man', helpUrl: '/help' }), { status: 409, headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store', 'content-security-policy': PLAIN_CSP } }));
  if (event.locals.session && idle) await seen(event.locals.session.id, idle, event.request.method, event.url.pathname).catch(() => { log.error('staff_seen_failed', {}); });

  // F200: a banned man. What stays open (help first) is decided before anything is looked up, so no fault here can close it.
  // When it can't be looked up, a page still opens (it holds nobody's words by itself) and the data behind it does not.
  // F236: a professional nobody has checked yet meets the same closed door; his session says so, nothing is looked up.
  const applicant = isPendingExpert(event.locals.session);
  const refused = staffGate(event); // L822: the staff areas, refused before any page runs and before the ban check, so every try is written down
  if (refused) { /* answered below */ } else if (applicant ? !openToApplicant(event.url) : event.locals.session?.role === 'member' && !openToBanned(event.url)) {
    const api = event.url.pathname.startsWith('/api/') || event.isDataRequest || event.request.method !== 'GET', to = applicant ? '/expert/check' : '/banned';
    let shut: boolean | null = applicant;
    if (!applicant) try { shut = await bannedNow(event.locals.session!.accountId); } catch { shut = null; log.error('ban_check_failed', {}); }
    if (api && shut !== false && !event.isDataRequest) return secure(new Response(JSON.stringify({ ok: false, reason: applicant ? 'not_checked' : shut ? 'banned' : 'busy', helpUrl: '/help' }), { status: shut ? 403 : 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'content-security-policy': PLAIN_CSP } }));
    if (shut && event.isDataRequest) return secure(new Response(JSON.stringify({ type: 'redirect', location: to }), { headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store' } })); // how the app's router is told to go somewhere
    if (shut) return secure(new Response(null, { status: 303, headers: { location: to, 'cache-control': 'no-store' } }));
  }

  // F396 (ST-24): the one page that adds the app under a plain name has a manifest of its own; the phone must never read the usual name there
  const plain = event.url.pathname === '/settings/icon/plain', warn = !!event.locals.session && !!idle?.limit && staffPage;
  const response = refused ?? await resolve(event, plain || warn ? { transformPageChunk: ({ html }) => (plain ? html.replace('href="/manifest.webmanifest"', 'href="/my-week.webmanifest"') : withWarning(html, idle!)) } : {}); // L822: the staff areas, refused before any page runs
  // L48: a route that answers without reading the body (e.g. 401 when signed out) left it unread, and Node
  // then reset the connection under the client — ECONNRESET instead of a 4xx. Drain it before answering.
  if (event.request.body && !event.request.bodyUsed) await event.request.arrayBuffer().catch(() => {});
  if (event.request.method === 'POST' && event.url.pathname === '/api/crisis/tickets') recordTicketEndpoint(response.status);
  if (NO_STORE.test(event.url.pathname)) response.headers.set('Cache-Control', 'private, no-store');
  return secure(response);
};
