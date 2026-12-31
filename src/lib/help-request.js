import { attemptsAtSeconds, attemptTimeoutMs, jitterFraction, keepWaitMs, samePressMinutes } from '../../config/crisis-retry.v0.json';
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
 *   setState: (state: 'sending' | 'sent' | 'sentNoName' | 'sentNoReply' | 'sentOnly' | 'queued' | 'notYet' | 'notSaved' | 'signedOut' | 'refused' | '') => void,
 *   pageHandle?: () => string,
 *   whoIsHere?: () => string,
 *   askNow?: () => void,
 *   fetchImpl?: typeof fetch,
 * }} deps
 */
export function createHelpRequester(deps) {
  const doFetch = deps.fetchImpl ?? ((...a) => fetch(...a));
  /** @type {{ ref: string | undefined, tappedAt: number, timer: any, attempt: number, done: boolean, kept: boolean, busy?: boolean, over?: boolean, gone?: boolean, taken?: boolean, sent?: boolean, went?: boolean, late?: boolean, unsure?: boolean, nextRef?: string, seen?: string, saving?: Promise<unknown>, page?: string, by?: string, askedNow: boolean, notHim: boolean, onOnline: () => void } | null} */
  let cur = null;

  async function attempt(run) {
    if (run !== cur || run.done) return;
    clearTimeout(run.timer);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), attemptTimeoutMs);
    run.busy = true;
    let outcome = 'retry', line, second, onTap;
    const next = run.nextRef;
    // F307: a page opened with no signal never learnt his name, so it can't tell MCSA whose request this is. Somebody else is named on this phone since he
    // pressed: it goes without a name, never as that man's. Asked at every try, with no wait
    const now = run.page ? '' : deps.whoIsHere?.();
    if (now && now !== run.by) { run.notHim = true; run.askedNow = false; }
    const asHim = !run.notHim;
    try {
      const body = { source: 'help', hint: 'not_safe', clientRef: run.ref, nextRef: run.nextRef, consented: true, ...(run.askedNow ? { askedNow: true } : {}), ...(asHim ? {} : { notHim: true }), attemptedSeconds: Math.round((Date.now() - run.tappedAt) / 1000), pageHandle: run.page || deps.pageHandle?.() || undefined };
      // F318: keepalive: Safari cuts off what is on its way when he taps a number, and every browser when he leaves the page; this one still arrives.
      // Safari then never tells the page: so after such a tap it is asked again on the usual time, beside the first. One clientRef: one request
      const send = () => doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true, signal: ctrl.signal });
      const first = send();
      const res = await Promise.any([first, new Promise((ok, no) => {
        first.catch(no);
        onTap = (/** @type {Event} */ e) => { if (!/** @type {Element} */ (e.target)?.closest?.('a[href^="tel:"], a[href^="sms:"], a[href^="https://wa.me/"]')) return; clearTimeout(second); second = setTimeout(() => ok(send()), attemptsAtSeconds[1] * 1000); };
        globalThis.addEventListener?.('click', onTap, true);
      })]);
      const json = await res.json().catch(() => null);
      const answer = classifyAnswer(res.status, json); // L163: a proxy's page is never "sent" or "refused"
      if (answer === 'sent') { outcome = json.again === true && !run.notHim ? 'again' : 'sent'; line = json.line; if (json.ref) run.seen = json.ref; } // F41, F43: how it went, when it did not go as his
      else if (answer === 'refused' && res.status === 403 && json?.reason === 'consent_required' && !run.askedNow) outcome = 'ask'; // L133: the phone thought the switch was on
      else if (answer === 'refused') outcome = 'refused'; // a definite no from OUR server: never retried, never kept
    } catch { /* no signal, a timeout: try again on schedule */ }
    finally { clearTimeout(t); clearTimeout(second); if (onTap) globalThis.removeEventListener?.('click', onTap, true); run.busy = false; }
    if (run !== cur || run.done) return;
    if (next !== run.nextRef) { void attempt(run); return; } // F903: this answers his first press; he has pressed again since
    if (asHim && run.notHim) { void attempt(run); return; } // N20: he said it isn't him while this copy was on its way: again, without the name
    if (outcome === 'again') went(run, line);
    if (outcome === 'sent' || outcome === 'refused' || outcome === 'ask') {
      run.over = true; // answered, not merely out of attempts
      run.sent = outcome === 'sent';
      finish(run);
      if (outcome === 'sent' || !run.went) deps.setState(outcome === 'sent' ? (line ?? 'sent') : outcome === 'refused' ? 'refused' : ''); // F335: a no is said, never silence; 'ask' has its own question
      if (outcome === 'ask' && !run.went) deps.askNow?.(); // L133: ask him in the moment instead of falling silent
      await unkeep(run).catch(() => {});
      return;
    }
    run.attempt++;
    if (!run.went) deps.setState(where(run));
    if (run.attempt < attemptsAtSeconds.length) schedule(run);
    else finish(run); // A is spent; B (the kept copy) still goes when there is signal, or this page does where nothing is kept
  }

  /** F336 (operator, "do both"): the team has it, without his name, because the server could not tell just now who he is. The page and the kept copy go on, to
   *  put his name to the same request. From here on nothing says that it has not gone. The marked copy is written before the first one goes */
  function went(run, line) {
    if (!run.went) run.saving = Promise.resolve(run.saving).then(async () => {
      if (!run.kept || run.over || run.gone || run.notHim) return;
      await keep(run);
      await deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref && (!b.went || run.over || run.gone || run.notHim));
    }).catch(() => {});
    run.went = true;
    deps.setState(line ?? 'sentNoReply');
  }

  function schedule(run) {
    const base = attemptsAtSeconds[run.attempt] - attemptsAtSeconds[run.attempt - 1];
    const jitter = base * jitterFraction * (Math.random() * 2 - 1);
    run.timer = setTimeout(() => attempt(run), Math.max(0, (base + jitter) * 1000));
  }

  function finish(run) {
    run.done = true;
    clearTimeout(run.timer);
    if (run.kept || run.over || run !== cur) window.removeEventListener('online', run.onOnline);
  }

  /** 'notYet': the phone has not said if it keeps a copy. Only a real no from it is "could not keep it" */
  const where = (run) => run.kept ? 'queued' : run.unsure ? 'notYet' : 'notSaved';
  /** the copy on the phone */
  const keep = (run) => deps.enqueue(TICKET, { source: 'help', hint: 'not_safe', clientRef: run.ref, nextRef: run.nextRef, consented: true, ...(run.askedNow ? { askedNow: true } : {}), ...(run.notHim ? { notHim: true } : run.went ? { went: true } : {}), tappedAt: run.tappedAt });
  const unkeep = (run) => deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref);

  /** F334: writes the copy, however long the phone takes. What became of the request meanwhile decides what becomes of the copy: answered, stopped or logged
   *  out, it goes again, so one press is never two requests. One that a newer press has replaced stays: nobody has answered it. */
  async function save(run) {
    const marked = run.notHim;
    await keep(run);
    if (run.over || run.gone) { await unkeep(run); return; }
    if (run.notHim && !marked) return; // he has said meanwhile that it isn't him: notHim() swaps this copy for a marked one
    run.kept = true; run.unsure = false;
    if (run.late && run === cur) { // he has read that it isn't sent yet
      if (run.done) finish(run); // the kept copy goes when there is signal
      if (!run.busy && !run.went) deps.setState('queued');
    }
  }
  /** F334: a phone's storage may never answer (Safari's has), and his request must not wait for that */
  async function soon(run) {
    let t;
    run.late = await Promise.race([run.saving.then(() => false), new Promise((ok) => { t = setTimeout(() => ok(true), keepWaitMs); })]);
    clearTimeout(t);
    if (!run.late) return;
    run.kept = false; run.unsure = !run.gone; // not known to be kept, nor that it can't be: this page goes on sending it
  }
  /** the phone's real no, or a copy that may not stay: said only where he has read the other */
  function notKept(run) {
    run.kept = false;
    if (!run.unsure) return;
    run.unsure = false;
    if (run === cur && !run.over && !run.gone && !run.busy && !run.went) deps.setState('notSaved');
  }

  const spent = () => Boolean(cur && cur.done && !cur.busy && !cur.over && !cur.went && !cur.gone);
  /** F903: he presses again just after every try went unanswered. The first may have arrived, so it is the same request, a whole round of tries again. It carries a
   *  second reference: if the team has closed the first one, the server makes a new request of it, with its own alert */
  async function pressAgain(run, askedNow) {
    run.done = false; run.attempt = 0; run.unsure = false;
    if (askedNow) run.askedNow = true;
    window.addEventListener('online', run.onOnline);
    deps.setState('sending');
    const was = run.kept;
    // the copy on the phone gets it too, before the old one goes
    run.saving = Promise.resolve(run.saving).then(async () => { await save(run); await deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref && !b.nextRef); })
      .catch(() => { if (was && !run.gone) run.kept = true; else notKept(run); });
    await soon(run);
    await attempt(run);
  }

  return {
    /** F903: he is back on this page and every try was spent without an answer: the same request goes once more. No timer, no loop */
    back() { if (cur && spent()) { cur.done = false; void attempt(cur); } },
    /** the one-time reference of the request on this page */
    ref: () => cur?.seen ?? cur?.ref,
    /** still going: another press is this same request */
    open: () => Boolean(cur && !cur.done && !cur.went),
    /** F305: a request on this page that MCSA has not answered, its tries spent or not: this page still sends it when signal is back */
    unanswered: () => Boolean(cur && !cur.over && !cur.went),
    /** F305: it was kept on the phone, and a log-out in another tab took that copy (keptIsGone) */
    taken: () => Boolean(cur?.taken),
    /**
     * N20: "I'm not <handle>", said after it went, or was kept, under that name. The same request (same reference), marked.
     * The copy on the phone is swapped for a marked one first, so it can never go later under that name.
     */
    async notHim() {
      const run = cur;
      if (!run || run.notHim) return;
      run.notHim = true;
      run.askedNow = false;
      run.over = run.sent = run.late = run.unsure = false; // an answer under that name is not the last word
      if (!run.busy && !run.went) deps.setState('sending');
      // once another tab has logged him out (keptIsGone), nothing is kept on this phone again. The first copy may still be on its way to the phone: this comes after it
      run.saving = Promise.resolve(run.saving).then(async () => { await unkeep(run); run.kept = false; if (!run.gone && !run.over) await save(run); }).catch(() => notKept(run));
      await soon(run);
      if (run !== cur) return;
      run.done = false; // also while a copy is on its way: the queue may have delivered the first one meanwhile, and called it done
      window.addEventListener('online', run.onOnline); // finish() may have taken it away; added twice it still counts once
      if (run.busy) return; // the copy on its way sees the mark when it lands, and goes again without the name
      await attempt(run);
    },
    /** Called right after the numbers are on screen. */
    /** @param {{ askedNow?: boolean, notHim?: boolean }} [opts] L133: he said Yes to the question asked in the moment (no standing switch); N20: he is not the man signed in here */
    async start(opts = {}) {
      if (cur && !cur.done && !cur.went) return; // one request at a time: a second tap is the same request
      if (cur && spent() && !cur.nextRef && !cur.notHim && !opts.notHim && (deps.whoIsHere?.() || '') === cur.by && Date.now() - cur.tappedAt < samePressMinutes * 60_000 && (cur.nextRef = newClientRef())) return pressAgain(cur, opts.askedNow === true);
      const run = { ref: newClientRef(), tappedAt: Date.now(), page: deps.pageHandle?.() || '', by: deps.whoIsHere?.() || '', timer: null, attempt: 0, done: false, kept: false, over: false, gone: false, askedNow: opts.askedNow === true && !opts.notHim, notHim: opts.notHim === true, onOnline: () => {} };
      run.onOnline = () => { if (!run.kept && !run.over) run.done = false; attempt(run); };
      if (cur) { window.removeEventListener('online', cur.onOnline); clearTimeout(cur.timer); }
      cur = run;
      window.addEventListener('online', run.onOnline);
      deps.setState('sending');
      // B first, so the request is safe on the phone before the first network attempt can fail or the app close
      run.saving = save(run).catch(() => notKept(run));
      await soon(run);
      await attempt(run);
    },
    /** The queue's own flush delivered or refused the kept copy (same ref): the in-app attempts stop. */
    /** @param {string | undefined} ref @param {boolean} sent @param {any} [line] @param {any} [body] the copy that was answered @param {string} [seen] F903: the request it became */
    settledByQueue(ref, sent, line, body, seen) {
      if (!cur || cur.ref !== ref) return false;
      if (cur.notHim && !body?.notHim) return true; // N20: that was the first copy, under a name he has since said is not his: the marked one is still to go
      if (cur.nextRef && !body?.nextRef) return true; // F903: that was his first press; the new one is still to go
      if (seen) cur.seen = seen;
      if (cur.sent && !sent) return true; // the team has it: a no to the copy changes nothing
      cur.over = true; // answered: never again when signal is back
      cur.sent = sent;
      finish(cur);
      if (sent || !cur.went) deps.setState(sent ? (line ?? 'sent') : 'refused');
      if (cur.went) void unkeep(cur).catch(() => {}); // F336: the marked copy may have been written after the queue was read
      return true;
    },
    /** F41: the kept copy was refused because another man is signed in now, and is gone. The live request, which goes without
     *  a name, is the one that counts: if its attempts were spent, it is tried once more. True = it was this page's request.
     *  @param {string | undefined} ref */
    notHisSession(ref) {
      if (!cur || cur.ref !== ref) return false;
      if (cur.kept && !cur.over && !cur.went) deps.setState('signedOut'); // F304: the copy is gone: never "saved" from here on
      cur.kept = false;
      if (cur.done && !cur.over) { cur.done = false; void attempt(cur); }
      return true;
    },
    /** F300: the kept copy was not taken because nobody is signed in now. It stays on the phone. Pressed on this page: the live request,
     *  which goes without a name, is tried once more if its attempts were spent. True = it was this page's request.
     *  @param {string | undefined} ref */
    sessionOver(ref) {
      if (!cur || cur.ref !== ref) return false;
      if (cur.done && !cur.over) { cur.done = false; void attempt(cur); }
      return true;
    },
    /** F43: signal is back and the server says he is signed out. He pressed it on this page: it goes now, without a name.
     *  One already on its way is left alone, so this never makes a second request. */
    goNow() {
      if (!cur || cur.busy || cur.went) return Promise.resolve();
      deps.setState('sending');
      cur.done = false;
      return attempt(cur);
    },
    /** F261: another tab logged him out, and what this phone kept is gone with it. He is told so, never "saved"; this open page still
     *  tries, and again when signal is back. */
    keptIsGone() {
      const run = cur;
      if (!run) return;
      run.gone = true;
      if (run.over) return;
      const was = run.kept || run.unsure;
      run.kept = run.unsure = false;
      if (!was) return; // not kept yet: start() sees it
      run.taken = true;
      if (run.done) window.addEventListener('online', run.onOnline);
      if (!run.went) deps.setState(run.busy ? 'sending' : 'notSaved'); // on its way just now: never "saved"
    },
    /** Sign-out, deletion, wipe: nothing more is sent. */
    cancel() {
      const was = cur;
      cur = null; // nothing of it listens for signal any more
      if (was) { was.gone = true; finish(was); } // a copy still on its way to the phone goes again
      deps.setState('');
    },
  };
}
