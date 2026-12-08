import cfg from '../../config/crisis-retry.v0.json';
import { newClientRef } from './client-ref.js';
import { classifyAnswer } from './server-answer.js';

/** L656: the anonymous copy's ref: his own, marked, so the server keeps one anonymous ticket per request however often it is sent */
export function anonRef(/** @type {string | undefined} */ ref) {
  // a valid UUID (the server de-duplicates only UUID refs), different from his and always the same for the same ref:
  // its first 8 hex digits inverted
  if (!ref || !/^[0-9a-f]{8}-/i.test(ref)) return undefined;
  const head = (0xffffffff ^ parseInt(ref.slice(0, 8), 16)) >>> 0;
  return head.toString(16).padStart(8, '0') + ref.slice(8);
}

/**
 * L93 — F-009 A+B (operator approved A+B 17 Oct; brief docs/proposals/crisis-ticket-retry.md; pre-mortem A9).
 * His "I'm not safe" request to the on-call team must survive a bad link. The numbers are ALREADY on screen before
 * this runs, and nothing here can delay, block or replace them.
 *   A — attempts while the app is open, on the fixed, bounded schedule in config/crisis-retry.v0.json (a proposal),
 *       each with its own timeout; the browser's `online` event brings the next attempt forward. Never a loop.
 *   B — a copy is kept ENCRYPTED in the on-device queue (offline-queue.js) from the first tap, so a request made
 *       with no signal, or still unsent when the app closes, goes first the next time there is signal.
 * One clientRef for every attempt and the queued copy: the server keeps one ticket (L91 DG1).
 * Stops on: the server's yes; a definite refusal (e.g. Crisis-features consent withdrawn — the server reads it at
 * every attempt); a wipe (cancel()), which since L652–L654 a log-out or deletion reaches only after the request was sent,
 * refused, or he chose "Try once more, then log out" (log-out only: deletion has no "anyway", operator 30 Nov); the
 * page closing. A request started WHILE the sign-out or delete call runs is sent without his name instead (L656,
 * L402 gate 8; operator 1 Dec "Hold the log-out for it").
 */
const TICKET = '/api/crisis/tickets';

/**
 * @param {{
 *   enqueue: (path: string, body: any) => Promise<void>,
 *   removeQueued: (pred: (path: string, body: any) => boolean) => Promise<void>,
 *   setState: (state: 'sending' | 'sent' | 'queued' | 'notSaved' | 'refused' | '') => void,
 *   onStopped?: () => void,
 *   believesSignedIn?: () => boolean,
 *   askNow?: () => void,
 *   fetchImpl?: typeof fetch,
 * }} deps
 */
