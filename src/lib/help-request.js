import { attemptsAtSeconds, attemptTimeoutMs, jitterFraction, keepWaitMs, samePressMinutes } from '../../config/crisis-retry.v0.json';
import { newClientRef } from './client-ref.js';
import { answeredFor, pressedAgo, saidAt, secondsSince } from './offline-queue.js';
import { classifyAnswer, mayHaveArrived } from './server-answer.js';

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
/** F334: he never waits longer than keepWaitMs for the phone's store (Safari's has been seen never to answer): his request goes, and the copy is written meanwhile.
 *  @param {Promise<unknown>} saving @returns {Promise<boolean>} false: not yet */
const soonEnough = (saving) => { let t = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined); return Promise.race([saving.then(() => true), new Promise((/** @type {(yes: boolean) => void} */ ok) => { t = setTimeout(() => ok(false), keepWaitMs); })]).finally(() => clearTimeout(t)); };
/** What is true of a request that is stopped now. @param {{ told?: boolean, unsure?: boolean, busy?: boolean, notHim?: boolean, went?: boolean } | null} run @returns {'sentNamed' | 'sentNoReply' | 'sentOnly' | 'notSure' | 'signedOut'} */
const endOf = (run) => run?.went ? 'sentNoReply' : run?.told ? (run.notHim ? 'sentNamed' : 'sentOnly') : run?.unsure || run?.busy ? 'notSure' : 'signedOut';
/** His request has not been answered yet: a log-out waits for it, and a second press is the same request. */
export const WAITING = ['sending', 'notYet', 'notYetOther', 'queued', 'queuedOurs', 'queuedOther', 'queuedNotSure', 'nameStays'];

/**
 * The one place that chooses what he is told while it has not been taken. "Not sent" only where that is certain, "no connection" only
 * where the phone itself said so before the try, "could not keep it" only where the phone said that (F334).
 * @param {{ kept: boolean, done?: boolean, unsure?: boolean, heard?: boolean, ours?: boolean, told?: boolean, silent?: boolean }} run */
const lineOf = (run) => run.told ? (run.done && !run.kept ? 'sentNamed' : 'nameStays') // no try is left, so nobody is taking the name off
  : run.kept ? (run.unsure ? 'queuedNotSure' : run.ours ? 'queuedOurs' : run.heard ? 'queuedOther' : 'queued')
  : run.unsure ? 'notSure' : run.silent ? (run.heard ? 'notYetOther' : 'notYet') : run.heard ? 'notTaken' : 'notSaved';

/**
 * @param {{
 *   enqueue: (path: string, body: any) => Promise<void>,
 *   removeQueued: (pred: (path: string, body: any) => boolean) => Promise<unknown>,
 *   mark?: (ref: string | undefined, marks: Record<string, unknown>) => Promise<unknown>,
 *   version?: () => Promise<string | undefined>,
 *   setState: (state: 'sending' | 'sent' | 'sentNoName' | 'sentNoReply' | 'sentOnly' | 'queued' | 'queuedOurs' | 'queuedOther' | 'queuedNotSure' | 'nameStays' | 'sentNamed' | 'notYet' | 'notYetOther' | 'notSaved' | 'notTaken' | 'notSure' | 'refused' | 'signedOut' | '') => void,
 *   pageHandle?: () => string,
 *   whoIsHere?: () => string,
 *   askNow?: (kept: { clientRef: string | undefined, tappedAt: number | undefined, kept: boolean, unsure?: boolean, crossed?: boolean, pressedAt?: number }) => void,
 *   yeses?: () => number,
 *   noAfter?: (at: number | undefined, yes?: boolean) => boolean,
 *   notDeleted?: (ref: string | undefined) => void,
 *   overNo?: (yesAt: number | undefined) => string | undefined,
 *   parted?: () => void,
 *   fetchImpl?: typeof fetch,
 * }} deps
 */
