/**
 * AD2 (resilience addendum v1.1) — priority load-shedding. Plain JS so the unit test can import it
 * without a database or the SvelteKit runtime.
 *
 * Two parts: a PURE decision (`decide`) — given a path, a method, the measured event-loop lag and
 * the config, which tier (if any) sheds this request — and a lag sampler (`startLagSampler`) that
 * measures, once a second, how long the event loop keeps a request waiting. Nothing here learns, tunes or remembers;
 * the thresholds are the config's and the order is fixed.
 *
 * THE MAN'S PATH IS NEVER SHED. The prefixes below are hard-coded on purpose: the config cannot
 * add to the shed list anything that serves the help card, the crisis screen, the ticket API, the
 * service worker or the beacon that reports a help-card failure. `loadShedConfig()` refuses a
 * config that names one of them, so the app will not start with a config that could shed help.
 */

/** Paths (prefix match) that no tier may shed, under any load. Block AD boundary: never reduce access to help. */
export const NEVER_SHED = Object.freeze(['/help', '/help-card.html', '/api/crisis/', '/api/health', '/api/telemetry/net', '/service-worker.js', '/manifest.webmanifest']);

/**
 * L137 (worklist #25, A2-P1-04b): a page and everything under it — exactly the path or the path + '/', never a look-alike
 * ('/expert' is not '/expertise'). The expert's claim view: under strain an expert must still reach the queue and claim
 * (claiming is a POST to /expert, so every method).
 */
const NEVER_SHED_PAGES = Object.freeze(['/expert', '/care',
  '/review', // L832 (operator, AD2: "the distress review queue"): the other end of the crisis path
  '/api/expert/oncall', // L998: the same on-call switch as on /expert, from inside the app
  '/signin', '/mfa', '/api/passkeys/signin']); // L818 (operator, 20 Dec: "Exempt sign-in routes"): each has its own limit on tries, and nobody can claim a request who can't sign in
/** L137: exact paths exempt for GET only. GET /api/me is the phone's "is he signed in?" check, which decides whether his
 * "I'm not safe" raises a ticket at all (L67). /api/me/export and any write still shed. */
const NEVER_SHED_GET = Object.freeze(['/api/me', '/api/staff/summary']); // L998: how many wait, on the staff screens in the app (AD2: "the staff status strip")
/** L818 (operator, 20 Dec: "Never shed posts"): exact paths exempt for POST only. His words or his mood can be the first sign
 * that he is in danger. NOT PROVEN BY A LOAD RUN: how many of these a strained server can take is not measured. */
const NEVER_SHED_POST = Object.freeze(['/api/posts', '/api/checkin',
  '/api/consent', // L998: his yes to Crisis features may have to land before his request is taken (L315)
  '/api/alerts/receipt']); // L998: a staff phone says the alert arrived (AD2: "Tier-1 alert delivery")

/** @param {string} pathname @param {string} [method] */
function neverShed(pathname, method) {
  if (NEVER_SHED.some((p) => pathname === p || pathname.startsWith(p) || (p.endsWith('/') ? false : pathname.startsWith(p + '/')))) return true;
  if (NEVER_SHED_PAGES.some((p) => pathname === p || pathname.startsWith(p + '/'))) return true;
  const m = (method || 'GET').toUpperCase();
  return (m === 'GET' && NEVER_SHED_GET.includes(pathname)) || (m === 'POST' && NEVER_SHED_POST.includes(pathname));
}

/** Validates the config: fixed order, ascending thresholds, and no tier may reach a never-shed path. Throws otherwise. */
export function loadShedConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.tiers) || cfg.tiers.length === 0) throw new Error('load-shed config: tiers missing');
  const expected = ['decorative', 'feed_reactions', 'everything_else'];
  const names = cfg.tiers.map((t) => t.name);
  if (names.join(',') !== expected.join(',')) throw new Error(`load-shed config: the order is fixed (${expected.join(' → ')}); got ${names.join(' → ')}`);
  let last = 0;
  for (const t of cfg.tiers) {
    if (!(Number.isFinite(t.aboveLagMs) && t.aboveLagMs > last)) throw new Error(`load-shed config: tier "${t.name}" must have aboveLagMs greater than the tier before it`);
    last = t.aboveLagMs;
    if (!Array.isArray(t.prefixes) || t.prefixes.length === 0) throw new Error(`load-shed config: tier "${t.name}" has no prefixes`);
    for (const p of t.prefixes) {
      if (typeof p !== 'string' || !p.startsWith('/')) throw new Error(`load-shed config: bad prefix "${p}"`);
      // a tier prefix that would match a never-shed path is refused — except the catch-all "/", which is
      // handled by the never-shed check at decision time and is what "everything else" means
      if (p !== '/' && ([...NEVER_SHED, ...NEVER_SHED_PAGES, ...NEVER_SHED_GET].some((n) => n.startsWith(p) || p.startsWith(n)) || NEVER_SHED_POST.some((n) => n.startsWith(p)))) throw new Error(`load-shed config: tier "${t.name}" prefix "${p}" reaches the man's path (${NEVER_SHED.join(', ')}) — refused`);
    }
  }
  return cfg;
}

/**
 * The decision. Returns the tier name to shed under, or null. Monotone in lag: if a higher tier
 * sheds, every lower tier sheds too (the order is the point). A never-shed path returns null at any lag.
 */
export function decide(pathname, method, lagMs, cfg) {
  if (neverShed(pathname, method)) return null;
  const m = (method || 'GET').toUpperCase();
  for (const t of cfg.tiers) {
    if (lagMs <= t.aboveLagMs) continue; // tiers are ascending, so nothing above this one sheds either
    if (t.methods && !t.methods.includes(m)) continue;
    if (t.prefixes.some((p) => p === '/' || pathname === p || pathname.startsWith(p))) return t.name;
  }
  return null;
}

/**
 * L838: how long somebody who arrives now waits for the server, from the waits between looks at it (one every 20 ms, so 20 is
 * "nothing to do"). Once `everyMs` of them have passed they make one reading: the mean, each wait counted for as long as it
 * lasted, because more men arrive in a long one. `current()` is the lower of the last two readings: one hiccup, or a machine
 * that slept, is one long wait and so one bad reading, and turns nobody away.
 * @param {number} everyMs
 */
export function lagMeter(everyMs) {
  let sum = 0, squares = 0, before = 0, lagMs = 0, maxMs = 0;
  return {
    /** @param {number} waitMs */
    add(waitMs) {
      sum += waitMs; squares += waitMs * waitMs;
      if (sum < everyMs) return;
      const reading = Math.round(squares / sum);
      lagMs = Math.min(before, reading); maxMs = Math.max(maxMs, lagMs);
      before = reading; sum = squares = 0;
    },
    current: () => lagMs,
    maxSeen: () => maxMs
  };
}

/** Looks at the event loop every 20 ms and reads the meter every `sampleSeconds`. Its own clock, not Node's delay histogram:
 *  that one drops the first wait after each reset, which under the worst strain is the only one, so it read 0 (L838). */
export function startLagSampler(sampleSeconds = 1) {
  const meter = lagMeter(sampleSeconds * 1000);
  let last = performance.now();
  const timer = setInterval(() => { const now = performance.now(); meter.add(now - last); last = now; }, 20);
  timer.unref?.();
  return { current: meter.current, maxSeen: meter.maxSeen, stop: () => clearInterval(timer) };
}
