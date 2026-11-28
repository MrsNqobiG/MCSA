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
 * Q1: the one decision on our server's answer to a help request, for the in-app attempt AND the kept copy sent at a
 * flush (MockupApp sendQueued), so the two can never treat the same answer differently.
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
 *   setState: (state: 'sending' | 'sent' | 'queued' | 'notSaved' | '') => void,
 *   askNow?: () => void,
 *   fetchImpl?: typeof fetch,
 * }} deps
 */
export function createHelpRequester(deps) {
  const doFetch = deps.fetchImpl ?? ((...a) => fetch(...a));
  /** @type {{ ref: string | undefined, tappedAt: number, timer: any, attempt: number, done: boolean, kept: boolean, askedNow: boolean, onOnline: () => void } | null} */
  let cur = null;

  async function attempt(run) {
    if (run !== cur || run.done) return;
    clearTimeout(run.timer);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), cfg.attemptTimeoutMs);
    let outcome = 'retry';
    try {
      const body = { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true } : {}), attemptedSeconds: Math.round((Date.now() - run.tappedAt) / 1000) };
      const res = await doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      const json = await res.json().catch(() => null);
      outcome = ticketOutcome(res.status, json, run.askedNow);
    } catch { /* no signal, a timeout: try again on schedule */ }
    finally { clearTimeout(t); }
    if (run !== cur || run.done) return;
    if (outcome === 'sent' || outcome === 'refused' || outcome === 'ask') {
      finish(run);
      deps.setState(outcome === 'sent' ? 'sent' : '');
      if (outcome === 'ask') deps.askNow?.(); // L133: ask him in the moment instead of falling silent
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
    /** @param {{ askedNow?: boolean }} [opts] L133: he said Yes to the question asked in the moment (no standing switch) */
    async start(opts = {}) {
      if (cur && !cur.done) return; // one request at a time: a second tap is the same request
      const run = { ref: newClientRef(), tappedAt: Date.now(), timer: null, attempt: 0, done: false, kept: false, askedNow: opts.askedNow === true, onOnline: () => {} };
      run.onOnline = () => attempt(run);
      cur = run;
      window.addEventListener('online', run.onOnline);
      deps.setState('sending');
      // B first, so the request is safe on the phone before the first network attempt can fail or the app close
      try {
        await deps.enqueue(TICKET, { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true } : {}), tappedAt: run.tappedAt });
        run.kept = true;
      } catch { run.kept = false; }
      await attempt(run);
    },
    /**
     * The queue's own flush settled the kept copy: the in-app attempts for it (same ref) stop. Q1: 'ask' (his switch is
     * off on the server) asks him in the moment, as the in-app attempt does (L133), even for a request kept before
     * this app opened: a refused help request is never deleted with nothing said.
     * @param {string | undefined} ref @param {'sent' | 'ask' | 'refused'} outcome
     */
    settledByQueue(ref, outcome) {
      if (cur && cur.ref === ref) {
        finish(cur);
        deps.setState(outcome === 'sent' ? 'sent' : '');
      }
      if (outcome === 'ask') deps.askNow?.();
    },
    /** Sign-out, deletion, wipe: nothing more is sent. */
    cancel() {
      if (cur) finish(cur);
      cur = null;
      deps.setState('');
    },
  };
}