export function createHelpRequester(deps) {
  const doFetch = deps.fetchImpl ?? ((...a) => fetch(...a));
  /** @typedef {{ ref: string | undefined, tappedAt: number | undefined, timer: any, attempt: number, done: boolean, kept: boolean, busy?: boolean, over?: boolean, wentAt?: number, line?: unknown, gone?: boolean, taken?: boolean, unsure?: boolean, heard?: boolean, ours?: boolean, told?: boolean, silent?: boolean, went?: boolean, nextRef?: string, seen?: string, second?: ReturnType<typeof setTimeout>, page?: string, by?: string, yesAt?: number, answeredAt?: number, pressedAt?: number, shown?: string, ended?: boolean, late?: boolean, saving?: Promise<void>, going?: Promise<void>, wordingVersion?: string, askedNow: boolean, notHim: boolean, onOnline: () => void } Run */
  let cur = /** @type {Run | null} */ (null);
  /** L949, eighteenth review: requests of a man who is not the one here now. Each goes on without a name, with its own tries, and nobody is told anything of it @type {Set<Run>} */
  const apart = new Set();
  /** the last of them, also once it is answered: a press of that man, which waited for "who is here", is told beside it */
  let theirs = /** @type {Run | null} */ (null);
  const live = (/** @type {Run | null} */ run) => run !== null && (run === cur || apart.has(run));
  /** the one with that reference, his or not @param {string | undefined} ref */
  const byRef = (ref) => (cur?.ref === ref ? cur : [...apart].find((r) => r.ref === ref)) ?? null;
  /** what the man here reads: only about the request that is his @param {Run} run @param {Parameters<typeof deps.setState>[0]} st */
  const say = (run, st) => { if (run === cur) deps.setState(st); };
  /** Somebody else is named on this phone than when this request was made. Not where nobody was named then: he may have signed in himself. And not on a page that
   *  knows whose it is: MCSA tells that one @param {Run | null} run */
  const strange = (run) => { const now = run && !run.page && run.by ? deps.whoIsHere?.() : ''; return Boolean(now && now !== run?.by); };
  /** That one goes on by itself from here, without a name, and the man here starts with nothing of his own @param {Run} run */
  function part(run) {
    theirs = run;
    if (run === cur) { cur = null; (deps.parted ?? (() => deps.setState('')))(); }
    if (run.over) return; // answered: nothing is left to go
    run.notHim = true; run.askedNow = run.kept = false; // the copy on the phone is the other man's: the queue deletes it, and this page has to send it
    apart.add(run);
    window.addEventListener('online', run.onOnline);
    if (run.done && !run.busy) { run.done = false; run.attempt = 0; void attempt(run); } // its tries were spent, and it waited for the queue
  }
  /** the ones he said no to: a copy that is written after that goes again @type {Set<string | undefined>} */
  const refused = new Set();
  /** what goes with every try, live or kept */
  const marks = (run) => ({ source: 'help', hint: 'not_safe', clientRef: run.ref, ...(run.nextRef ? { nextRef: run.nextRef } : {}), consented: true, ...(run.askedNow ? { askedNow: true, ...(run.wordingVersion ? { wordingVersion: run.wordingVersion } : {}) } : {}) });

  /** what one try says @param {Run} run @param {boolean} asHim */
  const said = (run, asHim) => {
    const ago = secondsSince(run.tappedAt), over = asHim && (run.askedNow || run.yesAt !== undefined) ? deps.overNo?.(run.yesAt ?? run.tappedAt) : undefined;
    return { ...marks(run), ...(asHim ? saidAt(run.yesAt) : { notHim: true, ...answeredFor(run.answeredAt) }), ...(asHim && deps.noAfter?.(run.yesAt ?? run.tappedAt, run.askedNow || run.yesAt !== undefined) ? { saidNo: true } : over ? { overNo: over } : {}), ...(ago === undefined ? { ageUnknown: true } : { attemptedSeconds: ago }), ...pressedAgo(run.pressedAt), pageHandle: run.page || deps.pageHandle?.() || undefined };
  };

  /** One try now, and what has to follow it at once. Who waits for it waits for all of that. @param {Run} run @returns {Promise<void>} */
  function attempt(run) {
    if (!live(run) || run.done) return Promise.resolve();
    clearTimeout(run.timer);
    return run.going = tryNow(run);
  }
  /** F307: a page opened with no signal never learnt his name, so it can't tell MCSA whose request this is. Somebody else is named on this phone since he
   *  pressed: it goes without a name, never as that man's. Asked at every send, with no wait @param {Run} run */
  function lookWhose(run) {
    const now = run.page ? '' : deps.whoIsHere?.();
    if (strange(run)) part(run);
    else if (now && now !== run.by) { run.notHim = true; run.askedNow = false; }
  }
  async function tryNow(/** @type {Run} */ run) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), attemptTimeoutMs);
    run.busy = true;
    const online = navigator.onLine !== false;
    let outcome = 'retry', line, /** @type {number | undefined} */ status, /** @type {any} */ json = null, /** @type {((e: Event) => void) | undefined} */ onTap;
    lookWhose(run);
    /** what the send that was answered had said: two can be under way @type {{ asHim: boolean, asked: boolean, pressed: number | undefined, yeses: number | undefined }} */
    let then = { asHim: !run.notHim, asked: run.askedNow, pressed: run.pressedAt, yeses: deps.yeses?.() };
    try {
      // F318: keepalive: Safari cuts off what is on its way when he taps a number, and every browser when he leaves the page; this one still arrives.
      // Safari then never tells the page: so after such a tap it is asked again on the usual time, beside the first. One clientRef: one request.
      // The second says what is true by then: he may have said "I'm not him" since, and a request that is over or stopped is not sent again
      const send = async () => {
        const as = { asHim: !run.notHim, asked: run.askedNow, pressed: run.pressedAt, yeses: deps.yeses?.() };
        return { as, res: await doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(said(run, as.asHim)), keepalive: true, signal: ctrl.signal }) };
      };
      const first = send();
      const { as, res } = await Promise.any([first, new Promise((/** @type {(a: ReturnType<typeof send>) => void} */ ok, no) => {
        first.catch(no);
        onTap = (/** @type {Event} */ e) => {
          if (!/** @type {Element} */ (e.target)?.closest?.('a[href^="tel:"], a[href^="sms:"], a[href^="https://wa.me/"]')) return;
          clearTimeout(run.second);
          run.second = setTimeout(() => { if (!live(run) || run.done) return; lookWhose(run); ok(send()); }, attemptsAtSeconds[1] * 1000);
        };
        globalThis.addEventListener?.('click', onTap, true);
      })]);
      then = as;
      status = res.status;
      json = await res.json().catch(() => null);
      const answer = classifyAnswer(res.status, json); // L163: a proxy's page is never "sent" or "refused"
      if (json?.reason === 'with_team') run.told = true; // it is there already, under the name he says is not his
      if (answer === 'sent') { outcome = json.again === true && !run.notHim ? 'again' : 'sent'; line = json.line; if (json.ref) run.seen = json.ref; } // F41, F43: how it went, when it did not go as his
      else if (answer === 'refused' && res.status === 403 && json?.reason === 'consent_required') outcome = 'ask'; // L133: the phone thought the switch was on; or he said no to Crisis features after this yes
      else if (answer === 'refused') outcome = 'refused'; // a definite no from OUR server: never retried, never kept
    } catch { /* no signal, a timeout: try again on schedule */ }
    finally { clearTimeout(t); clearTimeout(run.second); if (onTap) globalThis.removeEventListener?.('click', onTap, true); run.busy = false; }
    if (!live(run) || run.done) return;
    run.heard = status !== undefined;
    run.ours = json?.ok === false; // MCSA itself said no; anything else was something on the way there
    const newer = outcome === 'sent' && Boolean(run.ref) && run.pressedAt !== then.pressed; // he pressed again after this try had left
    if (newer && json.closed === true) { startOver(run); return attempt(run); }
    if (outcome === 'sent') arrived(run, line);
    // this one may have arrived: a later try that surely failed doesn't change that
    else if (mayHaveArrived({ aborted: ctrl.signal.aborted, online, status, json })) run.unsure = true;
    if (outcome === 'again') wentAlone(run, line);
    if (then.asHim && run.notHim) return attempt(run); // N20: he said it isn't him while this copy was on its way: again, without the name
    if (outcome === 'ask' && run.askedNow && !then.asked) return attempt(run); // and the same for his yes: that answer was to a try without it
    if (newer) { pressToTell(run, line); return attempt(run); } // and for a press: this try left before it
    if (outcome === 'sent' || outcome === 'refused' || outcome === 'ask') {
      run.over = true; // answered, not merely out of attempts
      run.ended = outcome !== 'ask'; // a copy that is written after this goes again
      finish(run);
      if (run.shown) { await unkeep(run).catch(() => {}); return; } // the team has it, and he has read that. Only his last press was still to be told
      const his = run === cur;
      if (run.went && outcome !== 'sent') { await unkeep(run).catch(() => {}); return; } // F336: the team has it. Only his name was still to come, and it does not
      say(run, outcome === 'sent' ? (line ?? 'sent') : outcome === 'ask' ? '' : 'refused'); // F335: a no is said, never silence
      // L133: he is asked in the moment instead of falling silent. What is kept on the phone stays until he has answered
      if (outcome === 'ask' && his) deps.askNow?.({ clientRef: run.ref, tappedAt: run.tappedAt, kept: run.kept, unsure: run.unsure === true, ...(run.pressedAt === undefined ? {} : { pressedAt: run.pressedAt }), ...(deps.yeses?.() !== then.yeses ? { crossed: true } : {}) }); // crossed: his yes was taken while this try was under way
      else await unkeep(run).catch(() => {});
      return;
    }
    run.attempt++;
    if (run.attempt < attemptsAtSeconds.length) schedule(run);
    else finish(run);
    tell(run); // A is spent: B (the kept copy) still goes when there is signal, or this page does where nothing is kept
  }

  /** what he reads while it has no answer @param {Run} run */
  const tell = (run) => { if (!run.shown && !run.went) say(run, lineOf(run)); };
  /** F336 (operator, "do both"): the team has it, without his name, because MCSA could not tell just now who he is. This page and the kept copy go on, to put his
   *  name to the same request. From here on nothing says that it has not gone. The copy is marked, so nobody counts it as waiting @param {Run} run @param {any} line */
  function wentAlone(run, line) {
    arrived(run, line);
    if (run.went) return;
    run.went = true;
    run.saving = Promise.resolve(run.saving).then(async () => { if (run.kept && !run.gone && !run.ended && !run.notHim) await deps.mark?.(run.ref, { went: true }); }).catch(() => {});
    say(run, line ?? 'sentNoReply');
  }
  /** The team has his request, but not that he pressed again since: he reads that it was sent, whatever becomes of that, and it goes once more, with all its tries.
   *  @param {Run} run @param {any} [line] */
  function pressToTell(run, line) { run.told = true; run.attempt = 0; run.done = false; if (!run.shown) { run.shown = line ?? 'sent'; say(run, line ?? 'sent'); } }
  /** F903: what was answered is closed, and he has pressed again since: nobody has that press. It goes with all its tries, and he does not read "sent" @param {Run} run */
  function startOver(run) { run.told = run.unsure = run.heard = run.ours = undefined; run.attempt = 0; run.done = false; }
  /** the team has it, since when, and what he reads @param {Run} run @param {any} line */
  function arrived(run, line) { run.told = true; run.wentAt = Date.now(); run.line = line; }
  /** It went after that press, which was still waiting for "who is signed in here": nobody has been told of the press. @param {number | undefined} at */
  const wentSince = (at, run = cur) => Boolean(run?.over && run.told && run.ref && at !== undefined && (run.wentAt ?? -Infinity) >= at && (run.pressedAt ?? -Infinity) < at);
  /** where a press of the man who is not here any more belongs */
  const hisRun = () => (cur && (strange(cur) || !theirs) ? cur : theirs);
  /** he pressed once more, now or at `at`. Not while its first try is under way: that is the same moment, also for two taps that both waited for who is here @param {Run} run @param {number} [at] */
  const pressed = (run, at) => { if (!run.attempt && !run.done && (at === undefined || Math.abs(at - (run.tappedAt ?? -Infinity)) < attemptTimeoutMs)) return false; run.pressedAt = at ?? Date.now(); run.attempt = 0; if (run.ref) run.nextRef ??= newClientRef(); return true; }; // F903: nextRef: the team may have closed the first one by now. Then this press is a new request, with its own alert

  function schedule(run) {
    const base = attemptsAtSeconds[run.attempt] - attemptsAtSeconds[run.attempt - 1];
    const jitter = base * jitterFraction * (Math.random() * 2 - 1);
    run.timer = setTimeout(() => attempt(run), Math.max(0, (base + jitter) * 1000));
  }

  function finish(run) {
    run.done = true;
    if (run.over) apart.delete(run);
    clearTimeout(run.timer); clearTimeout(run.second);
    if (run.kept || run.over || !live(run)) window.removeEventListener('online', run.onOnline);
  }

  /** the copy on the phone */
  const keep = (run) => deps.enqueue(TICKET, { ...marks(run), ...(run.notHim ? { notHim: true } : run.went ? { went: true } : {}), tappedAt: run.tappedAt, ...(run.yesAt === undefined ? {} : { yesAt: run.yesAt }), ...(run.answeredAt === undefined ? {} : { answeredAt: run.answeredAt }), ...(run.pressedAt === undefined ? {} : { pressedAt: run.pressedAt }) });
  /** What he has said since the copy was written is written into it, or closing the app now would lose it. The try on its way never waits for that @param {Run} run */
  function note(run) {
    run.saving = Promise.resolve(run.saving).then(async () => {
      if (run.kept && !run.gone && !run.ended) await deps.mark?.(run.ref, { pressedAt: run.pressedAt, ...(run.nextRef ? { nextRef: run.nextRef } : {}), ...(run.askedNow ? { askedNow: true, yesAt: run.yesAt, ...(run.wordingVersion ? { wordingVersion: run.wordingVersion } : {}) } : {}) });
    }).catch(() => {});
  }
  const unkeep = (run) => deps.removeQueued((p, b) => p === TICKET && b?.clientRef === run.ref);

  /** Writes the copy, however long the phone takes. What has become of the request by then decides what becomes of the copy: answered, stopped or logged out, it goes
   *  again; one that a newer press has replaced stays, since nobody has answered it, and so does one that he is being asked about. */
  async function save(run) {
    const marked = run.notHim;
    await keep(run);
    run.silent = false;
    if (run.gone || run.ended) { await unkeep(run); return; }
    if (refused.has(run.ref)) { if (await unkeep(run).catch(() => -1) === -1) deps.notDeleted?.(run.ref); return; }
    if (run.notHim && !marked) return; // he has said meanwhile that it isn't him: notHim() takes this copy out, and keeps a marked one
    if (!apart.has(run)) run.kept = true;
    if (run.went && !run.notHim) await deps.mark?.(run.ref, { went: true }); // it went without his name while this was being written
    if (!run.late || run !== cur || run.over) return;
    if (run.done) finish(run); // the kept copy goes when there is signal
    if (!run.busy) tell(run); // he had read that it isn't saved
  }
  /** the phone's real no: said only where he has read that it had not answered @param {Run} run */
  function notKept(run) {
    run.kept = false;
    if (!run.silent) return;
    run.silent = false;
    if (run === cur && !run.over && !run.gone && !run.busy) tell(run);
  }
  /** his request waits a moment for its copy, and then goes. Not known to be kept, nor that it can't be: this page goes on sending it @param {Run} run */
  async function soon(run) { run.late = !(await soonEnough(run.saving ?? Promise.resolve())); if (run.late) run.silent = !run.gone; }

  /** @param {{ ref: string | undefined, tappedAt: number | undefined, askedNow: boolean, notHim: boolean, unsure?: boolean, kept?: boolean, yesAt?: number, answeredAt?: number, pressedAt?: number, wordingVersion?: string }} o */
  function begin(o) {
    const run = { page: deps.pageHandle?.() || '', by: deps.whoIsHere?.() || '', timer: null, attempt: 0, done: false, kept: false, over: false, gone: false, onOnline: () => {}, ...o };
    run.onOnline = () => { if (!run.kept && !run.over) run.done = false; attempt(run); };
    if (cur) { cur.done = true; clearTimeout(cur.timer); clearTimeout(cur.second); window.removeEventListener('online', cur.onOnline); }
    cur = run;
    window.addEventListener('online', run.onOnline);
    deps.setState('sending');
    return run;
  }

  /** its tries were spent, and it has no answer: once more */
  const again = (/** @type {Run} */ run) => { if (run.done && !run.over) { run.done = false; void attempt(run); } };

  /** the words of the question he said yes to; never waited for longer than a moment, and never a reason not to send */
  const wording = () => Promise.race([Promise.resolve().then(() => deps.version?.()).catch(() => undefined), new Promise((ok) => setTimeout(() => ok(undefined), 200))]);

  return {
    /** F903: he is back on this page and every try was spent without an answer: the same request goes once more. No timer, no loop */
    back() { if (cur && !cur.went && !cur.gone && !cur.busy) again(cur); },
    /** the one-time reference of the request on this page, as MCSA knows it */
    ref: () => cur?.seen ?? cur?.ref,
    /** still going: another press is this same request */
    open: () => Boolean(cur && !cur.done && !cur.went),
    /** F305: a request on this page that MCSA has not answered, its tries spent or not: this page still sends it when signal is back */
    unanswered: () => Boolean(cur && !cur.over && !cur.shown && !cur.went),
    /** it can still take a press made at `at` with it: it has no answer, or it went after that press and could not say so @param {number | undefined} at */
    carries: (at) => [cur, theirs].some((run) => (run && !run.over && !run.shown && !run.went) || wentSince(at, run)),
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
      run.attempt = 0; // his tap: all its tries again
      run.shown = undefined;
      run.over = run.ended = run.late = false; // an answer under that name is not the last word
      if (!run.busy && !run.went) deps.setState('sending');
      // once another tab has logged him out (keptIsGone), nothing is kept on this phone again. The first copy may still be being written: this comes after it
      run.saving = Promise.resolve(run.saving).then(async () => { await unkeep(run); run.kept = false; if (!run.gone && !run.ended) await save(run); }).catch(() => notKept(run));
      await soon(run);
      if (!live(run)) return;
      run.done = false; // also while a copy is on its way: the queue may have delivered the first one meanwhile, and called it done
      window.addEventListener('online', run.onOnline); // finish() may have taken it away; added twice it still counts once
      if (run.busy) return; // the copy on its way sees the mark when it lands, and goes again without the name
      await attempt(run);
    },
    /** Called right after the numbers are on screen. */
    /** @param {{ askedNow?: boolean, notHim?: boolean, at?: number }} [opts] at: when he pressed, where that was before now. L133: he said Yes to the question asked in the moment (no standing switch); N20: he is not the man signed in here */
    async start(opts = {}) {
      if (cur && strange(cur)) part(cur); // the earlier one is another man's: this press is a request of its own
      const same = cur && !cur.over && !cur.went && (!cur.done || (cur.notHim === (opts.notHim === true) && !cur.gone && (secondsSince(cur.tappedAt) ?? Infinity) < samePressMinutes * 60)); // F903: also soon after its last try. A clock put back says nothing about how long ago
      if (cur && same) { // one request at a time: a second press is the same request, tried now
        if (opts.notHim === true && !cur.notHim) { pressed(cur, opts.at); return this.notHim(); }
        const run = cur;
        if (opts.askedNow === true && !run.notHim) { run.askedNow = true; run.yesAt = Date.now(); run.wordingVersion = await wording(); } // his newest yes goes with it, and the words he said it to
        if (run === cur) this.tryAgain(false, opts.at);
        return;
      }
      const notHim = opts.notHim === true;
      /** @type {Run} */
      const run = begin({ ref: newClientRef(), tappedAt: opts.at ?? Date.now(), askedNow: opts.askedNow === true && !notHim, notHim });
      if (run.askedNow) run.wordingVersion = await wording();
      // B first, so the request is safe on the phone before the first network attempt can fail or the app close; but it never waits for a phone that does not answer
      run.saving = save(run).catch(() => notKept(run));
      await soon(run);
      await attempt(run);
    },
    /** MCSA wanted his yes for the request of this page, and he has given it: the same request, with new tries. It counts as sending from here on, so a
     *  press meanwhile is this same one.
     *  @param {{ clientRef?: string, tappedAt: number | undefined, askedNow?: boolean, notHim?: boolean, yesAt?: number, answeredAt?: number, pressedAt?: number, wordingVersion?: string }} b
     *  @param {() => Promise<{ kept: boolean, wordingVersion?: string, later?: Promise<boolean> }>} ready writes his answer into the copy on the phone; kept: there is one, as far as is known. later: the
     *  phone was slow, and says it after all */
    async again(b, ready) {
      const run = /** @type {any} */ (begin({ ref: b.clientRef, tappedAt: b.tappedAt, askedNow: b.askedNow === true, notHim: b.notHim === true, yesAt: b.yesAt, answeredAt: b.answeredAt, pressedAt: b.pressedAt }));
      const is = await ready();
      run.kept = is.kept && !run.gone; run.wordingVersion = is.wordingVersion;
      is.later?.then((yes) => { if (yes) { if (run === cur && !run.gone && !run.over && !run.kept) { run.kept = true; if (!run.busy) tell(run); } } else this.copyGone(run.ref); }, () => {}); // given up: nothing new is known
      await attempt(run);
    },
    /** The kept copy was tried and no answer came: it may have arrived, so this page doesn't say "not sent". @param {string | undefined} ref */
    maybeArrived(ref) {
      if (!cur || cur.ref !== ref || cur.over) return;
      cur.unsure = true;
      if (!cur.busy) tell(cur);
    },
    /** The queue's own flush delivered or refused the kept copy (same ref): the in-app attempts stop. */
    /** @param {string | undefined} ref @param {boolean} sent @param {any} [line] @param {any} [body] the copy that was answered @param {string} [seen] F903: the request it became @param {boolean} [closed] the professional has closed it */
    settledByQueue(ref, sent, line, body, seen, closed = false) {
      const run = byRef(ref);
      if (!run) return false;
      if (seen) run.seen = seen;
      if (run.over && run.told && !sent) return true; // the team has it: a no to the copy changes nothing
      if (run.notHim && !body?.notHim) { // N20: that was the first copy, under a name he has since said is not his: the marked one is still to go
        if (sent && !run.over) { run.told = true; if (!run.busy) tell(run); } // the team has it now, and that name may be on it
        return true;
      }
      // that copy was read before he pressed again: his press is still to be told, from here
      const had = body?.pressedSeconds, ago = secondsSince(run.pressedAt); // -1: a press whose time that copy did not know; one we do know is another one
      if (sent && !run.over && run.ref && run.pressedAt !== undefined && (had === undefined || (had < 0 ? ago !== undefined : had > (ago ?? had)))) {
        run.kept = false;
        if (closed) startOver(run); else pressToTell(run, line);
        window.addEventListener('online', run.onOnline);
        if (closed) say(run, 'sending');
        if (!run.busy) void attempt(run);
        return true;
      }
      run.over = run.ended = true; // answered: never again when signal is back
      if (sent) arrived(run, line);
      finish(run);
      if (!run.shown && (sent || !run.went)) say(run, sent ? (line ?? 'sent') : 'refused');
      if (run.went) void unkeep(run).catch(() => {}); // F336: the mark may have been written after the queue was read
      return true;
    },
    /** The kept copy was not taken for want of his yes. 'other': not this page's request. 'going': it is, and he has said it isn't him: it is on its way
     *  without the name. or the copy was read before his yes was written into it: his yes is on its way, or arrived. 'mine': its tries stop, and he is asked.
     *  @param {string | undefined} ref @param {any} [body] the copy that was answered @returns {'other' | 'going' | 'mine'} */
    noYes(ref, body) {
      const run = byRef(ref);
      if (!run) return 'other';
      if ((run.notHim && !run.over) || (run.askedNow && !body?.askedNow)) { again(run); return 'going'; }
      run.over = true;
      finish(run);
      if (run.went) return 'going'; // the team has it, without his name: nothing to ask
      say(run, '');
      return 'mine';
    },
    /** F41: the kept copy was refused because another man is signed in now, and is gone. The live request, which goes without
     *  a name, is the one that counts: if its attempts were spent, it is tried once more. True = it was this page's request.
     *  @param {string | undefined} ref */
    notHisSession(ref) {
      const run = byRef(ref);
      if (!run || (run.over && !run.told)) return false; // answered, and by a no: this page sends it no more, so the older one's line tells him
      if (run.kept && !run.over && !run.shown && !run.went) say(run, endOf(run)); // F304: the copy is gone: never "saved" from here on
      run.kept = false;
      again(run);
      return true;
    },
    /** F300: the kept copy was not taken because nobody is signed in now. It stays on the phone. Pressed on this page: the live request,
     *  which goes without a name, is tried once more if its attempts were spent. True = it was this page's request.
     *  @param {string | undefined} ref */
    sessionOver(ref) {
      const run = byRef(ref);
      if (!run || (run.over && !run.told)) return false;
      again(run);
      return true;
    },
    /** F43: signal is back and the server says he is signed out. He pressed it on this page: it goes now, without a name.
     *  One already on its way is left alone, so this never makes a second request: who waits for this waits for that one. */
    goNow() {
      if (!cur || (cur.went && !cur.notHim)) return Promise.resolve();
      if (cur.busy) return cur.going ?? Promise.resolve();
      if (!cur.shown && !cur.went) deps.setState('sending');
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
      const was = run.kept || run.silent;
      run.kept = run.silent = false;
      if (!was) return; // not kept yet: start() sees it
      run.taken = true;
      if (run.done) window.addEventListener('online', run.onOnline);
      if (!run.busy) tell(run); else if (!run.shown && !run.went) say(run, 'sending'); // on its way just now: never "saved"
    },
    /** the reference of this page's request, where the phone keeps a copy of it that has no answer yet */
    keptRef: () => (cur?.kept && !cur.over && !cur.went ? cur.ref : undefined),
    /** The phone was read, and that copy is not there: another tab sent it, or the phone lost it. Nobody told this page, so it goes from here, and again when
     *  signal is back. Sent before, it is still one request: MCSA knows it by its reference. @param {string | undefined} ref */
    copyGone(ref) {
      const run = cur;
      if (!run || run.ref !== ref || !run.kept || run.over) return;
      run.kept = false;
      window.addEventListener('online', run.onOnline); // finish() may have taken it away
      void this.goNow();
    },
    /** He said no to this one: a copy still being written is not left on the phone. @param {string | undefined} ref */
    refused(ref) { refused.add(ref); },
    /** He presses once more. The request on this page, if MCSA has not answered it, is this same one, and is tried now: however old it is while it is still being
     *  tried, and for some minutes after its last try. @param {boolean} [nameless] MCSA has said that nobody is signed in: it can't go as anybody's
     *  @param {number} [at] when he pressed, where that was before now
     *  @param {boolean} [always] however long ago its last try was: another man is here now, so that press can't become a request of its own
     *  @returns {boolean} false: there is none, so his press is a new request */
    tryAgain(nameless = false, at, always = false) {
      if (cur && !always && strange(cur)) { part(cur); return false; } // another man's: his press is not that request
      const run = always ? hisRun() : cur;
      if (run && wentSince(at, run) && (!nameless || run.notHim) && (always || (secondsSince(run.tappedAt) ?? Infinity) < samePressMinutes * 60)) { // that press is told beside it
        run.pressedAt = at; run.over = run.ended = run.kept = run.done = false; if (always) part(run);
        pressToTell(run, run.line); window.addEventListener('online', run.onOnline); void attempt(run); return true;
      }
      if (always) { // the press of the man who made it, told with it, and nobody here reads of it
        if (!run || run.over) return false;
        pressed(run, at); part(run);
        if (!run.busy) { run.done = false; void attempt(run); }
        return true;
      }
      if (!cur || cur.over || cur.went || (cur.done && (secondsSince(cur.tappedAt) ?? Infinity) >= samePressMinutes * 60)) return false;
      // all its tries again: who presses most must not get the fewest
      if (!pressed(cur, at) && (!nameless || cur.notHim)) { if (cur.askedNow) note(cur); return true; } // what he has just said is still written down
      if (nameless && !cur.notHim) void this.notHim();
      else { note(cur); void this.goNow(); }
      return true;
    },
    /** Another man is here than the one who made this page's request: it goes on by itself, and he reads nothing of it. @param {boolean} [joined] he has just made his account here */
    notHis(joined = false) { if (cur && (joined ? !cur.page && cur.by : strange(cur))) part(cur); },
    /** Sign-out, deletion, wipe: nothing more is sent, but for one last try of a request that is another man's: the man who logs out knows nothing of it, and the
     *  browser finishes that try also when the page goes. @returns {'sentNamed' | 'sentNoReply' | 'sentOnly' | 'notSure' | 'signedOut'} what is true of it then */
    cancel() {
      const was = cur;
      for (const run of apart) {
        run.ended = true;
        if (!run.over) void Promise.resolve().then(() => doFetch(TICKET, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...said(run, false), pageHandle: undefined }), keepalive: true })).catch(() => {});
      }
      const rest = [...apart]; apart.clear(); theirs = null; rest.forEach(finish);
      cur = null; // nothing of it listens for signal any more
      if (was) { was.ended = true; finish(was); }
      deps.setState('');
      return endOf(was);
    },
  };
}
