import cfg from '../../config/crisis-retry.v0.json';
import { newClientRef } from './client-ref.js';
import { classifyAnswer } from './server-answer.js';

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
 * every attempt); sign-out or wipe (cancel()); the page closing.
 */
const TICKET = '/api/crisis/tickets';

/**
 * L324: the FINAL decision on our server's answer to a help request, for the in-app attempt AND the kept copy at a flush
 * (MockupApp sendQueued). The queue's L315 first-ask deferral (a consent move later in the same queue) comes before it.
 * @param {number} status @param {any} json @param {boolean} askedNow he already said Yes to the question asked in the moment
 * @returns {'sent' | 'ask' | 'refused' | 'retry'}
 */
export function ticketOutcome(status, json, askedNow) {
  const answer = classifyAnswer(status, json); // L163: a proxy's page is never "sent" or "refused"
  if (answer === 'sent') return 'sent';
  if (answer === 'refused' && status === 403 && json?.reason === 'consent_required' && !askedNow) return 'ask'; // L133: the phone thought the switch was on
  if (answer === 'refused') return 'refused'; // a definite no from OUR server: never retried, never kept
  return 'retry';
}

/**
 * @param {{
 *   enqueue: (path: string, body: any) => Promise<void>,
 *   removeQueued: (pred: (path: string, body: any) => boolean) => Promise<void>,
 *   setState: (state: 'sending' | 'sent' | 'queued' | 'notSaved' | 'notSent' | 'notSentAsk' | 'notSentUnsaved' | 'notSentAskUnsaved' | '') => void,
 *   askNow?: (pending: { ref: string, tappedAt: number }) => void,
 *   fetchImpl?: typeof fetch,
 * }} deps
 */
export function createHelpRequester(deps) {
  const doFetch = deps.fetchImpl ?? ((...a) => fetch(...a));
  /** @type {{ ref: string | undefined, tappedAt: number, answeredAt: number, timer: any, attempt: number, done: boolean, kept: boolean, askedNow: boolean, onOnline: () => void } | null} */
  let cur = null;
  /** L324: requests he has been asked about (or has answered) in this app open: each is asked at most once */
  const asked = new Set();
  /**
   * @param {string} ref @param {number} tappedAt
   * @param {boolean} saved the request was kept on the phone. @param {boolean} onScreen the line is about this request. L324 gate: "Your saved request…" only then; a request the
   * phone could not keep gets its own line, with no "saved" claim (L397, operator 30 Nov: "Build + mark clinician-unsigned").
   */
  function ask(ref, tappedAt, saved, onScreen) {
    if (asked.has(ref)) return;
    asked.add(ref);
    if (onScreen) deps.setState(saved ? 'notSentAsk' : 'notSentAskUnsaved'); // L324 gate 3: never overwrite the line about ANOTHER request
    deps.askNow?.({ ref, tappedAt });
  }

  async function attempt(run) {
    if (run !== cur || run.done) return;
    clearTimeout(run.timer);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), cfg.attemptTimeoutMs);
    let outcome = 'retry';
    try {
      const body = { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true, answeredSeconds: Math.max(0, Math.round((Date.now() - run.answeredAt) / 1000)) } : {}), attemptedSeconds: Math.round((Date.now() - run.tappedAt) / 1000) };
      const res = await doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      const json = await res.json().catch(() => null);
      outcome = ticketOutcome(res.status, json, run.askedNow);
    } catch { /* no signal, a timeout: try again on schedule */ }
    finally { clearTimeout(t); }
    if (run !== cur || run.done) return;
    if (outcome === 'ask') {
      // L133: ask him in the moment instead of falling silent. The kept copy is deleted: our server has answered (Gate 0.5
      // row 13). A Yes raises a new request with the time of his first tap.
      finish(run);
      await deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref).catch(() => {});
      ask(/** @type {string} */ (run.ref), run.tappedAt, run.kept, true);
      return;
    }
    if (outcome === 'sent' || outcome === 'refused') {
      finish(run);
      deps.setState(outcome === 'sent' ? 'sent' : run.kept ? 'notSent' : 'notSentUnsaved'); // L324/L397: a refusal is always said; "saved" only when it was
      await deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref).catch(() => {});
      return;
    }
    run.attempt++;
    deps.setState(run.kept ? 'queued' : 'notSaved');
    if (run.attempt < cfg.attemptsAtSeconds.length) schedule(run);
    else finish(run); // A is spent; B (the kept copy) still goes when there is signal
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
    /**
     * @param {{ askedNow?: boolean, tappedAt?: number }} [opts] L133: he said Yes to the question asked in the moment (no
     * standing switch). L324: tappedAt, the time of his FIRST tap when the question came from an earlier request, so the
     * on-call person knows how long he has waited; a time in the future or not a number is ignored.
     */
    async start(opts = {}) {
      if (cur && !cur.done) return; // one request at a time: a second tap is the same request
      const now = Date.now();
      const first = Number(opts.tappedAt);
      const run = { ref: newClientRef(), tappedAt: Number.isFinite(first) && first > 0 && first <= now ? first : now, answeredAt: now, timer: null, attempt: 0, done: false, kept: false, askedNow: opts.askedNow === true, onOnline: () => {} };
      run.onOnline = () => attempt(run);
      cur = run;
      window.addEventListener('online', run.onOnline);
      deps.setState('sending');
      // B first, so the request is safe on the phone before the first network attempt can fail or the app close
      try {
        await deps.enqueue(TICKET, { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true, answeredAt: run.answeredAt } : {}), tappedAt: run.tappedAt });
        run.kept = true;
      } catch { run.kept = false; }
      await attempt(run);
    },
    /**
     * The queue's own flush settled the kept copy: the in-app attempts for it (same ref) stop.
     * L324: 'ask' (his switch is off on the server; the flush has kept the copy, marked as waiting) asks him in the
     * moment as the in-app attempt does (L133), with the time of his first tap, even for a request kept before this app
     * opened; at most once per request, and not while ANOTHER request of his is still going (that one is his current
     * ask; the waiting copy is asked about on the next open). 'refused' and 'sent' are said on the line, never blank.
     * @param {string | undefined} ref @param {'sent' | 'ask' | 'refused'} outcome @param {number} [tappedAt]
     */
    settledByQueue(ref, outcome, tappedAt) {
      const mine = Boolean(cur && cur.ref === ref);
      const otherGoing = Boolean(cur && !cur.done && !mine);
      if (mine && cur) finish(cur);
      // L324 gate 3: the line under the numbers is about ONE request: an answer about an older kept copy speaks on it only
      // when no request of this open is on screen (cur is null), never over the line of his current one
      const onScreen = mine || !cur;
      if (outcome === 'ask') {
        if (!otherGoing && ref) ask(ref, Number(tappedAt) || Date.now(), true, onScreen); // a flush answer is always about a kept copy
        return;
      }
      if (onScreen) deps.setState(outcome === 'sent' ? 'sent' : 'notSent');
    },
    /** L324: he answered the question about this request (Yes or No): never asked about it again. @param {string} ref */
    answered(ref) { asked.add(ref); },
    /** Sign-out, deletion, wipe: nothing more is sent. */
    cancel() {
      if (cur) finish(cur);
      cur = null;
      deps.setState('');
    },
  };
}