export function createHelpRequester(deps) {
  const doFetch = deps.fetchImpl ?? ((...a) => fetch(...a));
  /** @type {{ ref: string | undefined, tappedAt: number, timer: any, attempt: number, done: boolean, kept: boolean, askedNow: boolean, anonSent: boolean, onOnline: () => void } | null} */
  let cur = null;
  // L652/L654: log-out and deletion wait here for a request still going (whenSettled). 'sent' = the server said yes;
  // 'stopped' = it ended WITHOUT being sent (a definite refusal, the consent question asked instead, a cancel): the
  // caller must tell him, never carry on as if nothing was asked. A waiter is never the reason anything stops.
  /** @type {((how: 'sent' | 'stopped') => void)[]} */
  let waiters = [];
  /** @type {'sent' | 'stopped' | null} how the current request ended; null while it has not gone (trying, or kept for later) */
  let ended = null;
  const settle = (/** @type {'sent' | 'stopped'} */ how) => { ended = how; const w = waiters; waiters = []; for (const f of w) f(how); if (how === 'stopped') deps.onStopped?.(); };

  async function attempt(run) {
    if (run !== cur || run.done) return;
    clearTimeout(run.timer);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), cfg.attemptTimeoutMs);
    /** @type {'sent' | 'refused' | 'ask' | undefined} undefined: try again on schedule */
    let outcome;
    try {
      const body = { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true } : {}), attemptedSeconds: Math.round((Date.now() - run.tappedAt) / 1000) };
      const res = await doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      let json;
      try { json = await res.json(); } catch { /* not JSON (a proxy's page): no reason to read */ }
      // L656 (operator, 1 Dec: "do both"): OUR server answered, but could not tell who he is (its session lookup failed:
      // 503 'unavailable', or 401 'signed_out' while this page believes he is signed in). The identified request stays
      // and is tried again as before; once per request, an ANONYMOUS copy goes now, so the team hears at once (no name).
      if (!run.anonSent && ((res.status === 503 && json?.reason === 'unavailable') || (res.status === 401 && json?.reason === 'signed_out' && deps.believesSignedIn?.()))) {
        run.anonSent = true;
        sendAnonymous(run).catch(() => {});
      }
      const answer = classifyAnswer(res.status, json); // L163: a proxy's page is never "sent" or "refused"
      if (answer === 'sent') outcome = 'sent';
      else if (answer === 'refused' && res.status === 403 && json?.reason === 'consent_required' && !run.askedNow) outcome = 'ask'; // L133: the phone thought the switch was on
      else if (answer === 'refused') outcome = 'refused'; // a definite no from OUR server: never retried, never kept
    } catch { /* no signal, a timeout: try again on schedule */ }
    finally { clearTimeout(t); }
    if (run !== cur || run.done) return;
    if (outcome === 'sent' || outcome === 'refused' || outcome === 'ask') {
      finish(run);
      // L656 (operator 1 Dec: "option 1 + or try again"): a refusal is said under the numbers; the consent question is its own
      deps.setState(outcome === 'sent' ? 'sent' : outcome === 'refused' ? 'refused' : '');
      if (outcome === 'ask') deps.askNow?.(); // L133: ask him in the moment instead of falling silent
      await deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref).catch(() => {});
      settle(outcome === 'sent' ? 'sent' : 'stopped'); // after the kept copy is gone, so a waiter never sees a stale copy
      return;
    }
    run.attempt++;
    deps.setState(run.kept ? 'queued' : 'notSaved');
    if (run.attempt < cfg.attemptsAtSeconds.length) schedule(run);
    else {
      finish(run); // A is spent; B (the kept copy) still goes when there is signal
      // L655 (gate 5): with no kept copy, nothing will ever try it again: it is over, unsent. Waiters are told 'stopped',
      // never left believing "this phone keeps trying".
      if (!run.kept) settle('stopped');
    }
  }

  /** L656: the anonymous copy (no consent flag, so the server attaches no identity: the help path's old fail-open). Its own
   *  ref, derived from his, so a retry of it is one ticket; it never settles his identified request. */
  async function sendAnonymous(run) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), cfg.attemptTimeoutMs);
    try {
      const body = { source: 'help', hint: 'not_safe', clientRef: anonRef(run.ref), attemptedSeconds: Math.round((Date.now() - run.tappedAt) / 1000) };
      await doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
    } finally { clearTimeout(t); }
  }

  function schedule(run) {
    const base = cfg.attemptsAtSeconds[run.attempt] - cfg.attemptsAtSeconds[run.attempt - 1];
    const jitter = base * cfg.jitterFraction * (Math.random() * 2 - 1);
    run.timer = setTimeout(() => attempt(run), Math.max(0, (base + jitter) * 1000));
  }

  function finish(run) {
    run.done = true;
    clearTimeout(run.timer);
    window.removeEventListener('online', run.onOnline);
  }

  return {
    /** Called right after the numbers are on screen. */
    /** @param {{ askedNow?: boolean }} [opts] L133: he said Yes to the question asked in the moment (no standing switch) */
    async start(opts = {}) {
      if (cur && !cur.done) return; // one request at a time: a second tap is the same request
      const run = { ref: newClientRef(), tappedAt: Date.now(), timer: null, attempt: 0, done: false, kept: false, askedNow: opts.askedNow === true, anonSent: false, onOnline: () => {} };
      run.onOnline = () => attempt(run);
      cur = run;
      ended = null;
      window.addEventListener('online', run.onOnline);
      deps.setState('sending');
      // B first, so the request is safe on the phone before the first network attempt can fail or the app close
      try {
        await deps.enqueue(TICKET, { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true } : {}), tappedAt: run.tappedAt });
        run.kept = true;
      } catch { /* not kept: run.kept stays false */ }
      await attempt(run);
    },
    /** The queue's own flush delivered or refused the kept copy (same ref): the in-app attempts stop. @param {string} ref @param {boolean} sent */
    settledByQueue(ref, sent) {
      if (!cur || cur.ref !== ref) return;
      finish(cur);
      deps.setState(sent ? 'sent' : 'refused');
      settle(sent ? 'sent' : 'stopped');
    },
    /**
     * L654: is a request of this page still unsent? True while it is being tried on the schedule OR is only kept for
     * later, whether or not the phone could keep a copy ('notSaved' is still being tried: gate 4 found it was missed).
     */
    active() { return Boolean(cur) && !ended; },
    /**
     * L656 (gate 6; operator 30 Nov "One more try first"): one real attempt NOW, even after the schedule is spent. Resolves
     * when that attempt has its answer (or its own time limit). Cancels nothing.
     */
    async tryNow() {
      if (!cur || ended) return;
      const run = cur;
      run.done = false;
      await attempt(run);
    },
    /** L656: the anonymous copy, alone: for a request he started while his log-out was ending the session (operator 1 Dec:
     *  "Hold the log-out for it"), which can no longer go as his */
    async sendAnonymousNow() {
      if (!cur || ended === 'sent') return false;
      const run = cur;
      try { await sendAnonymous(run); return true; } catch { return false; }
    },
    /** L655: is the current request kept on this phone (so it can still go later)? false when it could not be kept */
    kept() { return Boolean(cur?.kept); },
    /**
     * L652 (operator, 29 Nov: a help request in flight at log-out — "Let it complete"): wait up to `ms` for the current
     * request to end. 'none': nothing is in flight; 'sent': the server took it while we waited; 'stopped': it ended
     * without being sent (refused, or the consent question was asked instead); 'pending': it has still not gone.
     * Cancels nothing. @param {number} ms @returns {Promise<'none' | 'sent' | 'stopped' | 'pending'>}
     */
    whenSettled(ms) {
      if (!cur || ended) return Promise.resolve('none');
      return new Promise((resolve) => {
        const t = setTimeout(() => { waiters = waiters.filter((f) => f !== done); resolve('pending'); }, ms);
        const done = (/** @type {'sent' | 'stopped'} */ how) => { clearTimeout(t); resolve(how); };
        waiters.push(done);
      });
    },
    /** Sign-out, deletion, wipe: nothing more is sent. */
    cancel() {
      if (cur) finish(cur);
      cur = null;
      deps.setState('');
      settle('stopped');
    },
  };
}
