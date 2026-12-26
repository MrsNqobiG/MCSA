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
 * @param {{
 *   enqueue: (path: string, body: any) => Promise<void>,
 *   removeQueued: (pred: (path: string, body: any) => boolean) => Promise<void>,
 *   markWent?: (ref: string) => Promise<void>,
 *   setState: (state: 'sending' | 'sent' | 'sentNoName' | 'sentNoReply' | 'sentOnly' | 'queued' | 'notSaved' | 'refused' | '') => void,
 *   pageHandle?: () => string,
 *   askNow?: () => void,
 *   fetchImpl?: typeof fetch,
 * }} deps
 */
export function createHelpRequester(deps) {
  const doFetch = deps.fetchImpl ?? ((...a) => fetch(...a));
  /** @type {{ ref: string | undefined, tappedAt: number, timer: any, attempt: number, done: boolean, kept: boolean, busy?: boolean, over?: boolean, gone?: boolean, went?: boolean, askedNow: boolean, onOnline: () => void } | null} */
  let cur = null;

  async function attempt(run) {
    if (run !== cur || run.done) return;
    clearTimeout(run.timer);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), cfg.attemptTimeoutMs);
    run.busy = true;
    let outcome = 'retry', line;
    try {
      const body = { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true } : {}), attemptedSeconds: Math.round((Date.now() - run.tappedAt) / 1000), pageHandle: deps.pageHandle?.() || undefined };
      const res = await doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      const json = await res.json().catch(() => null);
      const answer = classifyAnswer(res.status, json); // L163: a proxy's page is never "sent" or "refused"
      if (answer === 'sent') { outcome = json.again === true ? 'again' : 'sent'; line = json.line; } // F41, F43: how it went, when it did not go as his
      else if (answer === 'refused' && res.status === 403 && json?.reason === 'consent_required' && !run.askedNow) outcome = 'ask'; // L133: the phone thought the switch was on
      else if (answer === 'refused') outcome = 'refused'; // a definite no from OUR server: never retried, never kept
    } catch { /* no signal, a timeout: try again on schedule */ }
    finally { clearTimeout(t); run.busy = false; }
    if (run !== cur || run.done) return;
    if (outcome === 'again') went(run, line);
    if (outcome === 'sent' || outcome === 'refused' || outcome === 'ask') {
      run.over = true; // answered, not merely out of attempts
      finish(run);
      if (outcome === 'sent' || !run.went) deps.setState(outcome === 'sent' ? (line ?? 'sent') : outcome === 'refused' ? 'refused' : ''); // F282: a no is said; 'ask' has its own question. F281: it is with the team, whatever comes after
      if (outcome === 'ask' && !run.went) deps.askNow?.(); // L133: ask him in the moment instead of falling silent
      await deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref).catch(() => {});
      return;
    }
    run.attempt++;
    if (!run.went) deps.setState(run.kept ? 'queued' : 'notSaved');
    if (run.attempt < cfg.attemptsAtSeconds.length) schedule(run);
    else finish(run); // A is spent; B (the kept copy) still goes when there is signal, or this page does where nothing is kept
  }

  /** F281 (operator, 30 Nov, "do both"): the team has it, without his name, because the server could not tell who he is just now. The page and
   *  the kept copy go on, to put his name to the same request; from here on nothing says that it has not gone. @param {any} run @param {string | undefined} line */
  function went(run, line) {
    if (!run.went) void deps.markWent?.(run.ref).catch(() => {});
    run.went = true;
    deps.setState(line ?? 'sentNoReply');
  }

  function schedule(run) {
    const base = cfg.attemptsAtSeconds[run.attempt] - cfg.attemptsAtSeconds[run.attempt - 1];
    const jitter = base * cfg.jitterFraction * (Math.random() * 2 - 1);
    run.timer = setTimeout(() => attempt(run), Math.max(0, (base + jitter) * 1000));
  }

  /** F285: the phone kept it after all, when the request was already on its way. It counts as kept, unless it is settled or no longer his:
   *  then the copy goes again, so one press never becomes two requests. @param {any} run */
  async function keptLate(run) {
    if (run !== cur || run.over || run.gone) return deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref);
    run.kept = true;
    if (run.done) window.removeEventListener('online', run.onOnline); // the kept copy goes when there is signal
    if (run.went) return deps.markWent?.(run.ref);
    if (!run.busy) deps.setState('queued');
  }

  function finish(run) {
    run.done = true;
    clearTimeout(run.timer);
    if (run.kept || run.over || run !== cur) window.removeEventListener('online', run.onOnline);
  }

  return {
    /** Called right after the numbers are on screen. */
    /** @param {{ askedNow?: boolean }} [opts] L133: he said Yes to the question asked in the moment (no standing switch) */
    async start(opts = {}) {
      if (cur && !cur.done) return; // one request at a time: a second tap is the same request
      const run = { ref: newClientRef(), tappedAt: Date.now(), timer: null, attempt: 0, done: false, kept: false, over: false, gone: false, askedNow: opts.askedNow === true, onOnline: () => {} };
      run.onOnline = () => { if (!run.kept && !run.over) run.done = false; attempt(run); };
      if (cur) window.removeEventListener('online', cur.onOnline);
      cur = run;
      window.addEventListener('online', run.onOnline);
      deps.setState('sending');
      // B first, so the request is safe on the phone before the first network attempt can fail or the app close. F285: never for long. A
      // browser may never answer when it is asked for its storage (Safari has), and his request must not wait for that.
      let late = false, timer;
      const keeping = deps.enqueue(TICKET, { source: 'help', hint: 'not_safe', clientRef: run.ref, consented: true, ...(run.askedNow ? { askedNow: true } : {}), tappedAt: run.tappedAt })
        .then(() => (late ? keptLate(run) : void (run.kept = !run.gone))).catch(() => {});
      await Promise.race([keeping, new Promise((ok) => { timer = setTimeout(ok, cfg.keepWaitMs); })]);
      clearTimeout(timer);
      late = true;
      await attempt(run);
    },
    /** The queue's own flush delivered or refused the kept copy (same ref): the in-app attempts stop. */
    /** @param {string | undefined} ref @param {boolean} sent @param {any} [line] */
    settledByQueue(ref, sent, line) {
      if (!cur || cur.ref !== ref) return false;
      cur.over = true; // answered: never again when signal is back
      finish(cur);
      if (sent || !cur.went) deps.setState(sent ? (line ?? 'sent') : 'refused');
      return true;
    },
    /** F41: the kept copy was refused because another man is signed in now, and is gone. The live request, which goes without
     *  a name, is the one that counts: if its attempts were spent, it is tried once more.
     *  @param {string | undefined} ref */
    notHisSession(ref) {
      if (!cur || cur.ref !== ref) return;
      cur.kept = false;
      if (cur.done && !cur.over) { cur.done = false; void attempt(cur); }
    },
    /** F43: signal is back and the server says he is signed out. He pressed it on this page: it goes now, without a name.
     *  One already on its way is left alone, so this never makes a second request. */
    goNow() {
      if (!cur || cur.busy || cur.went) return;
      deps.setState('sending');
      cur.done = false;
      void attempt(cur);
    },
    /** F261: another tab logged him out, and what this phone kept is gone with it. He is told so, never "saved"; this open page still
     *  tries, and again when signal is back. */
    keptIsGone() {
      const run = cur;
      if (!run || run.over) return;
      const was = run.kept;
      run.gone = true;
      run.kept = false;
      if (!was) return; // not kept yet: start() sees it
      if (run.done) window.addEventListener('online', run.onOnline);
      if (!run.went) deps.setState(run.busy ? 'sending' : 'notSaved'); // on its way right now: never "saved"
    },
    /** Sign-out, deletion, wipe: nothing more is sent. */
    cancel() {
      const was = cur;
      cur = null; // nothing of it listens for signal any more
      if (was) { finish(was); }
      deps.setState('');
    },
  };
}
