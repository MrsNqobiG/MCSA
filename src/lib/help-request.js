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
 * every attempt); a wipe (cancel()), which since L652–L654 a log-out or deletion reaches only after the request was sent,
 * refused, or he chose "Log out anyway" / "Delete anyway"; the page closing.
 */
const TICKET = '/api/crisis/tickets';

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
  // L652/L654: log-out and deletion wait here for a request still going (whenSettled). 'sent' = the server said yes;
  // 'stopped' = it ended WITHOUT being sent (a definite refusal, the consent question asked instead, a cancel): the
  // caller must tell him, never carry on as if nothing was asked. A waiter is never the reason anything stops.
  /** @type {((how: 'sent' | 'stopped') => void)[]} */
  let waiters = [];
  /** @type {'sent' | 'stopped' | null} how the current request ended; null while it has not gone (trying, or kept for later) */
  let ended = null;
  const settle = (/** @type {'sent' | 'stopped'} */ how) => { ended = how; const w = waiters; waiters = []; for (const f of w) f(how); };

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
      const answer = classifyAnswer(res.status, json); // L163: a proxy's page is never "sent" or "refused"
      if (answer === 'sent') outcome = 'sent';
      else if (answer === 'refused' && res.status === 403 && json?.reason === 'consent_required' && !run.askedNow) outcome = 'ask'; // L133: the phone thought the switch was on
      else if (answer === 'refused') outcome = 'refused'; // a definite no from OUR server: never retried, never kept
    } catch { /* no signal, a timeout: try again on schedule */ }
    finally { clearTimeout(t); }
    if (run !== cur || run.done) return;
    if (outcome === 'sent' || outcome === 'refused' || outcome === 'ask') {
      finish(run);
      deps.setState(outcome === 'sent' ? 'sent' : '');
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
      ended = null;
      window.addEventListener('online', run.onOnline);
      deps.setState('sending');
      // B first, so the request is safe on the phone before the first network attempt can fail or the app close
      try {
        await deps.enqueue(TICKET, { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true } : {}), tappedAt: run.tappedAt });
        run.kept = true;
      } catch { run.kept = false; }
      await attempt(run);
    },
    /** The queue's own flush delivered or refused the kept copy (same ref): the in-app attempts stop. */
    settledByQueue(ref, sent) {
      if (!cur || cur.ref !== ref) return;
      finish(cur);
      deps.setState(sent ? 'sent' : '');
      settle(sent ? 'sent' : 'stopped');
    },
    /**
     * L654: is a request of this page still unsent? True while it is being tried on the schedule OR is only kept for
     * later, whether or not the phone could keep a copy ('notSaved' is still being tried: gate 4 found it was missed).
     */
    active() { return Boolean(cur) && !ended; },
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
