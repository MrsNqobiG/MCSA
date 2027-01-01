<script>
  import { play } from '$lib/look/sound.svelte.js'; // U7: the send tone plays only once the server has taken the message
  // Host for the converted mock-up: instantiates the mock-up's own logic class and feeds
  // its view-model to the transpiled markup. Backend wiring is layered on in wire.js —
  // the generated files are never edited. The host also owns the ONE step the mock-up
  // has no screen for: choosing a handle + passphrase and being shown the recovery codes
  // (Gate 0.4). Its copy is new → ⟦COPY-UNREVIEWED⟧ in the ledger.
  import { onMount, untrack } from 'svelte';
  import { Component, INDEX } from './mockup/logic.js';
  import Phone from './mockup/Phone.svelte';
  import { wire, applyFeed, putBack, addCommunityRooms } from './mockup-runtime/wire.js';
  import { SEARCH_HIDDEN_ROOMS } from './mockup-runtime/search.js';
  import { roomsNeverNamed } from '../../config/notifications.v0.json';
  import { presetSrc, stockAvatar, PRESET_KEY } from './avatar-describe.js';
  import copyOverrides from '../../config/copy-overrides.v0.json';
  import { owe, owes, settleOut, someoneNew, stillBy } from './log-out-owed.js';
  import { attemptsAtSeconds, attemptTimeoutMs, earlyTapMinutes, jitterFraction, sameCheckinMinutes, statusAtSeconds, stillThatPressSeconds } from '../../config/crisis-retry.v0.json';
  import { reportStuck, watchKept, sendWith } from './help-stuck.js';
  import { bodyToSend, enqueue, flush, loggedOutHere, markKept, removeWhere, rememberSignedIn, forgetSignedIn, signedInHint, keptByPath, keptHelpAges, inTime as queueInTime, keptNo, noStands, secondsSince, takeEarlyTap } from './offline-queue.js';
  import { createKeptAsk } from './kept-ask.js';
  import { dropNotes, noteNo, saidNo } from './said-no.js';
  import { createKeptSender, inTime } from './kept-send.js';
  import { createSyncManager } from './sync-manager.js';
  import { toWeek, beginClearing, clearRest, cookieMan, finishClearing, leavingMan, makeMark, makeRoom, markNow, clearingBegun, notCleared, whose, WHOSE } from './private-wipe.js';
  import { createHelpRequester, WAITING } from './help-request.js';
  import { askLate, momentAgo, pressAnswered, pressedSince } from './press-answer.js';
import { createRequestWatch } from './request-watch.js';
  import { classifyAnswer, mayHaveArrived } from './server-answer.js';
  import { newClientRef } from './client-ref.js';
  import { wordingVersion } from './consent-version.js';

  let { startScreen = 'landing', startOverlay = '', dmUnlocked = true, rallyTiming = 'tiered', startMan = '', demo = false } = $props();

  let signedIn = $state(false);
  /** @type {null | { payload: any, resume: () => void }} */
  let join = $state(null);
  let fresh = false, held = false; // F22: he joined on this page; the address is held (below)
  let taps = 0, toHelp = false; // the walk-out never overrides a tap; leaving for Help is never asked about
  // He opened Help on the way: no fanfare later. For this tab only, under a word that says nothing; gone once he has joined.
  const QUIET = 'mcsa.quiet';
  const quiet = (/** @type {boolean} */ on) => { try { if (on) sessionStorage.setItem(QUIET, '1'); else sessionStorage.removeItem(QUIET); } catch { /* storage may be blocked */ } };
  const isQuiet = () => { try { return sessionStorage.getItem(QUIET) !== null; } catch { return false; } };
  // F22: from the moment he sends his handle, Back stays on this page: it would lose his recovery codes, shown once. The address
  // becomes plain "/", so a refresh later opens the app, not the notice.
  // (The browser's own call with the router's state kept: importing the router's would add 17 kB to the first page.)
  const hold = () => history.pushState(history.state, '', '/');
  /** @type {null | string[]} */
  let codes = $state(null);
  let handle = $state('');
  let passphrase = $state('');
  let saved = $state(false);
  let busy = $state(false);
  let error = $state('');
  /** @type {import('./leave-check').Panel} */
  let del = $state(null);
  // L709 (s11(2)(b)): the feelings special-information consent confirmation — 'withdraw' (one honest confirm) or
  // 'grant' (explicit: the A2 sentence, a tick, a button). feelingsTicked gates the re-grant button.
  /** @type {null | 'withdraw' | 'grant'} */
  let feelings = $state(null);
  let feelingsTicked = $state(false);
  let notice = $state('');
  // C1: announce the screen on navigation; focus the shell so Tab 1 is still the help link (E1)
  let announce = $state('');
  let shell = $state(null);
  let lastScreen = null;
  const SCREEN_NAME = new Map(INDEX.map(([, id, label]) => [id, label]));
  $effect(() => {
    const id = v.screenId;
    if (lastScreen !== null && id !== lastScreen) {
      announce = SCREEN_NAME.get(id) ?? id;
      shell?.focus({ preventScroll: true });
    }
    lastScreen = id;
  });
  // L600 (W1): the design draws A16's box with no handler. The host listens on the phone (event delegation, so the generated
  // markup stays untouched) and keeps the words in x_searchQ; wire.js filters on the phone. SearchScreen.svelte shows them in
  // the box again when he comes back. Only its own button sends them anywhere (F33).
  const SEARCH_BOX = '[data-screen-label="A16 Search"] input';
  function onPhoneInput(/** @type {Event} */ e) {
    const t = /** @type {HTMLElement | null} */ (e.target);
    if (t instanceof HTMLInputElement && t.matches(SEARCH_BOX)) logic.setState({ x_searchQ: t.value });
  }
  // M6 report control: what he is reporting, his optional words, and the outcome shown to him
  /** @type {any} */
  let rep = $state(null); // what he is reporting, or 'demo'
  /** @type {any} loaded when he taps Report */
  let Report = $state.raw();
  const report = async (/** @type {any} */ target) => {
    Report ??= await import('./ReportPanel.svelte').then((m) => m.default, () => null);
    if (Report) rep = target; else queuedNotice = "That didn't load, so nothing was reported. Try again.";
  };
  let myHandle = '';

  const whenKnown = (/** @type {() => void} */ fn) => { if (sessionKnown) fn(); else sessionWaiters.push(fn); };
  const lostPosts = new Map(); // F1: words that got no answer keep their one-time reference, so sending them again cannot post them twice
  const sameWords = (/** @type {any} */ p) => JSON.stringify([p.roomId, p.parentId, p.visibility, p.repliesClosed, p.body]);
  /** @param {string} postId */
  const readRally = (postId) => { api('/api/rally/' + encodeURIComponent(postId)).then((r) => { if (r?.ok && logic.state.x_rallyFor === postId) logic.setState({ x_rally: { post: r.post, timing: r.timing, words: r.words } }); }).catch(() => {}); };
  /** saves a post or a rally word; when it was not saved he is told why, in the server's words @param {any} post */
  async function sendPost(post) {
    const key = sameWords(post), ref = post.clientRef ??= lostPosts.get(key) ?? newClientRef();
    lostPosts.delete(key);
    let r = null;
    try { r = await api('/api/posts', myHandle ? { ...post, as: myHandle } : post); } catch { /* no answer */ }
    if (!r?.ok) lostPosts.set(key, ref);
    if (!r?.ok) queuedNotice = r?.message ?? (r?.reason === 'signed_out' ? 'Not posted. You are signed out. Your words are still here. Sign in and try again.' : 'Not posted. Your words are still here. Check your signal and try again.');
    return r?.ok ? r.postId || true : false;
  }
  /** F32: a post from the composer is kept on this phone before it is sent. null: it waits there @param {any} post @param {any} id */
  async function keepAndSend(post, id) {
    const key = sameWords(post), ref = post.clientRef ??= lostPosts.get(key) ?? newClientRef();
    lostPosts.delete(key);
    const m = await import('./post-store').catch(() => null);
    const r = await m?.share(fetch, post, myHandle, logic.state.posts.find((/** @type {any} */ p) => p.id === id)?.room ?? '', () => !!logic.state.text.trim());
    if (!r || r.state === 'unkept') { if (signedIn) return sendPost(post); queuedNotice = NOT_SENT_LINE(); return false; }
    const why = r.message ?? (r.reason === 'signed_out' ? 'Not posted. You are signed out. Your words are still here. Sign in and try again.' : r.reason === 'gone' ? 'Not posted from this page. Your words are still here. If you share them again, they are posted once.' : 'Not posted. Your words are still here. Try again in a moment.');
    if (r.state === 'refused') { if (r.reason === 'gone') lostPosts.set(key, ref); queuedNotice = why; return false; }
    if (r.state === 'waits' && r.row) { m?.showSaved(logic, id, r.row); queuedNotice = waitsLine(); void m?.showWaiting(logic).catch(() => {}); return null; } // F299: said as soon as it is true
    await m?.showWaiting(logic, r.state === 'done' ? undefined : id).catch(() => {}); // others in the line may have gone with it
    if (r.state === 'done') return r.id || true;
    queuedNotice = r.state === 'waits' ? waitsLine() : r.reason === 'signed_out' ? 'Not posted yet. You are signed out. This post is kept on this phone and goes when you sign in again.' : why;
    return null;
  }
  /** fetch with an explicit timeout (CLAUDE.md §4) */
  async function api(path, body) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(path, body === undefined ? { signal: ctrl.signal } : {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal
      });
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }

  // G1 (gap report, 30 Sep; approved device-storage policy, Gate 0.5): consent changes and
  // check-ins that cannot reach the server are kept on the phone, encrypted, not dropped. The
  // lines are ⟦COPY-UNREVIEWED⟧. Never used for the crisis path (offline-queue.js QUEUEABLE).
  const QUEUED_LINE = 'Saved on this phone, not sent yet — no connection. It goes when there\'s signal and the app is open.'; // ⟦COPY-UNREVIEWED⟧
  const NOT_SAVED_LINE = 'Not sent — no connection, and this phone would not let us save it. Try again when you have signal.';
  const NOT_SENT_LINE = () => `Not sent — we could not check it is you. Try again ${navigator.onLine === false ? 'when you have signal' : 'in a moment'}.`; // ⟦COPY-UNREVIEWED⟧
  // F40: our server answered, and it was not a yes. Never shown as saved; never said to be "no connection".
  const SIGNED_OUT_LINE = "Not sent: you're signed out. Saved on this phone; it goes when you sign in here again.";
  /** F304: a copy from an earlier visit, taken off the phone. It may have reached MCSA then, with only the answer lost, and anyone may be holding the phone: it claims neither, and does not say what it was. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const REMOVED_LINE = "Something saved on this phone was removed, because nobody is signed in. We can't tell if it was sent before. If you need help, call a number now.";
  const NO_ONE_LINE = "Not saved: you're not signed in, and nothing was kept on this phone.";
  /** F300: his help request, kept, and nobody is signed in. If another man signs in here first it is dropped (L94), so no promise. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  /** F300: on a page with no numbers above. Under the numbers he reads the operator's own line (helpRefused) */
  const HELP_REFUSED_LINE = 'Not sent: an earlier request for a person made on this phone was not taken, and it is not being tried any more. Please use a number now.'; // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
  /** an older request that this page was sending has gone from the phone with no answer here: another tab may have sent it ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const HELP_GONE_LINE = "We can't tell if an earlier request for a person made on this phone was sent, and that one is not being tried any more. Please use a number now.";
  /** the same where nobody is signed in: anyone may be holding the phone, so it does not say what it was ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const GONE_NO_ONE_LINE = "We can't tell if something from this phone was sent, and it is not being tried any more. If you need help, call a number now.";
  /** he said "No, delete it", and the phone did not do it. This page holds it back (kept-ask.js), but the next one to open does not know what he said ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const HELP_STAYS_LINE = "We couldn't delete that earlier request for a person from this phone. This page won't send it, but it may still go the next time MCSA is opened here. Please use a number now.";
  /** the same, where his no is written down on the phone (said-no.js), so the next page knows it too ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const HELP_HELD_LINE = "We couldn't delete that earlier request for a person from this phone yet. We won't send it, and we'll try again to delete it. Please use a number now.";
  /** he logged out and MCSA surely has not taken it: it never left the phone, or MCSA turned it away. Its copy went with the rest ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const HELP_NEVER_LINE = "Not sent: the request for a person made on this phone did not reach the on-call team, and logging out took it off. Please use a number now.";
  const NOT_DELETED = [HELP_STAYS_LINE, HELP_HELD_LINE];
  /** what "No, delete it" promised, said only once the phone has done it ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧ */
  const HELP_DELETED_LINE = "That earlier request is deleted from this phone. We won't send it.";
  const HELP_KEPT_LINE = "You're signed out. Something is saved on this phone and goes only if you sign in here before anyone else does. Don't wait for it: call now.";
  // F43: at start-up, signed out, with something still kept. Anyone may be holding the phone, so it never says what it is.
  const WAITING_LINE = "Something saved on this phone hasn't been sent. Sign in to send it."; // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧
  const LATER_LINE = 'Saved on this phone, not sent yet. It goes when you open the app and MCSA can be reached.'; // ⟦COPY-UNREVIEWED⟧
  const waitsLine = () => (navigator.onLine === false ? QUEUED_LINE : LATER_LINE); // "no connection" only where the phone says so
  // no answer, or one we can't use: it may have arrived. Sent again it is still one ⟦COPY-UNREVIEWED⟧
  const MAYBE_LINE = "Saved on this phone. We can't tell if it was sent yet. It goes again when you open the app and MCSA can be reached.";
  const MAYBE_NOT_KEPT = "We can't tell if it was saved. Try again later.";
  /** his yes came too late to count (a later no, or his phone's clock was changed), so the switch is off ⟦COPY-UNREVIEWED⟧ ⟦LAWYER⟧ */
  /** The choices a yes was not taken for, by name; said until he has read the panel. @type {Set<string>} */
  let notTaken = new Set();
  const YES_NOT_TAKEN = /A yes you gave on this phone was not taken\..*$/;
  const yesLine = () => `A yes you gave on this phone was not taken. Still off: ${[...notTaken].join(', ')}. Turn it on again if you still want it.`;
  /** a check-in that may have arrived and could not be kept: the same face again soon is the same check-in @type {{ moodId: unknown, ref: unknown, at: number } | null} */
  let lostCheckin = null;
  /** the newest move of each switch, by its reference @type {Record<string, unknown>} */
  const lastMove = {};
  /** requests for a person that have no yes behind them (his switch is off, or the yes one leaned on was not taken): each stays on this phone and he is asked */
  const keptAsk = createKeptAsk({
    saidNo, noteNo,
    free: () => !logic.state.x_askNow && !logic.state.x_ticket && !helpRequester.unanswered(),
    // the numbers first, then the question, wherever he is by now: it is drawn only there
    show: (how) => {
      if (logic.state.screen !== 'help') helpInFront();
      logic.setState({ consents: (logic.state.consents ?? []).map((/** @type {boolean} */ c, /** @type {number} */ i) => (i === 1 ? false : c)), x_ticket: '', x_askNow: how });
    },
    // his answer is written into the kept copy first. One made on this page then goes with its own tries, an older one by the queue
    send: async (k, marks, own) => {
      const all = async () => { const wordingVersion = marks.askedNow ? await onceWords() : undefined; return wordingVersion ? { ...marks, wordingVersion } : marks; };
      if (!own) return older.go([k], marks, all());
      await helpRequester.again({ ...k, ...marks }, async () => {
        const m = await all(), marking = markKept(k.clientRef, m), there = await inTime(marking, null); // null: the phone has not said yet. Then what this page knew of the copy stands
        return { kept: there ?? k.kept !== false, ...(there === null ? { later: marking } : {}), wordingVersion: /** @type {string | undefined} */ (m.wordingVersion) };
      });
    },
    // gone already: another tab may have sent it, so "No" does not leave him thinking that nobody was told. Not deleted: said, and each round of the queue tries again
    drop: (ref, never, older, noted) => { if (!older) helpRequester.refused(ref); void removeWhere((p, b) => p === '/api/crisis/tickets' && b?.clientRef === ref).catch(() => -1).then((n) => { if (n < 1 && !never) helpEnded(n ? (noted ? HELP_HELD_LINE : HELP_STAYS_LINE) : HELP_GONE_LINE); else if (older) sayKept(HELP_DELETED_LINE); }); }
  });
  /** the requests for a person that this phone keeps now; it throws where that can't be read */
  const refsHere = () => queueInTime(keptHelpAges()).then((all) => all.map((k) => k.ref));
  /** the question about an older one is only put while that one is here @param {string[] | null} there */
  function stillAsked(there) { if (keptAsk.stillThere(there)) { if (logic.state.x_askNow === 'kept') logic.setState({ x_askNow: '' }); helpEnded(HELP_GONE_LINE); } }
  /** the question on the screen is about one that has its answer now; a question about a new press stays */
  const aboutWaiting = () => (['kept', 'asked'].includes(logic.state.x_askNow) ? { x_askNow: '' } : {});
  /** the older ones he has said yes to, and what waited for the switch: by the phone's queue */
  const older = createKeptSender({
    mark: markKept,
    keep: (body) => (outElsewhere || loggedOut || !signedIn ? Promise.reject(new Error('logged out')) : enqueue('/api/crisis/tickets', body, myHandle)),
    flush: async () => { if (flushRun) await flushRun; await flushQueue(); }, // the round that runs now may have passed it already
    post: (body, alone) => sendQueued('/api/crisis/tickets', bodyToSend({ path: '/api/crisis/tickets', queuedAt: Date.now(), owner: myHandle, body }), true, alone),
    say: (on) => { helpTrying = olderGoing = on; logic.setState({ x_trying: on }); },
    gone: () => helpEnded(HELP_GONE_LINE)
  });
  /** a request for a person ended without going, as far as this page knows: it is said on the page he is on @param {string} line */
  function helpEnded(line) { if (!helpEnds.includes(line)) helpEnds = [...helpEnds, line]; sayKept(); }
  /** on HELP: all that became of older requests and that he has not read yet, each in its own words */
  const sayKept = (also = '') => { if (onHelp()) logic.setState({ x_kept: [helpTold, helpLost.replace(HELP_REFUSED_LINE, copyOverrides.additions.helpRefused.value), helpKept ? HELP_KEPT_LINE : '', also].filter(Boolean).join(' ') }); };
  /** it can't go as his now, and stays on the phone: said on the page he is on */
  function helpWaits() { helpKept = true; sayKept(); }
  /** MCSA has answered him as a man who is signed in: "you're signed out, it waits here" is no longer true */
  function waitsNoMore() { if (!helpKept) return; helpKept = signedOutHere = false; if (String(logic.state.x_kept).includes(HELP_KEPT_LINE)) sayKept(); }
  /** nothing of the last man is asked, sent or said for the next one */
  function forgetHim() { noRound(); noGone = null; const was = older.stop(); keptAsk.clear(); lostCheckin = null; tried = null; waiting = false; lastPress = 0; setNo(0); delete lastMove.crisis_features; readIt(); logic.setState({ x_askNow: '', x_kept: '' }); return was; }
  let helpTrying = $state(false), olderGoing = $state(false); // the first is said until he has read it, or it is answered
  /** SG2: the version of the words he says yes to, the question and its button as they are on his screen. Asked for once, never waited for */
  let onceVersion = /** @type {Promise<string | undefined> | null} */ (null);
  const lookUpWords = () => (onceVersion ??= wordingVersion('crisis_request_once', `${copyOverrides.additions.askNowQuestion.value}\n${copyOverrides.additions.askNowYes.value}`).catch(() => undefined));
  const onceWords = () => Promise.race([lookUpWords(), new Promise((/** @type {(v: undefined) => void} */ ok) => setTimeout(() => ok(undefined), 200))]); // too slow once is not too slow for his next yes
  $effect(() => { if (v.askNow) void lookUpWords(); }); // begun while he reads the question
  /** How many of his yeses for Crisis features MCSA has taken, from this page or its queue. A "not without your yes" to a try that began before the newest is out of date */
  let yeses = 0;
  /** When he turned Crisis features off on this page, until MCSA has that. A request for a person goes before it, and the server still holds his older yes: so the
   *  request says that a no is on its way (`saidNo`), and he is asked, as he would have been with signal. Closed since then: the phone still has that no (`keptNo`). */
  let lastNo = 0;
  /** the phone's clock has been put back since that no: which came first can't be told from the times */
  let noAhead = false;
  const setNo = (/** @type {number} */ at, ahead = false) => { lastNo = at; noAhead = ahead; };
  /** what the phone keeps of such a no, looked for while MCSA is asked who is here */
  let noHere = /** @type {Awaited<ReturnType<typeof keptNo>>} */ (null);
  const findNo = async () => { noHere = await Promise.race([keptNo(), new Promise((/** @type {(v: null) => void} */ ok) => setTimeout(() => ok(null), 1000))]); }; // his press never waits longer than this for a slow phone
  /** @param {number | undefined} at when he pressed, or last said yes to it. Not known, or from ahead of the clock: his newest word is the one we can place, the no
   *  @param {boolean} [yes] he was asked about this request, and said yes */
  const noAfter = (at, yes = false) => noStands({ at: lastNo, ahead: noAhead }, at, yes);
  /** the last time he turned it off on this page, by its one-time reference: MCSA dates that by when it came, and on a slow line that can be after a yes he gave
   *  later. So his request names that one no (`overNo`); any other no of his still counts @type {{ ref: string, at: number } | null} */
  let noGone = null;
  const overNo = (/** @type {number | undefined} */ yesAt) => (noGone && yesAt !== undefined && yesAt > noGone.at && secondsSince(noGone.at) !== undefined ? noGone.ref : undefined);
  /** MCSA has that no now @param {Record<string, unknown>} body */
  function noTaken(body) { if (body.purpose === 'crisis_features' && body.granted === false && body.clientRef === lastMove.crisis_features) setNo(0); }
  /** The switch is on: what waited for it goes as his. @param {Record<string, unknown>} body the answer that was taken */
  function yesTaken(body) {
    if (body.purpose !== 'crisis_features' || (lastMove.crisis_features && lastMove.crisis_features !== body.clientRef)) return;
    if (typeof body.queuedBy === 'string' && body.queuedBy.toLowerCase() !== myHandle.toLowerCase()) return; // the last man's, answered after somebody else came
    yeses++; setNo(0);
    const them = keptAsk.allowed(), waited = them.length > 0;
    logic.setState({ consents: (logic.state.consents ?? []).map((/** @type {boolean} */ c, /** @type {number} */ i) => (i === 1 ? true : c)), ...(waited ? aboutWaiting() : {}) });
    void older.go(them); // this round may have passed them already. Never awaited: go() waits for the round that is calling this
  }
  const OTHER_LINE = 'Not sent: someone else is signed in on this phone now.';
  const REFUSED_LINE = 'Not saved. Check what you said yes to under Privacy, then try again.';
  let queuedNotice = $state('');
  let helpEnds = $state(/** @type {string[]} */ ([])); // HELP_REFUSED_LINE, HELP_GONE_LINE, HELP_STAYS_LINE: on their own, so that no other notice, and no second one of these, can take the place of one he has not read
  const helpLost = $derived(helpEnds.join(' '));
  const endHead = (/** @type {string} */ line) => ([HELP_REFUSED_LINE, HELP_NEVER_LINE].includes(line) ? 'Not sent' : NOT_DELETED.includes(line) ? 'Not deleted' : line === copyOverrides.additions.helpStopped.value ? 'Stopped' : 'Not sure');
  // what became of an older request for a person. As helpLost, each on its own: no notice about anything else takes its place before he has read it
  let helpTold = $state(''), helpKept = $state(false);
  /** it tells him to call now, so it is plain, and the numbers come first */
  const crisisNotice = $derived(helpLost || helpTrying || helpTold || helpKept || [REMOVED_LINE, WAITING_LINE].includes(queuedNotice)); // two that never say what was kept: treated alike, whatever it is
  const readIt = () => { queuedNotice = helpTold = ''; helpEnds = []; helpTrying = helpKept = false; };
  let signedOutHere = $state(false); // the server's 401, until something is sent again
  // L67: has the start-up /api/me answered (or failed)? Until then signedIn is "not yet known", not "no".
  let sessionKnown = false;
  let sessionFailed = false;
  /** MCSA has said on this page that nobody is signed in, and nobody has signed in since: a later check that fails doesn't change that */
  let knownOut = false;
  /** who this phone named when MCSA said that; a short hash, never a name */
  let outWho = '';
  const namedHere = () => { const w = whose(); return cookieMan() ?? w.men[w.now] ?? ''; };
  let lookNow = () => Promise.resolve(); // asks MCSA again who is here (set at start-up)
  /** MCSA said that nobody is signed in. Has somebody signed in on this phone since, in another tab? Then the hint is back, which that answer had taken away, or the
   *  phone names another man. MCSA is asked again before anything is decided on the old answer. */
  const someoneNow = () => asked ??= (async () => {
    if (signedIn || !knownOut || loggedOut || outElsewhere) return;
    const named = namedHere();
    if (!(named && named !== outWho) && !(await Promise.race([forgot.then(signedInHint), new Promise((/** @type {(v: boolean) => void} */ ok) => setTimeout(() => ok(false), 300))]))) return;
    knownOut = false;
    await lookNow();
  })().finally(() => { asked = null; });
  let asked = /** @type {Promise<void> | null} */ (null), forgot = /** @type {Promise<unknown>} */ (Promise.resolve()); // the hint is gone from the phone
  /** When he pressed and nobody could say who is here. Soon after, the answer to that is still the answer to his press. Two clocks: one stands still while the phone sleeps, the other can be changed */
  let tried = /** @type {import('./press-answer.js').Tap | null} */ (null);
  let lastPress = 0; // when he last pressed on this page, whatever became of it
  /** that press has gone nowhere and no question is up about it: it waits for "who is signed in here". On its own, because an earlier request writes to the line he reads as well */
  let waiting = false;
  const pressedNow = (/** @type {import('./press-answer.js').Tap} */ tap, waits = false) => { tried = tap; waiting = waits; };
  /** "not sent: we can't check who is here" is over; what an earlier request says there stays */
  const noLonger = () => { waiting = false; return logic.state.x_ticket === 'notTried' ? { x_ticket: '' } : {}; };
  /** MCSA has answered who is here: what becomes of a press that waited for that (press-answer.js). One on its way takes the press with it; where a new request has begun, that is returned */
  function pressHeard() {
    const st = logic.state, waits = waiting, on = Boolean(st.consents?.[1]), at = tried?.at ?? Date.now();
    const does = pressAnswered({ signedIn, on, then: tried?.who, now: namedHere(), waits, question: st.x_askNow ?? '', just: momentAgo(tried, stillThatPressSeconds), open: WAITING.includes(st.x_ticket), left: helpRequester.carries(tried?.at) });
    const joined = Boolean(does.go || does.join) && helpRequester.tryAgain(false, at, does.join === true && does.ask === ''), goes = joined || does.go === true;
    if (goes || does.ask !== undefined) logic.setState({ x_askNow: goes ? '' : does.ask, ...(waits ? noLonger() : {}) });
    helpRequester.notHis(); // an earlier request of somebody who is not here any more goes on by itself: whoever is here reads nothing of it
    if (does.go && !joined) { logic.setState({ x_off: !signedIn, x_unasked: signedIn }); return helpRequester.start({ at, ...(signedIn ? {} : { notHim: true }) }); }
    return null;
  }
  // L309 (operator, 10 Nov): the check failed, but the phone's hint says he was signed in here. Not "signed in": only his
  // help request may be kept on that basis, and the server decides when it arrives.
  let hinted = false;
  /** L309 review: the last hint write, awaited before a wipe so it cannot re-create the database after log-out */
  let hintWrite = Promise.resolve();
  let choiceNoticeShown = false; // L302 // it never answered: he may be signed in, so a tap is not "signed out, nothing to do"
  /** @type {(() => void)[]} */
  const sessionWaiters = [];
  // F63: he pressed "I'm not safe" before the app was running. The numbers first, then the question; nothing goes unasked.
  // Nobody is signed in: whoever is here is asked, and not told what was pressed. A press made here since then has gone, or has its own question: that one speaks for both.
  function askAboutEarlyTap() {
    const out = !signedIn && !hinted && knownOut, was = [signedIn, knownOut, myHandle].join(), who = namedHere();
    takeEarlyTap(signedIn ? myHandle : '', !signedIn && hinted, earlyTapMinutes, out).then((note) => {
      const { x_ticket: ticket, x_askNow: open } = logic.state;
      if (!note || pressedSince(note.at, lastPress, Boolean(ticket || open))) return;
      // a request of this page went, or is on its way, and this press is another one: "nobody has been told" would not be true
      let question = out ? 'gone' : ticket && ticket !== 'notTried' ? 'still' : 'early';
      // somebody has come, or gone, while the phone was being read
      if (was !== [signedIn, knownOut, myHandle].join()) question = pressAnswered({ signedIn, then: who, now: namedHere(), waits: false, question: 'early', just: false, open: false }).ask ?? question;
      if (!question) return;
      if (logic.state.screen !== 'help') helpInFront();
      if (!logic.state.x_kept) sayKept(); // what has become of an older one stands beside it
      keptAsk.pressed();
      if (!tried || !waiting) tried = { ran: -Infinity, at: note.at ?? 0, who }; // the press that is asked about now, and never one of a moment ago
      logic.setState({ x_askNow: question });
    }).catch(() => {});
  }
  function markSessionKnown() { if (sessionKnown) return; sessionKnown = true; for (const fn of sessionWaiters.splice(0)) { try { fn(); } catch { /* one waiter never blocks another */ } } }

  /**
   * POST with the same 12 s timeout. Only our server's own yes is "saved" (classifyAnswer, as the queue's flush). No signal,
   * a timeout, signed out, a rate limit, a proxy's page: kept under his handle and said so. It goes with his handle
   * (queuedBy), so on a shared phone the server refuses to store it as the man signed in now.
   */
  async function saveOrQueue(path, body, /** @type {((why: unknown) => void) | undefined} */ refused = undefined) {
    const { tappedAt: _, ...now } = body; // the time by his phone's clock stays on the phone: a kept copy says how long ago it was
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    const online = navigator.onLine !== false;
    let line = QUEUED_LINE, /** @type {number | undefined} */ status, /** @type {any} */ json = null;
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...now, queuedBy: myHandle || undefined }), signal: ctrl.signal });
      status = res.status;
      json = await res.json().catch(() => null);
      const outcome = classifyAnswer(res.status, json);
      if (path === '/api/checkin' && outcome !== 'retry') lostCheckin = null;
      if (outcome === 'sent') { signedOutHere = false; return json; }
      if (outcome === 'refused') {
        refused?.(json?.reason); // F46: the caller may need to know which no it was
        queuedNotice = res.status === 409 ? OTHER_LINE : REFUSED_LINE;
        if (path === '/api/checkin') logic.setState({ checkedIn: false, ...(res.status === 409 && v.is?.help ? { x_ticket: 'signedOut' } : {}) });
        return null;
      }
      if (res.status === 401) {
        signedOutHere = true;
        // the heaviest face opens HELP, where the notice waits: the line under the numbers says it there
        if (path === '/api/checkin' && v.is?.help) logic.setState({ x_ticket: 'signedOut' });
        line = SIGNED_OUT_LINE;
      } else line = LATER_LINE; // something answered, so it is not "no connection", busy server or not
      throw new Error('kept');
    } catch {
      if (mayHaveArrived({ aborted: ctrl.signal.aborted, online, status, json }) || (path === '/api/checkin' && lostCheckin?.ref === body.clientRef)) line = MAYBE_LINE; // an earlier try of the same check-in counts too
      try {
        await enqueue(path, body, myHandle);
        queuedNotice = line;
        if (path === '/api/checkin' || path === '/api/consent') { if (line === MAYBE_LINE) maybeThere = true; sync.add({ key: `${path}:${++syncSeq}`, path }); } // O4 loop 2
      } catch {
        queuedNotice = line === QUEUED_LINE ? NOT_SAVED_LINE : line === SIGNED_OUT_LINE ? NO_ONE_LINE : line === MAYBE_LINE ? MAYBE_NOT_KEPT : 'Not saved. Try again later.';
        if (path === '/api/checkin' && line === MAYBE_LINE) lostCheckin = { moodId: body.moodId, ref: body.clientRef, at: Date.now() };
        if (path === '/api/checkin') logic.setState({ checkedIn: false });
      }
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  /** @param {string} path @param {Record<string, unknown>} body @param {boolean} [last] @param {boolean} [held] a request that only this page has @returns {Promise<'sent' | 'retry' | 'after_consent' | 'ask' | 'drop'>} drop: he said no to it. answered (accepted or definitively refused) vs try later; L315 after_consent; ask: kept, and he is asked */
  async function sendQueued(path, body, last = true, held = false) {
    if (path === '/api/crisis/tickets' && keptAsk.refused(/** @type {string | undefined} */ (body.clientRef), typeof body.attemptedSeconds === 'number' ? Date.now() - body.attemptedSeconds * 1000 : undefined)) return 'drop';
    if (path === '/api/crisis/tickets' && keptAsk.holds(/** @type {string | undefined} */ (body.clientRef))) return last ? 'ask' : 'after_consent'; // he is being asked about this one: nothing goes until he has answered, or a yes later in this queue has
    if (path === '/api/crisis/tickets') {
      body = older.withHis(body);
      const ago = /** @type {number | undefined} */ (body.yesSeconds ?? body.attemptedSeconds);
      if (noAfter(ago === undefined || ago < 0 ? undefined : Date.now() - ago * 1000, body.askedNow === true || body.yesSeconds !== undefined)) body = { ...body, saidNo: true };
      const over = (body.askedNow === true || body.yesSeconds !== undefined) && ago !== undefined && ago >= 0 ? overNo(Date.now() - (ago + 1) * 1000) : undefined; // whole seconds, rounded down: in doubt the no is the later one
      if (over) body = { ...body, overNo: over };
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    const online = navigator.onLine !== false, yesesThen = yeses;
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: path === '/api/crisis/tickets', signal: ctrl.signal });
      const json = await res.json().catch(() => null);
      // L163: only OUR server settles a kept item; a proxy's 429/404/413 page or an HTML 403 is "try again", never a delete
      const outcome = classifyAnswer(res.status, json);
      if (path === '/api/crisis/tickets' && (outcome === 'sent' || (outcome === 'refused' && [403, 409].includes(res.status)))) waitsNoMore();
      // L315: refused only for a consent he gave on this phone that has not been sent yet: not final on the first ask
      if (!last && outcome === 'refused' && path === '/api/crisis/tickets' && res.status === 403 && json?.reason === 'consent_required') return 'after_consent';
      if (outcome === 'refused' && path === '/api/crisis/tickets' && res.status === 403) {
        const ref = /** @type {string | undefined} */ (body.clientRef), kept = { clientRef: ref, tappedAt: typeof body.attemptedSeconds === 'number' ? Date.now() - body.attemptedSeconds * 1000 : undefined, ...(typeof body.pressedSeconds === 'number' ? { pressedAt: body.pressedSeconds < 0 ? -1 : Date.now() - body.pressedSeconds * 1000 } : {}) };
        if (yeses !== yesesThen) { // MCSA took his yes while this try was under way: not asked again, it is tried again
          if (helpRequester.ref() === ref && helpRequester.unanswered()) void helpRequester.goNow(); else if (!older.has(ref)) void older.go([kept]);
          return 'retry';
        }
        const whose = helpRequester.noYes(ref, body);
        older.answered(ref);
        // unless he has said on this page that it isn't him: then the same request is on its way without the name
        if (whose !== 'going') keptAsk.need(held ? { ...kept, kept: false, held } : kept, whose === 'mine'); // held: the phone has no copy to look for
        return 'ask';
      }
      if (outcome === 'retry' && mayHaveArrived({ aborted: ctrl.signal.aborted, online, status: res.status, json })) noAnswerTo(path, body);
      if (outcome === 'sent' && path === '/api/consent' && body.granted === true && json.consents?.[/** @type {string} */ (body.purpose)] === false) yesNotTaken(body);
      else if (outcome === 'sent' && path === '/api/consent' && body.granted === true) yesTaken(body);
      if (outcome !== 'retry' && path === '/api/consent') noTaken(body);
      const answered = outcome !== 'retry', over = res.status === 401 && json?.reason === 'signed_out', tracked = path === '/api/crisis/tickets' && (answered || over) && older.answered(/** @type {string | undefined} */ (body.clientRef));
      if (tracked && over && held) { signedOutHere = true; helpEnded(GONE_NO_ONE_LINE); return 'sent'; } // the phone wouldn't keep it, so it can't go later either
      // F304: he logged out on this phone: no copy with his name stays on it, as for another man's session (F41)
      if (path === '/api/crisis/tickets' && res.status === 401 && json?.reason === 'signed_out' && await loggedOutHere(myHandle)) {
        signedOutHere = true;
        if (!helpRequester.notHisSession(/** @type {string | undefined} */ (body?.clientRef)) && !body?.went) queuedNotice = REMOVED_LINE; // left from before
        refusedKinds.add(path); return 'sent';
      }
      if (over && path !== '/api/crisis/tickets') signedOutHere = true; // a check-in or a choice waits for him to sign in, and the line says so
      // F300: his session ended while this page was open: it stays on the phone, and he is told so
      if (path === '/api/crisis/tickets' && over && !body?.went) { // F336: the team has that one
        const others = older.signedOut(), here = helpRequester.sessionOver(/** @type {string | undefined} */ (body?.clientRef)); // the round stops at this answer: the others can't go either
        if (!here || others) { signedOutHere = true; helpWaits(); } // on HELP too, and never "not sent": an earlier try may have arrived
      }
      // L93: the kept help request was answered — the in-app attempts for it (same ref) stop, and the line says so
      let mine = false;
      if (answered && path === '/api/crisis/tickets') {
        if (res.status === 409) helpRequester.notHisSession(/** @type {string | undefined} */ (body?.clientRef)); // F41
        else if (!(mine = helpRequester.settledByQueue(/** @type {string | undefined} */ (body?.clientRef), outcome === 'sent', json?.line, body, json?.ref, json?.closed === true)) || (tracked && !onHelp())) if (outcome === 'sent' && json.notice) reached(json.notice); // none: it had been said not to be his
      }
      if (outcome === 'refused' && path === '/api/crisis/tickets' && res.status === 400 && !mine && !body?.went) { // his own on this page has its line under the numbers
        // operator, 28 Nov: "Take him to help". Not over anything else of his that is going on, or open
        if (!onHelp() && !del && !codes && !logic.state.x_ticket && !helpRequester.unanswered()) helpInFront();
        helpEnded(HELP_REFUSED_LINE);
      }
      if (outcome === 'refused') refusedKinds.add(path); // O4 loop 2: the honest line says it was not taken
      return answered ? 'sent' : 'retry';
    } catch {
      if (mayHaveArrived({ aborted: ctrl.signal.aborted, online })) noAnswerTo(path, body);
      return 'retry';
    } finally {
      clearTimeout(t);
    }
  }

  /** F43: a kept request has reached the team: what it was and how old, in the server's words. Every one of them, until he has read it. On HELP it is said there too. @param {string} notice */
  function reached(notice) {
    if (!helpTold.includes(notice)) helpTold = `${helpTold} ${notice}`.trim();
    sayKept();
  }

  /** a kept one was tried and nobody can say if it arrived @param {string} path @param {Record<string, unknown>} body */
  function noAnswerTo(path, body) {
    if (path === '/api/crisis/tickets') helpRequester.maybeArrived(/** @type {string | undefined} */ (body.clientRef)); else maybeThere = true;
  }

  /** The server has his answer, and it did not count: the switch says so. Not if he has moved it again since. */
  function yesNotTaken(/** @type {Record<string, unknown>} */ body) {
    const purpose = String(body.purpose), i = SWITCHES.indexOf(purpose);
    if (lastMove[purpose] && lastMove[purpose] !== body.clientRef) return;
    if (!YES_NOT_TAKEN.test(queuedNotice)) notTaken.clear(); // he has read the last one
    notTaken.add(v.consents?.[i]?.title ?? 'Check-ins');
    queuedNotice = yesLine(); refusedKinds.add('/api/consent');
    if (i >= 0) logic.setState({ consents: (logic.state.consents ?? []).map((/** @type {boolean} */ c, /** @type {number} */ n) => (n === i ? false : c)) });
    else void loadFeelingsConsent();
  }

  // N21: where his request is, once it was sent as his. Looks only while the help screen is up and in front of him.
  const watch = createRequestWatch({
    atSeconds: statusAtSeconds,
    up: () => (signedIn || hinted) && !outElsewhere && Boolean(v.is?.help) && document.visibilityState === 'visible', // L872: logged out, here or in another tab: nothing more is asked
    set: (where) => logic.setState({ x_where: where })
  });
  const helpUp = $derived(Boolean(v.is?.help)); // once per visit: `v` is rebuilt at every change, its answer included
  $effect(() => { if (helpUp) untrack(() => void watch.look()); });

  const helpRequester = createHelpRequester({
    // logged out, here or in another tab: the phone is being cleared, so nothing is kept, and the line under the numbers says that it isn't
    enqueue: (path, body) => loggedOut || outElsewhere ? Promise.reject(new Error('logged out')) : enqueue(path, body, myHandle, { hinted: !signedIn && hinted }).then(() => { void watchKept(); }), // L94: kept as HIS request (L309: under the hint's tag). O6: once it is kept, its age is watched
    removeQueued: removeWhere, mark: markKept,
    pageHandle: () => myHandle, // F41: whose page this is
    whoIsHere: namedHere, // F307
    version: () => onceWords(),
    yeses: () => yeses,
    noAfter, overNo,
    // the line about the last man's request goes with him; one about a press that waits here stays
    parted: () => { if (!waiting) logic.setState({ x_ticket: '', x_where: null }); watch.stop(); holdLogOut(); },
    notDeleted: (ref) => helpEnded(saidNo(ref) ? HELP_HELD_LINE : HELP_STAYS_LINE),
    setState: (st) => { logic.setState({ x_ticket: st, x_where: null }); if (st === 'sent') watch.start(helpRequester.ref()); else watch.stop(); holdLogOut(); if (logic.state.x_kept === LEAVING && !toGo()) logic.setState({ x_kept: '' }); },
    // L133: the server says his switch is off — the phone's copy was stale. Take the server's word, then ask him in the moment.
    askNow: (k) => {
      if (!k.crossed) return keptAsk.need(k, true);
      void helpRequester.again(k, async () => ({ kept: k.kept })); // his yes got there after this try did
    }
  });

  // F261: another tab's log-out has written down that the queue goes, or, on a full phone, cleared everything at once (no key; private-wipe.js)
  onMount(() => { const f = (/** @type {StorageEvent} */ e) => { if (e.key === null || (e.key === 'mcsa.left.mcsa-queue' && e.newValue)) { helpRequester.keptIsGone(); keptAsk.clear(); endOlder(); if (logic.state.x_askNow) logic.setState({ x_askNow: 'gone' }); } }; addEventListener('storage', f); return () => removeEventListener('storage', f); });

  // L150 "Describe your avatar" (operator: 19 Oct, 31 Oct, 8 Nov): his words stay in this variable and go nowhere. F44: the panel
  // itself (DescribePanel.svelte) is fetched when he gets there; this stays, so his words are still here after a look at Help
  let describe = $state(/** @type {{ text: string, result: { matched: boolean, picks: { n: number, src: string, alt: string }[] } | null, choice: number | null }} */ ({ text: '', result: null, choice: null }));
  const describePanel = () => import('./DescribePanel.svelte').then((m) => m.default);
  let describeLoad = $state.raw(/** @type {ReturnType<typeof describePanel> | null} */ (null));
  // A22: verified experts are public (handle, profession, languages). L829: fetched when he opens "Find an expert" or Search, once
  // it has come not again: opening the app costs no data for it. A failed one is asked for again at his next visit, or by "Try again".
  async function loadExperts() {
    if (logic.state.x_expertsAt === 'loading' || logic.state.x_expertsAt === 'ok') return;
    logic.setState({ x_expertsAt: 'loading' });
    const r = await api('/api/experts').catch(() => null);
    logic.setState(r?.ok ? { x_experts: r.experts ?? [], x_expertsAt: 'ok' } : { x_expertsAt: 'error' });
  }
  const wantsExperts = $derived(['experts', 'search'].includes(v.screenId) ? v.screenId : ''); // once per visit: `v` is rebuilt at every change, a failed answer included
  $effect(() => { if (wantsExperts) untrack(() => void loadExperts()); });
  $effect(() => { if (codes) void describePanel().catch(() => {}); }); // ready before he has put his codes away
  $effect(() => { if (v.screenId === 'avatar') untrack(() => { describeLoad ??= describePanel(); }); });
  function chooseAvatar() {
    const pick = describe.result?.picks.find((p) => p.n === describe.choice);
    if (!pick) return;
    logic.setState({ avSel: { [PRESET_KEY]: pick.n }, x_avatar: pick.src }); // the existing save on leaving this screen stores the number
    describe.text = '';
    v.goHome();
  }

  /** @type {Promise<{ sent: number, left: number, asked?: number }> | null} O4: one flush at a time; a second caller joins the running one */
  let flushRun = null;
  /** the signal has just come back: the first try can still fail on the old line, so one more follows before staff are told that a request is stuck */
  let oneMore = false;
  const AGAIN_MS = 2000;
  async function signalBack() {
    const failing = flushRun; // F317: a try from before the signal came back is failing: once more, at once
    oneMore = true;
    const r = await flushQueue();
    if (r.left && !failing) await new Promise((ok) => setTimeout(ok, AGAIN_MS));
    oneMore = false;
    if (r.left && signedOutHere) void reportStuck(); // signed out: asked once, not over and over, but it does still wait here
    else if (r.left) await flushQueue();
  }
  /** The phone's store did not open or answer in time, so nobody knows what waits in it: a request for a person from an earlier visit may. He is told nothing of
   *  that, since it is not known. The round is made again a few times, then at the next press, signal or opening. Another man, or a log-out, ends it */
  const ROUND_AGAIN_S = [10, 60, 300];
  let unopened = 0, roundAgain = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);
  function notOpened() {
    void watchKept(); // the monitor hears of it when the phone can say that one waits
    const s = ROUND_AGAIN_S[unopened++], me = myHandle;
    if (s) roundAgain = setTimeout(() => { roundAgain = undefined; if (signedIn && !loggedOut && !outElsewhere && myHandle === me) void flushQueue(); }, s * 1000);
  }
  const noRound = () => { clearTimeout(roundAgain); roundAgain = undefined; unopened = 0; };
  /** L165: settles once every older kept move of a switch he has just moved is removed (local IndexedDB only) */
  let consentCleared = Promise.resolve();
  function flushQueue() {
    if (!signedIn) return Promise.resolve({ sent: 0, left: 0 });
    if (flushRun) return flushRun;
    flushRun = (async () => {
      clearTimeout(roundAgain); roundAgain = undefined;
      refusedKinds.clear(); // review: a refusal counts only for the flush that saw it
      await consentCleared; // never the network: only the local removal, so a kept help request is not held back
      try {
        const r = await flush(sendQueued, myHandle).catch(() => ({ sent: 0, left: 0, broken: true, asked: 0 })); // L94: only his own items
        const broken = r.broken === true, looked = older.settled(), mine = helpRequester.keptRef(), there = broken ? null : await refsHere().catch(() => null); // the phone's store won't open or can't be read: what this page knows of still goes, from here
        if (broken) r.asked = -1;
        r.left += await older.rest(there, broken, looked);
        // the request made on this page too: with its own tries spent, it had only the queue
        if (broken && helpRequester.unanswered() && !helpRequester.open()) { await helpRequester.goNow(); if (helpRequester.unanswered()) r.left += 1; }
        if (there) { dropNotes(there, keptAsk.refusedHere); if (mine && !there.includes(mine)) helpRequester.copyGone(mine); }
        if (r.dropped && helpEnds.some((l) => NOT_DELETED.includes(l))) { helpEnds = helpEnds.filter((l) => !NOT_DELETED.includes(l)); if (NOT_DELETED.some((l) => String(logic.state.x_kept).includes(l))) sayKept(HELP_DELETED_LINE); }
        stillAsked(there);
        if (r.sent && r.left === r.asked) helpKept = false;
        if (r.sent && r.left === r.asked && [QUEUED_LINE, SIGNED_OUT_LINE, LATER_LINE, MAYBE_LINE, WAITING_LINE].includes(queuedNotice)) queuedNotice = '';
        if (r.sent && !refusedKinds.has('/api/crisis/tickets')) signedOutHere = false;
        if (broken) notOpened(); else unopened = 0;
        if (r.left && !oneMore) void reportStuck(); // after the flush, never awaited, never in its way
        return r;
      } catch { notOpened(); return { sent: 0, left: 0 }; }
    })().finally(() => { flushRun = null; });
    return flushRun;
  }

  /**
   * O4 loop 2 (operator, 21 Nov: "the UI shows the honest state everywhere"): the sync manager (sync-manager.js) tracks
   * each check-in and consent move kept on this phone. Its send runs the one flush (crisis first, L94 owner, L165 order,
   * all unchanged), then asks whether that kind is still kept: none left → 'sent'; refused by OUR server → 'failed';
   * still kept → try again on a bounded schedule, then on the next open or 'online'. The help request keeps its own
   * line until loop 3. Nothing here changes what is sent or when the help request goes.
   */
  /** @type {Set<string>} */
  const refusedKinds = new Set();
  let syncSeq = 0;
  /** @type {Record<string, 'waiting' | 'sending' | 'sent' | 'failed'>} */
  let syncStates = $state({});
  const sync = createSyncManager({
    send: async (item) => {
      await flushQueue();
      if (refusedKinds.delete(item.path)) return 'refused';
      let kept;
      try { kept = await keptByPath(); } catch { return 'retry'; } // a queue that cannot be read is never "sent"
      return (kept[item.path] ?? 0) > 0 || (kept['?'] ?? 0) > 0 ? 'retry' : 'sent';
    },
    now: () => Date.now(),
    schedule: (fn, ms) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); },
    backoffMs: [10_000, 60_000, 300_000] // then nothing until the app opens or comes online (§9)
  });
  let settleTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  sync.subscribe((s) => {
    syncStates = s;
    // review: once everything kept has settled, the line is said, then cleared, so an old "Sent." never reads as current
    const all = Object.values(s);
    if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
    if (all.every((x) => x === 'sent' || x === 'failed')) maybeThere = false;
    if (all.length && all.every((x) => x === 'sent' || x === 'failed')) settleTimer = setTimeout(() => { settleTimer = null; sync.clearSettled(); }, 8000);
  });
  let maybeThere = $state(false); // one of them may have arrived already: never "not sent" then
  const SYNC_LINE = /** @type {const} */ ({
    maybe: MAYBE_LINE,
    sending: 'Sending…',
    maybeOut: "Saved on this phone. We can't tell if it was sent yet. You're signed out: sign in here and it goes again.",
    waiting: LATER_LINE,
    failed: 'Not sent: it was not taken. Try again when you can.',
    sent: 'Sent.'
  }); // ⟦COPY-UNREVIEWED⟧
  const syncLine = $derived.by(() => {
    const all = Object.values(syncStates);
    if (!all.length) return '';
    for (const k of /** @type {const} */ (['sending', 'waiting', 'failed'])) if (all.includes(k)) return k === 'waiting' && maybeThere ? (signedOutHere ? SYNC_LINE.maybeOut : SYNC_LINE.maybe) : k === 'waiting' && signedOutHere ? SIGNED_OUT_LINE : SYNC_LINE[k];
    return SYNC_LINE.sent;
  });

  const logic = wire(new Component({ startScreen, startOverlay, boardMode: true, dmUnlocked, rallyTiming }), {
    signedIn: () => signedIn,
    // L67: run fn once the start-up session check (/api/me) has answered — at once if it already has.
    // If the check fails (no signal), fn still runs: nobody is known, and wire.js says what a press does then.
    whenSessionKnown: whenKnown, stillOut: (/** @type {() => void} */ fn) => { void someoneNow().then(fn, fn); },
    // L309: the check failed (no signal) and the hint says someone was signed in on this phone
    hintedOffline: () => !signedIn && hinted, noAnswer: () => !signedIn && sessionFailed, knownOut: () => knownOut, pressedNow, named: () => namedHere(), checkAgain: (/** @type {import('./press-answer.js').Tap} */ tap) => { pressedNow(tap, logic.state.x_ticket === 'notTried'); again(true); }, loadOlder, loadFeed: async () => {
      if (logic.state.x_feed === 'again') return;
      logic.setState({ x_feed: 'again' });
      if (!signedIn) { again(); return; }
      await loadFeed();
      if (logic.state.x_feed === 'ready') /** @type {HTMLElement | null} */ (shell)?.focus({ preventScroll: true }); // the button he pressed is gone
    },
    requestJoin: (payload, resume) => { error = ''; join = { payload, resume }; },
    // M3: the professional path. Profile → server (registration encrypted there); documents through a
    // real file picker (never a gesture, never a camera); status back into the design's E3 wall.
    saveExpertProfile: (profile) => { api('/api/expert/profile', profile).then(() => loadExpertStatus()).catch(() => {}); },
    pickCredential: (kind) => { if (!signedIn) { del = 'signin'; return; } credKind = kind; credInput?.click(); },
    submitExpert: async (resume) => {
      try { const r = await api('/api/expert/status', {}); if (r?.ok) { await loadExpertStatus(); resume?.(); } else notice = r?.reason === 'documents_missing' ? 'Attach all three documents first.' : 'Could not submit. Try again.'; }
      catch { notice = 'Could not reach us. Try again — the help button still works.'; }
    },
    openExpertView: () => { window.location.href = '/expert'; },
    // L706: the in-phone staff shells (E4/D2) show COUNTS ONLY from /api/staff/summary (B's L434, requireStaff). Fetched
    // on screen open (askOnce in wire.js) and on a manual refresh — never on a timer (§9). A failure or 401/403 leaves the
    // shell with no numbers; the native route still opens. Never a man's words, a handle or a decision on the phone.
    loadStaffSummary: () => loadStaffSummary(),
    refreshStaffSummary: () => loadStaffSummary(),
    // M3.6/M3.7: a session request (A24) and the on-call switch (E4)
    requestBooking: async (b) => {
      if (!signedIn) { del = 'signin'; return; }
      try {
        const r = await api('/api/bookings', b);
        bookNotice = r?.ok ? copyOverrides.additions.bookingRequested.value : r?.reason === 'slot_taken' ? copyOverrides.additions.bookingSlotTaken.value : copyOverrides.additions.bookingFailed.value;
        // L611: the calendar is read again, so a time just taken (by him or another man) shows off
        api('/api/experts/' + encodeURIComponent(b.expertHandle) + '/availability').then((a) => { if (a?.ok) logic.setState({ x_avail: { ...(logic.state.x_avail ?? {}), [b.expertHandle]: { days: a.days } }, bookTime: null }); }).catch(() => {});
      }
      catch { bookNotice = copyOverrides.additions.bookingFailed.value; }
    },
    // L607 (W6): A18's switches per room, and what another man chose to show on his profile (A15)
    loadRoomPrefs: (/** @type {string} */ roomId) => {
      api('/api/rooms/prefs?roomId=' + encodeURIComponent(roomId)).then((r) => { if (r?.ok) logic.setState({ x_roomPrefs: { ...(logic.state.x_roomPrefs ?? {}), [roomId]: r.prefs } }); }).catch(() => {});
    },
    saveRoomPref: async (/** @type {string} */ roomId, /** @type {string} */ key, /** @type {boolean} */ on) => {
      const before = logic.state.x_roomPrefs?.[roomId];
      if (before) logic.setState({ x_roomPrefs: { ...logic.state.x_roomPrefs, [roomId]: { ...before, [key]: on } } }); // shown at once
      try {
        const r = await api('/api/rooms/prefs', { roomId, key, on });
        if (r?.ok) { logic.setState({ x_roomPrefs: { ...logic.state.x_roomPrefs, [roomId]: r.prefs } }); if (key === 'moodRing' && on) infoNotice = copyOverrides.additions.moodRingSaved.value; return; }
      } catch { /* falls through: put it back */ }
      if (before) logic.setState({ x_roomPrefs: { ...logic.state.x_roomPrefs, [roomId]: before } }); // not saved: the switch goes back, and he is told
      infoNotice = copyOverrides.additions.bookingFailed.value;
    },
    loadMember: (/** @type {string} */ h) => {
      // U11: the load's state is kept per man, so A15 says when it failed instead of showing nothing
      const put = (/** @type {Record<string, unknown>} */ x) => logic.setState({ x_member: { ...(logic.state.x_member ?? {}), [h]: { ...(logic.state.x_member?.[h] ?? {}), ...x } } });
      put({ state: 'loading', said: '' });
      api('/api/members/' + encodeURIComponent(h)).then((r) => {
        logic.setState({ x_memberRooms: { ...(logic.state.x_memberRooms ?? {}), [h]: r?.ok ? r.rooms : [] } });
        put(r?.ok ? { state: 'ok', blocked: !!r.blockedByMe, shoutouts: r.shoutouts ?? [], scene: r.scene, about: [r.province, r.languages?.length && 'Speaks ' + r.languages.join(', ')].filter(Boolean).join(' · ') } : { state: r?.reason === 'not_found' ? 'gone' : 'error' });
      }).catch(() => put({ state: 'error' }));
    },
    info: (/** @type {string} */ text, title = 'Room settings') => { infoNotice = text; infoTitle = title; },
    // L613 (MJ-04, N11): a room's rules, pins and this week's Fireside
    loadRoomAbout: (/** @type {string} */ roomId) => loadAbout(roomId),
    // L612: the real staff pages (the server checks the role there), and an expert's next real session thread
    openStaffPage: (/** @type {string} */ path) => { if (['/expert', '/moderate', '/review'].includes(path)) window.location.href = path; },
    openSession: async () => {
      infoTitle = 'Session';
      const r = await import('./phone-errands').then((m) => m.nextSession(api)).catch(() => 'failed');
      if (typeof r === 'string') infoNotice = copyOverrides.additions.bookingFailed.value;
      else if (!r) infoNotice = copyOverrides.additions.sessionNone.value;
      else if ('notYet' in r) infoNotice = copyOverrides.additions.sessionNotYet.value.replace('{handle}', r.notYet);
      else location.assign('/messages/' + r.thread);
    },
    // L611 (A24): a real expert's next five days and which times are off
    loadAvailability: (/** @type {string} */ h) => { api('/api/experts/' + encodeURIComponent(h) + '/availability').then((r) => { if (r?.ok) logic.setState({ x_avail: { ...(logic.state.x_avail ?? {}), [h]: { days: r.days } } }); }).catch(() => {}); },
    // L608 (W7): a sticker on a real post, and his recently used ones
    loadRecentStickers: () => { api('/api/stickers').then((r) => { if (r?.ok) logic.setState({ x_recentStickers: r.recent }); }).catch(() => {}); },
    sendSticker: async (/** @type {string} */ postId, /** @type {string} */ category, /** @type {number} */ number) => {
      try {
        const r = await api('/api/posts/' + encodeURIComponent(postId) + '/sticker', { category, number });
        if (r?.ok) {
          play('send');
          const label = category + ' · ' + number;
          logic.setState({ x_recentStickers: [label, ...(logic.state.x_recentStickers ?? []).filter((/** @type {string} */ x) => x !== label)].slice(0, 4) });
          infoTitle = 'Stickers'; infoNotice = copyOverrides.additions.stickerSent.value; // L623: an honest success state (Feaster audit point 4, 7 Nov)
          return;
        }
        infoTitle = 'Stickers'; infoNotice = r?.reason === 'experts_never' ? copyOverrides.additions.stickersStaff.value : copyOverrides.additions.bookingFailed.value;
      } catch { infoTitle = 'Stickers'; infoNotice = copyOverrides.additions.bookingFailed.value; }
    },
    markNotificationsRead: () => { api('/api/notifications', {}).catch(() => {}); },
    // F17: a signed-in man's messages are their own pages (/messages); the server decides who may write to whom
    openInbox: () => { location.assign('/messages'); },
    openDm: (handle) => { if (!signedIn) { del = 'signin'; return; } location.assign('/messages/ask?handle=' + encodeURIComponent(handle)); },
    blockDm: async (handle, on) => {
      if (on) { location.assign('/safety/block?handle=' + encodeURIComponent(handle)); return true; } // F19: the block page says what it does, and asks about a crew they share (N10, MS-13)
      if (!myHandle) { location.assign('/settings/blocked/unblock?handle=' + encodeURIComponent(handle)); return true; } // F30: that page finds out who he is
      // review U11: A15 shows the block as busy while it travels (no second tap, no guessed label)
      const mem = (/** @type {Record<string, unknown>} */ x) => { if (logic.state.x_member?.[handle]) logic.setState({ x_member: { ...logic.state.x_member, [handle]: { ...logic.state.x_member[handle], ...x } } }); };
      mem({ busy: true, said: '' });
      try {
        const r = await (await import('./message-store')).actSafe(fetch, { kind: 'block', who: myHandle, at: Date.now(), handle, on: false });
        mem({ busy: false });
        if (r.state === 'waits') { mem({ said: (await import('./safety-tools.js')).notYet(r.reason) + ' Until then he stays blocked.' }); return false; }
        if (r.state === 'done') {
          // U11: A15 shows the same truth
          mem({ blocked: false, said: copyOverrides.additions.memberUnblocked.value });
          return true;
        }
      } catch { /* unchanged */ }
      mem({ busy: false, said: copyOverrides.additions.memberBlockFailed.value });
      return false;
    },
    // M5.3: the majita rally — ask, read, write a word (words are ordinary replies: same path, same pre-sort)
    requestRally: async (postId, on, undo) => {
      if (!signedIn) { undo?.(); del = 'signin'; return; }
      const r = await api('/api/rally/' + encodeURIComponent(postId), { on }).catch(() => null);
      if (r?.ok) return;
      undo?.(); // F131: the button never says "Rally asked" for an ask MCSA does not have
      infoTitle = 'Rally';
      infoNotice = on ? (r?.reason === 'daily_cap' ? 'Not sent. You have asked for as many rallies as one man can in a day.' : r?.reason === 'declined' || r?.reason === 'already_open' || r?.reason === 'not_found' ? 'Not sent. A rally can no longer be asked for on this post.' : 'Not sent. Your ask for a rally did not go through. Try again.') : 'Not saved. Your ask for a rally is still there. Try again.';
    },
    openRally: (postId) => {
      logic.setState((/** @type {any} */ st) => { // F26: each rally has its own unsent words
        if (st.x_rallyFor === postId) return {};
        const { [postId]: mine = '', ...boxes } = { ...st.x_rallyText, ...(st.x_rallyFor ? { [st.x_rallyFor]: st.comment } : {}) };
        return { x_rallyFor: postId, x_rally: null, x_rallyText: boxes, comment: st.x_rallyFor ? mine : mine || st.comment };
      }); // L603: a re-read of the same rally keeps the card
      readRally(postId);
    },
    // F5: a word that was not saved goes back in its box and he is told why, the same as a post
    sendRallyWord: async (postId, roomId, body) => {
      await new Promise((ok) => whenKnown(() => ok(null)));
      if (!signedIn) del = 'signin';
      else if (await sendPost({ roomId, body, parentId: postId })) { readRally(postId); return; }
      const back = (/** @type {string} */ box) => [body, box].filter((w) => w?.trim()).join('\n');
      logic.setState((/** @type {any} */ st) => (st.x_rallyFor === postId ? { comment: back(st.comment) } : { x_rallyText: { ...st.x_rallyText, [postId]: back(st.x_rallyText?.[postId]) } }));
    },
    saveLessonProgress: (trackId, done) => { api('/api/learn/progress', { trackId, done }).then((r) => logic.setState({ x_earned: r?.manPower })).catch(() => {}); },
    setOnCall: async (active) => {
      try { const r = await api('/api/expert/oncall', { active }); if (r?.ok) logic.setState({ x_onCall: { active: r.active, isBackup: r.isBackup }, onCall: r.active }); }
      catch { /* unchanged on failure */ }
    },
    saveAvatar: (recipe) => { const sent = api('/api/profile/avatar', { recipe }).catch(() => {}); if (fresh) { fresh = false; const t = Date.now(), n = taps, hush = isQuiet(); quiet(false); sent.then((r) => { if (r?.ok && !hush && taps === n && Date.now() - t < 5000 && v.screenId === 'home') location.assign('/welcome/walkout'); }); } }, // F22, N99: once, right after he joined; never after Help, late, or with no signal
    // the post appears in the feed at once (the mock-up's own behaviour) and is saved behind it. F1: if it was not saved
    // he is told, it leaves his feed, and his words go back in the box; sending again can't post it twice (clientRef).
    savePost: async (/** @type {any} */ post, /** @type {any} */ id, /** @type {any} */ said) => {
      const mine = (/** @type {any} */ p) => p.id === id, sent = said ? await sendPost(post) : await keepAndSend(post, id);
      if (sent === null) return; // it waits
      // F26: when it did not go, his words go back in the box they came from; if he is writing there again, it stays where it is, "Not posted", with Try again
      const room = post.roomId, kept = (/** @type {any} */ p, /** @type {any} */ busy) => (busy?.trim() ? [{ ...p, failed: post }] : []);
      if (said) { // said in a room
        const put = (/** @type {any} */ st, /** @type {any} */ f) => ({ ...st.x_roomPosts, [room]: (st.x_roomPosts?.[room] ?? []).flatMap((/** @type {any} */ p) => (p.key === said ? f(p) : p)) });
        if (sent) { logic.setState((/** @type {any} */ st) => ({ x_roomPosts: put(st, (/** @type {any} */ p) => ({ ...p, id: sent })), x_myRooms: [...new Set([...(st.x_myRooms ?? []), room])] })); void loadRoom(room); void loadFeed(); }
        else logic.setState((/** @type {any} */ st) => { const busy = st.x_roomText?.[room]; return { x_roomPosts: put(st, (/** @type {any} */ p) => kept(p, busy)), ...(busy?.trim() ? {} : { x_roomText: { ...st.x_roomText, [room]: post.body } }) }; });
        return;
      }
      if (sent) { logic.setState((/** @type {any} */ st) => ({ posts: st.posts.map((/** @type {any} */ p) => (mine(p) ? { ...p, savedAs: 'r:' + sent } : p)) })); void loadFeed(); return; }
      putBack(logic, post, id);
    },
    // F32: his words go back in the box; if it had gone meanwhile, Home shows it
    takeBack: async (/** @type {number} */ row, /** @type {string} */ id) => {
      if (logic.state.text.trim()) { queuedNotice = 'Not taken back. You are writing another post: share it or clear it first. This one keeps waiting.'; return; }
      const post = await import('./post-store').then((m) => m.takePost(row)).catch(() => null);
      if (post) { putBack(logic, post, id); logic.go('composer'); } else { void showWaiting(); void loadFeed(); }
    },
    // G1: no signal → kept on this phone, encrypted, and sent when the app next opens online
    // L165 (step 6 review): his NEWEST move of a switch wins. An older move of the same switch, kept on the phone with no
    // signal, is removed first, and the queue's flush waits for that removal (local only, never for the network), so the
    // old move can never land after the new one.
    saveConsent: (purpose, granted) => pushConsent(purpose, granted),
    // L709 (s11(2)(b)): show / withdraw / give-again the special-information "feelings" consent from the privacy centre.
    // GET /api/consent carries the current state + the wording version he agreed to (x_feelings); withdraw and grant go
    // through the SAME offline-aware consent queue (pushConsent), so an offline move says "not sent yet", never "withdrawn".
    // Help is never gated by this consent. The re-grant is explicit: the A2 sentence, a tick (feelingsTicked), a button.
    loadFeelingsConsent: () => loadFeelingsConsent(),
    askWithdrawFeelings: () => { if (!signedIn) { del = 'signin'; return; } feelings = 'withdraw'; },
    askGrantFeelings: () => { if (!signedIn) { del = 'signin'; return; } feelingsTicked = false; feelings = 'grant'; },
    // L91 DG1: one ref per check-in; the queued copy keeps it, so a lost reply + retry lands once
    saveCheckin: (moodId) => {
      const at = Date.now();
      // F46: into his own picture, if he turned it on. Refused, because he took his consent back elsewhere: the picture goes too
      let noConsent = false;
      const again = lostCheckin?.moodId === moodId && (secondsSince(lostCheckin.at) ?? Infinity) < sameCheckinMinutes * 60 ? lostCheckin.ref : undefined;
      const sent = saveOrQueue('/api/checkin', { moodId, clientRef: again ?? newClientRef() }, (why) => { noConsent = why === 'consent_required'; });
      sent.then((r) => { if (r?.ok && r.inList === true) logic.setState({ x_heavyTold: true }); }); // MJ-03: the card's line about the list, only now
      toWeek(async (m) => { await m.keepTap(moodId, at); await sent; if (noConsent) await m.turnOff(); });
    },
    // nothing was sent: he is told, and the card does not say "Checked in" (after the tap's own state change)
    checkinNotSent: () => {
      if (sessionFailed) queuedNotice = NOT_SENT_LINE();
      else { queuedNotice = NO_ONE_LINE; signedOutHere = true; }
      queueMicrotask(() => logic.setState({ checkedIn: false }));
    },
    consentNotSent: () => { if (sessionFailed) queuedNotice = NOT_SENT_LINE(); else { queuedNotice = NO_ONE_LINE; signedOutHere = true; } }, // L165: a consent move is never lost silently
    // L302: a post, a lesson step or the avatar, the same; once per page, so it never covers every tap (review, 10 Nov)
    choiceNotSent: (always = false) => { if (sessionFailed && (always || !choiceNoticeShown)) { choiceNoticeShown = true; queuedNotice = NOT_SENT_LINE(); } },
    downloadData: async () => {
      await new Promise((ok) => whenKnown(() => ok(null)));
      if (!signedIn) { del = 'signin'; return; }
      location.assign('/settings/download-data'); // F45: one place to download, where he can type his passphrase and see what went wrong
    },
    requestDelete: () => whenKnown(async () => {
      notice = '';
      if (!signedIn) { del = 'signin'; return; }
      try { Leave = (await import('./leave-check')).LeavePanel; if (!onHelp()) del = 'confirm'; }
      catch { infoTitle = 'Delete your data'; infoNotice = 'Could not reach us. Try again — the help page still works.'; }
    }),
    needSignIn: () => { del = 'signin'; },
    // M6: a visible button on every post/message/profile/thread files a report; never a gesture
    report: (target) => { if (signedIn) report(target); else del = 'signin'; },
    reportDemo: () => { report('demo'); },
    // A7: a Tier-1 ticket alongside the numbers (never instead of them); best-effort, timed out, silent on failure
    // L93 (F-009 A+B): the numbers are already on screen; the request is kept encrypted on the phone and retried on a
    // bounded schedule with one ref, and the line under the numbers says where it is. Only "not_safe" reaches here.
    raiseTicket: (_hint, opts) => { waiting = false; if (!keptAsk.yes(opts)) helpRequester.start(opts); }, askedNo: () => { waiting = false; keptAsk.no(); }, pressed: () => { lastPress = Date.now(); keptAsk.pressed(); if (String(logic.state.x_kept).endsWith(HELP_DELETED_LINE)) sayKept(); }, // "We won't send it" is not the answer to this press
     requestOpen: () => helpRequester.open(), unanswered: () => helpRequester.unanswered(), tryAgain: (nameless, at) => { const goes = helpRequester.tryAgain(nameless, at); if (goes) waiting = false; return goes; }, outElsewhere: () => outElsewhere, handle: () => myHandle, notHim: () => { void helpRequester.notHim(); }, lookAgain: () => { void watch.look(true); }, // L133: opts.askedNow — he said Yes in the moment
    loadExperts: () => { void loadExperts(); },
    openRoom: (roomId) => { if (roomId.startsWith('c-') && logic.state.x_rooms !== 'ok') void loadCommunity(); loadRoom(roomId); loadAbout(roomId); },
    openPost: (postId) => { location.assign('/posts/' + encodeURIComponent(postId)); },
    // U9 (A17 Saved): his list and one post in or out of it. The button changes only once the server said yes.
    loadSaved: () => { void loadSaved(); },
    setSaved: async (postId, on) => {
      if (savingNow.has(postId)) return; // review U9: a double tap sends one request, not two opposite ones
      savingNow.add(postId);
      savedSeq++; // a list load already in flight is now stale
      try {
        const r = await api('/api/saved', { postId, on });
        if (!r?.ok) { infoTitle = 'Saved'; infoNotice = copyOverrides.additions.saveFailed.value; return; }
        logic.setState({ savedIds: { ...(logic.state.savedIds ?? {}), ['r:' + postId]: on } });
        const x = logic.state.x_saved;
        if (x && !on) { logic.setState({ x_saved: { ...x, posts: x.posts.filter((/** @type {{ id: string }} */ p) => p.id !== postId) } }); if (x.state === 'loading') void loadSaved(); }
        else if (x && on) void loadSaved();
      } catch { infoTitle = 'Saved'; infoNotice = copyOverrides.additions.saveFailed.value; } finally { savingNow.delete(postId); }
    },
    react: (postId, kind, on) => (reacting++, api('/api/posts/' + encodeURIComponent(postId) + '/react', { kind, on }).then((r) => { if (r?.ok && on) play('react'); return r; }).catch(() => {}).finally(() => { reacts++; if (!--reacting && late) { late = false; void loadFeed(); } })), // L603: returns the save, so a rally can re-read its count after it
    setMembership: async (roomId, member) => {
      let res = null;
      try {
        res = await api(member ? '/api/rooms/join' : '/api/rooms/leave', { roomId });
        if (!res?.ok) throw 0;
        // L628 (MJ-04): on a JOIN, show the room's rules sheet once (who holds it, the rules, the pins)
        logic.setState({ x_myRooms: res.rooms, ...(member ? { x_rulesSheetFor: roomId } : { x_rulesSheetFor: null }) });
        loadAbout(roomId); // F10: and its rules
        void loadRoom(roomId); // joining reveals a sensitive room's posts; leaving hides them again
        loadFeed();
      } catch { queuedNotice = (member ? 'Not joined. ' : 'We could not confirm that you left. ') + (res ? 'Try again in a few minutes.' : 'Check your signal and try again.'); }
    },
    // F42 (N38): he reads what goes from this phone first. The page that says so may not come (no signal): then the browser asks
    logOut: async () => {
      const m = await import('./log-out').catch(() => null);
      liveGoing = helpRequester.unanswered();
      if (m) { Out = m.Panel; del = 'logout'; } else if (confirm((toGo() || olderGoing ? 'Your request for a person may not have gone, and logging out deletes it. Please use a number now. ' : '') + 'Log out? Your journal and goals are only on this phone, and this deletes them for good.')) await logOut();
    }
  });
  // svelte-ignore state_referenced_locally
  if (demo) logic.state.x_demo = true;
  // svelte-ignore state_referenced_locally
  if (startMan) logic.state.memberId = 'u:' + startMan;

  // Device storage policy (Gate 0.5, approved): log-out wipes everything user-linked but KEEPS
  // the crisis card + app shell (they hold no personal data). F337 (operator: "Yes, deletion keeps it"): so does a deletion. `everyone`: other men's things here too
  async function wipeDevice({ everyone = false, listed: able = true } = {}) {
    const cut = helpRequester.unanswered(), end = helpRequester.cancel(), named = cut && end === 'sentNamed', never = cut && end === 'signedOut'; // L93: sign-out and deletion stop any help request still being retried
    const lost = forgetHim().lost || (cut && !named && !never);
    if (!everyone && !loggedOut) { // MCSA did not answer, so this page stays: he reads what has become of it
      if (named) { if (onHelp()) logic.setState({ x_ticket: 'sentNamed' }); else reached(copyOverrides.additions.ticketSentNamed.value); } // the team has it: never "we can't tell"
      if (lost || never) helpEnded(lost ? HELP_GONE_LINE : HELP_NEVER_LINE); // an older one that was lost is the one we can't tell about
    }
    sync.cancelAll(); // O4: and every kept write's timers and lines
    refusedKinds.clear();
    // G1, K4, L795: his settings and lists go at once, and his encrypted stores (journal, goals, messages, the queue) are written down by name
    // and deleted, each one once. Waited for 3 s at most, so log-out can never hang; what is late is finished by any page (+layout.svelte).
    // L309 review: a hint still being written must land before the queue goes, not after it
    const listed = able ? beginClearing(everyone) : null, gone = hintWrite.then(() => clearRest(listed));
    await Promise.race([gone, new Promise((r) => setTimeout(r, 3000))]);
  }

  /** @type {any} F42: loaded when he asks to log out */
  let Out = $state.raw();
  let liveGoing = $state(false); // a request made on this page had no answer when he asked to log out: kept on the phone or not, logging out ends it
  let half = $state(false); // the phone is cleared, but the server never said he is out: log-out-owed.js ends it when it can
  /** @type {(() => void) | undefined} */
  let offHelp;
  const onHelp = () => !!(v.is?.help || v.is?.crisis);
  let wasOnHelp = false;
  $effect(() => {
    const on = onHelp();
    // MJ-03: the heavy-day part belongs to that one visit. A log-out that is only half done is said again when he comes back from the numbers
    if (!on) { offHelp?.(); offHelp = undefined; untrack(() => { if (logic.state.x_heavy || logic.state.x_kept) logic.setState({ x_heavy: false, x_kept: '' }); if (wasOnHelp && half && Out && !del) del = 'logout'; }); }
    wasOnHelp = on;
  });
  const offHelpNow = async () => { while (onHelp()) await new Promise((/** @type {() => void} */ go) => { offHelp = go; }); };
  const asking = () => WAITING.includes(logic.state.x_ticket), toGo = () => asking() || helpRequester.unanswered();
  /** the app takes him to the numbers itself: no panel of its own stays in front of them */
  function helpInFront() { del = null; cancelFeelings(); v.goHelp(); }
  const LEAVING = copyOverrides.additions.helpLeaving.value;
  /** He is logged out, so an older request of his stops here. The numbers, with that beside them, where only this page had it: nothing else could tell him */
  function endOlder() {
    noRound();
    const was = older.stop();
    if (was.lost && !onHelp()) helpInFront();
    if (was.any && onHelp()) logic.setState({ x_kept: copyOverrides.additions.helpStopped.value });
  }
  /** his request for a person can never go as his now: stop it, and say so, never "it goes when there's signal" */
  function dropTicket() {
    if (!asking()) return false;
    const end = helpRequester.cancel();
    removeWhere((p) => p === '/api/crisis/tickets').catch(() => {});
    logic.setState({ x_ticket: end });
    return true;
  }
  /**
   * F261: he asked for a person on HELP during a log-out. While that waits, the log-out is off ('s', "stopped", where log-out-owed.js keeps
   * what is owed), from the press on: closing the app there must not let the next open delete it. Settled, or it could not be kept: owed again.
   * Once another tab has cleared the phone there is nothing left to stop, only a late delete: it stays owed, his sign-in with it.
   * Only this log-out's own note is changed: another tab may have finished it, and somebody else be here (L795).
   * @type {'' | 'ow' | 'w'} what this page's log-out still has to do */
  let leavingNow = '';
  const stopped = () => owes('s');
  function holdLogOut() {
    if (!leavingNow) return;
    // once MCSA has ended his sign-in only a request without his name can wait: the phone is cleared all the same, now or at the next open
    if (asking()) { if (owes('w') && !clearingBegun() && !loggedOut) owe('s'); } else if (stopped()) owe(leavingNow);
  }
  /** F316: Safari and Firefox cut the question to MCSA off when he goes to another page. That is not "no signal", and nobody can read the message on a
   *  page that is going: the log-out stays owed, and the next page finishes it or tells him. iPhones don't say that a page will be left, only that it
   *  is: a message shown less than two seconds before that wasn't read either. */
  let leavingAt = 0, cutOff = false, saidAt = 0, wrote = ''; // leaving counts for one second (the cut comes within 0.05)
  // iPhones never say it: there, a tap on a link the app did not take for itself is the word (F323)
  let callAt = 0; // a tap that opens the phone or a message says "leaving" too, and stays: he is told. Never by a wait: a slow next page leaves this one up for seconds
  function pageLeft() { if (infoNotice && !signedIn && Date.now() - saidAt < 2000 && !['s', 'o', 'w'].some((w) => owes(/** @type {'s'} */ (w)))) owe('s', wrote = String(Math.random())); }
  /** told once, on the next open. It never says why: somebody else may be holding the phone */
  function sayStopped(noAnswer = false) {
    if (!stopped() || leavingNow || onHelp() || (noAnswer && cutOff)) return;
    saidAt = noAnswer ? Date.now() : 0;
    owe(''); itStopped();
  }
  function itStopped() {
    infoTitle = 'We stopped the log-out'; infoNotice = 'It did not finish, so nothing was deleted from this phone. Log out again when you are ready.'; // words approved by the operator, 26 Dec 2026
  }
  /** The phone is cleared; only his sign-in is still to be ended. Never the clearing again: what is here now is another man's. */
  async function endSignIn() {
    let noted = true;
    try { void localStorage.length; } catch { noted = false; } // storage is blocked: no note could be kept, so MCSA is asked from here
    await settleOut();
    if (noted ? owes('o') : !someoneNew() && !(await api('/api/auth/signout', {}).then((r) => r?.ok === true, () => false))) return;
    await offHelpNow();
    window.location.href = '/';
  }
  // ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧: these two tell him to call now, so the numbers come first
  const CLEARED_LINE = 'This phone is cleared. Your request for a person may not have gone yet. Please use a number now.';
  const STOPPED_LINE = 'Your request for a person is not finished, so nothing was deleted. Please use a number now. Log out again later.';
  let loggedOut = false; // MCSA ended his sign-in from this page. It may stay up for the numbers, but he is not here any more, whatever the phone still remembers (L946)
  let goingOut = $state(false); // this page's own log-out is under way: what another tab clears meanwhile does not send this page off (outElsewhere)
  async function logOut() {
    if (half) return endSignIn();
    goingOut = true;
    const before = asking(), named = cookieMan() ?? '';
    const listed = await leavingMan(myHandle, named); // F135, L795: whose records go is written down first, so the clearing never has to guess
    owe('ow'); // before anything else: closing the app now does not undo it
    if (!before) { leavingNow = 'ow'; holdLogOut(); }
    const out = await api('/api/auth/signout', {}).then((r) => r?.ok === true, () => false);
    const left = owes('w') || stopped(); // L795: another tab may have cleared the phone by now, and somebody else be here: then nothing is cleared again
    owe((out || someoneNew() ? '' : 'o') + (left ? 'w' : '')); // somebody has signed in since: his sign-in is not the one to end
    if (leavingNow) { leavingNow = out ? 'w' : 'ow'; holdLogOut(); }
    if (out) { signedIn = hinted = sessionFailed = false; loggedOut = knownOut = true; keptAsk.clear(); endOlder(); dropTicket(); logic.setState(logic.state.x_askNow ? { x_askNow: 'gone' } : {}); } // and the button that asked as him goes
    await offHelpNow(); // he pressed HELP meanwhile: nothing takes the numbers from him
    if (out && toGo()) { // asked for there after the log-out: leaving stops it, so he is told that first, once, beside the numbers
      helpInFront(); logic.setState({ x_kept: LEAVING });
      await offHelpNow();
    }
    const gone = !!listed && !notCleared(); // another tab has finished the clearing
    const off = !gone && !out && leavingNow && left && !owes('w'); // stopped, here or by another tab that has told him so
    leavingNow = '';
    if (gone && !out && (asking() || helpRequester.unanswered())) { // the page keeps trying, then leaves (outElsewhere). F305: also for one the phone does not keep
      told = true;
      infoTitle = 'Log out'; infoNotice = CLEARED_LINE; outElsewhere = true; goingOut = false;
      return;
    }
    if (!out && !before && (asking() || off)) { // he asked for a person there, and it has not gone: that comes before any log-out
      owe(''); infoTitle = 'We stopped the log-out'; infoNotice = asking() || helpRequester.unanswered() ? STOPPED_LINE : 'It did not finish, so nothing was deleted from this phone. Log out again when you are ready.';
      goingOut = false;
      return;
    }
    let able = listed;
    if (!able && makeRoom() && (able = await leavingMan(myHandle, named))) owe((out ? '' : 'o') + 'w'); // the phone was full: written down now, so another man's things stay
    await wipeDevice({ listed: able });
    if (!able && !out) owe('o'); // there is room to write it now
    if (out) { await offHelpNow(); window.location.href = '/'; return; }
    signedIn = hinted = outElsewhere = goingOut = false; half = true; myHandle = '';
    if (!onHelp()) { if (Out) del = 'logout'; else { infoTitle = 'Log out'; infoNotice = "This phone is cleared, but MCSA didn't answer: your sign-in here ends when MCSA is next opened with signal."; } }
    void settleOut();
  }
  /** who is here? a log-out still owed goes first, and until it has gone nobody is. F287: he may log out in another tab while the answer is on its
   *  way: every log-out takes the phone's marker away, so an answer from before one is dropped, and it is asked again, once. */
  async function askMe() {
    for (let again = true; ; again = false) {
      await settleOut();
      if (owes('o')) throw new Error('log-out owed');
      const life = cookieMan() ? makeMark() : markNow(), me = await api('/api/me'); // made only where somebody has just signed in: a visitor's phone gets none
      if (!life || markNow() === life) return me;
      if (!again) throw new Error('logged out meanwhile');
    }
  }
  /** F337, F338: one more try for a request for a person that has not gone. A phone with no signal may not get this file: then nothing says that nothing waits */
  async function tryHelp(told = false) {
    const m = await import('./one-more-try.svelte');
    refusedKinds.delete('/api/crisis/tickets');
    // an older one he has said yes to waits for its try as well; what became of it is said in its own notice
    return m.oneMoreTry({ open: () => helpRequester.unanswered() || olderGoing, line: () => logic.state.x_ticket || (helpTold ? 'sent' : ''), no: () => refusedKinds.has('/api/crisis/tickets'),
      again: () => Promise.all([helpRequester.unanswered() && helpRequester.goNow(), flushQueue()]) }, told);
  }
  function stay() { del = null; setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-action="logOut"]'))?.focus()); }

  /** @type {any} F36 (ST-23): loaded when he asks to delete, so it is there if the reply is lost */
  let Leave = $state.raw();
  /** F36 (ST-23): delete, or find out if an earlier press went through. leave-check.ts decides what is true and what to show. */
  async function leaving(/** @type {boolean} */ press, /** @type {any} */ me = undefined, /** @type {string | undefined} */ pass = undefined) {
    if (busy) return;
    busy = true; notice = '';
    try {
      const m = await import('./leave-check');
      Leave = m.LeavePanel;
      [del, notice] = await m.run(api, press ? myHandle : null, me, () => [del, logic.state.screen], () => (del = 'checking'),
        async () => { signedIn = sessionFailed = false; if (helpRequester.unanswered()) await tryHelp().catch(() => {}); return wipeDevice({ everyone: true }); }, pass);
    } catch { if (press) notice = 'Could not reach us. Try again — the help page still works.'; }
    finally { busy = false; }
  }

  // L709 (s11(2)(b)): withdraw / re-grant the feelings special-information consent. Both go through pushConsent (the
  // offline-aware consent queue), so an offline move queues and says "not sent yet" — never a false "withdrawn". The
  // re-grant is explicit: it does nothing until he has ticked the A2 sentence (feelingsTicked). After either, re-read the
  // server so the card shows the new state + the new wording version. Help is never gated by this consent.
  function cancelFeelings() { feelings = null; feelingsTicked = false; }
  async function confirmWithdrawFeelings() { const move = pushConsent('special_info_feelings', false); cancelFeelings(); await move; await loadFeelingsConsent(); }
  async function confirmGrantFeelings() { if (!feelingsTicked) return; const move = pushConsent('special_info_feelings', true); cancelFeelings(); await move; await loadFeelingsConsent(); }

  // Ground rule 3: demo data is always labelled. These screens show no seeded people/posts.
  const NO_DEMO_CONTENT = new Set(['landing', 'role', 'popia', 'consent', 'avatar', 'crisis', 'help']);
  // F23: signed in, these hold only what the server sent (his notifications once they have come; a man's page once it is a real man's)
  const allReal = () => (signedIn || (hinted && v.screenId === 'home')) && (['home', 'rooms', 'room', 'settings'].includes(v.screenId) || (v.screenId === 'profile' && logic.state.x_me?.handle) || (v.screenId === 'notifs' && Array.isArray(logic.state.x_notifs)) || (v.screenId === 'member' && String(logic.state.memberId).startsWith('u:')));
  // L425: DEMO ONLY in the screen inventory: built as a design, nothing saved yet. J4 (29 Nov): the list had gone stale; five
  // screens that work (stickers, profile, member, search, the moderator queue's real counts) still said "Not live yet".
  // Now exactly the inventory's DEMO ONLY and ON THE FIRE screens (tests/unit/website-components.test.ts holds the two together).
  const ON_THE_FIRE = new Set(['map', 'bigbro', 'session', 'escalation']); // U9: A17 Saved, U10: D1 Room health work now
  let tick = $state(0);
  logic.onChange = () => tick++;
  const v = $derived.by(() => {
    tick; // re-derive whenever the logic calls setState
    return logic.renderVals();
  });
  $effect(() => { if ((!signedIn || codes) && (v.screenId === 'help' || v.screenId === 'crisis')) quiet(true); }); // F22

  /** a room's rules, pins and weekly Fireside; read again each time he opens it (F10). L626: { denied } for a members-only room */
  function loadAbout(/** @type {string} */ roomId) { api('/api/rooms/' + encodeURIComponent(roomId) + '/about').then((r) => { if (r?.ok) logic.setState({ x_roomAbout: { ...(logic.state.x_roomAbout ?? {}), [roomId]: { heldBy: r.heldBy, rules: r.rules, pins: r.pins, weekly: r.weekly } } }); else if (r?.reason === 'bad_room') logic.setState({ x_roomAbout: { ...(logic.state.x_roomAbout ?? {}), [roomId]: { denied: true } } }); }).catch(() => {}); }
  /** L613/L624 (N7): the rooms opened from requests; x_rooms says whether the list came */
  /** F25: Home's posts; when they cannot be fetched he is told, and what he already has stays */
  let feeds = 0, reacts = 0, reacting = 0, late = false; // only the newest answer counts; one read before a Respect was saved is asked for again
  /** @returns {Promise<void>} */
  async function loadFeed() {
    const n = ++feeds, r = reacts;
    let f = null;
    try { f = await api('/api/feed'); } catch { /* no answer */ }
    if (n !== feeds) return;
    if (f?.ok && reacting) { late = true; return; } // a Respect is on its way: read again once it has landed
    if (f?.ok && r !== reacts) return loadFeed();
    if (f?.ok) {
      applyFeed(logic, f.posts, myHandle, f.next);
      void his.then((m) => m?.keepPosts(myHandle, f.posts, quietRoom)).catch(() => {});
    } else { logic.setState({ x_feed: f?.reason === 'signed_out' ? 'signed_out' : 'failed' }); if (f?.reason !== 'signed_out') void showKept(); }
  }
  const showWaiting = () => import('./post-store').then((m) => m.showWaiting(logic)).catch(() => {});
  const quietRoom = (/** @type {string} */ id) => SEARCH_HIDDEN_ROOMS(id) || roomsNeverNamed.includes(id);
  let typing = false; // he has words in a box, or had until a moment ago
  let his = /** @type {Promise<typeof import('./post-store') | null>} */ (Promise.resolve(null)); // this phone may keep things for him once this is done
  /** F31: no answer: the posts this phone last saw, if he has none on the screen */
  const showKept = () => import('./post-store').then((m) => m.showPosts(logic, applyFeed)).catch(() => {});
  $effect(() => { if (v.unsent || typing) { typing = !!v.unsent; import('./post-store').then((m) => m.typed(logic, myHandle)).catch(() => {}); } }); // F32: what he is writing is kept
  $effect(() => {
    const went = () => { void showWaiting(); void loadFeed(); };
    // F338: one that waits between two tries counts too: he reads at the numbers that it has not gone, before this page leaves
    const gone = () => { if (!outElsewhere && (signedIn || hinted)) { askedThen = asking() || ['notSaved', 'notTaken', 'notSure'].includes(logic.state.x_ticket); outElsewhere = true; } };
    const heard = (/** @type {StorageEvent} */ e) => { if (e.key === 'mcsa.begun.v1' && e.newValue) gone(); }; // a log-out is clearing this phone; this page may never have opened a store
    addEventListener('mcsa:posted', went); addEventListener('mcsa:logged-out', gone); addEventListener('storage', heard);
    return () => { removeEventListener('mcsa:posted', went); removeEventListener('mcsa:logged-out', gone); removeEventListener('storage', heard); };
  });
  // L795: he logged out in another tab, so what is his goes from this one too: as soon as his recovery codes are put away, he is off the numbers, and
  // a request for a person has settled. What became of that request stands under the numbers, so he is taken there first. A phone that never gets
  // through stops trying after the last attempt (config/crisis-retry.v0.json); he is told then that it did not go.
  const LAST_TRY_MS = (/** @type {number} */ (attemptsAtSeconds[attemptsAtSeconds.length - 1]) * (1 + jitterFraction)) * 1000 + attemptTimeoutMs;
  // F305: a request the phone could not keep ('notSaved') has only this page, so the page waits for it as well, off HELP too. The last try takes him to
  // the numbers once, with "Not sent" there; it is never called off, and goes if signal comes while he is on HELP. One whose kept copy the log-out took
  // (taken) is told on HELP at once, and the page leaves with him, as before; not where "may not have gone yet" was just said (told).
  let outElsewhere = $state(false), lastWord = $state(false), told = false, askedThen = false, tellBy = 0;
  $effect(() => {
    if (!outElsewhere || codes || goingOut) return;
    const help = onHelp(); void v;
    if (asking()) { askedThen = true; lastWord = false; tellBy ||= Date.now() + LAST_TRY_MS; const t = setTimeout(dropTicket, Math.max(0, tellBy - Date.now())); return () => clearTimeout(t); }
    if (!lastWord && helpRequester.unanswered() && (told || !helpRequester.taken())) {
      askedThen = true; tellBy ||= Date.now() + LAST_TRY_MS;
      const t = setTimeout(() => { if (onHelp()) askedThen = false; lastWord = true; }, Math.max(0, tellBy - Date.now())); return () => clearTimeout(t); // on HELP he has read it already
    }
    tellBy = 0; // F261: settled. One he makes later gets its own time
    if (askedThen) { askedThen = false; if (!help) { untrack(() => { infoNotice = ''; v.goHelp(); }); return; } }
    if (!help) location.replace('/');
  });
  /** F28: the next page of Home, below what he has; one that a newer Home overtook is dropped */
  async function loadOlder() {
    const at = logic.state.x_next, n = logic.state.posts.filter((/** @type {any} */ p) => p.real).length;
    if (!at || logic.state.x_older === 'again') return;
    logic.setState({ x_older: 'again' });
    let f = null;
    try { f = await api('/api/feed?after=' + encodeURIComponent(at)); } catch { /* no answer */ }
    if (f?.reason === 'signed_out') { logic.setState({ x_feed: 'signed_out', x_older: '' }); return; }
    const on = document.activeElement; // he may be writing a report by now: then his place is left alone
    if (f?.ok && logic.state.x_next === at) {
      applyFeed(logic, f.posts, myHandle, f.next, true);
      if (on === document.body || on?.matches('[data-action="loadOlder"]')) setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelectorAll('.thread > .post')[n] ?? shell)?.focus({ preventScroll: true })); // the first new one
    }
    logic.setState({ x_older: f?.ok ? '' : f ? 'busy' : 'failed' });
  }
  /** what only the server knows about him; read at the start and again when he has just joined */
  function loadHis() {
    (window.requestIdleCallback ?? setTimeout)(() => { import('./screens/NotifsScreen.svelte').catch(() => {}); }); // G102: not in the first visit; fetched while he looks at Home, so his first tap on the bell does not wait
    his = import('./post-store').then((m) => m.open(fetch, logic, myHandle, quietRoom).then(() => m)).catch(() => null);
    let first = false; // a block or mute that waits goes before Home is read, so he does not see that man again
    try { first = localStorage.getItem('mcsa.later.v1') !== null; } catch { /* storage may be blocked */ }
    if (first) void his.then(() => loadFeed()); else void loadFeed();
    // another man's kept inbox and unsent messages go from this phone once the server names him; F30: also when he has just joined
    // L613/L624 (N7): rooms opened from approved Fireside requests join the room list, for signed-in men only
    void loadCommunity();
    // M5.1/M5.2: his notifications (server-composed lines) and how far he got in Learn
    api('/api/notifications').then((r) => { if (r?.ok) logic.setState({ x_notifs: (r.notifications ?? []).map((n) => ({ ...n, time: sinceLabel(n.createdAt) })) }); }).catch(() => {});
    api('/api/learn/progress').then((r) => { if (r?.ok && r.progress) logic.setState({ x_learn: true, lessonDone: { ...Object.fromEntries(Object.keys(logic.state.lessonDone ?? {}).map((k) => [k, 0])), ...r.progress } }); }).catch(() => {});
  }
  let again = (/** @type {boolean} */ _pressed = false) => {}; // asks who he is once more (set at start-up)
  async function loadCommunity() { try { const r = await api('/api/rooms/community'); if (!r?.ok) throw 0; addCommunityRooms(r.rooms ?? []); logic.setState({ x_rooms: 'ok' }); } catch { logic.setState({ x_rooms: 'failed' }); } }
  const roomReads = /** @type {Record<string, number>} */ ({}); // only the newest answer for a room counts
  /** @param {string} roomId */
  async function loadRoom(roomId) {
    const n = roomReads[roomId] = (roomReads[roomId] ?? 0) + 1;
    try {
      const res = await api('/api/rooms/' + encodeURIComponent(roomId) + '/posts');
      if (n !== roomReads[roomId]) return;
      const had = logic.state.x_roomPosts?.[roomId]; // a line of his still on its way stays
      if (res?.ok) logic.setState({ x_roomPosts: { ...logic.state.x_roomPosts, [roomId]: [...res.posts, ...(Array.isArray(had) ? had.filter((/** @type {{ id?: string }} */ p) => !p.id) : [])] } });
      else throw 0;
    } catch { if (n === roomReads[roomId] && !Array.isArray(logic.state.x_roomPosts?.[roomId])) logic.setState({ x_roomPosts: { ...(logic.state.x_roomPosts ?? {}), [roomId]: 'failed' } }); } // F10: said, with Try again; what he already has stays
  }

  let bookNotice = $state('');
  let infoNotice = $state(''); // L607: one plain line about a switch
  let infoTitle = $state('Room settings');
  // U9: A17's list, with its state shown on screen (never a silent blank)
  const savingNow = new Set();
  let savedSeq = 0; // review U9: only the newest load may write the list (a slow old one never brings back a removed row)
  async function loadSaved() {
    const seq = ++savedSeq;
    logic.setState({ x_saved: { state: 'loading', posts: logic.state.x_saved?.posts ?? [] } });
    const r = await api('/api/saved').catch(() => null);
    if (seq !== savedSeq) return;
    logic.setState({ x_saved: r?.ok ? { state: 'ok', posts: r.posts ?? [] } : { state: 'error', posts: logic.state.x_saved?.posts ?? [] } });
  }
  // the design shows "Today" / a weekday / a date beside each notification
  function sinceLabel(iso) {
    const d = new Date(iso), now = new Date();
    if (d.toDateString() === now.toDateString()) return 'Today';
    if (now.getTime() - d.getTime() < 6 * 86400000) return d.toLocaleDateString('en-ZA', { weekday: 'short' });
    return d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
  }
  // M3: his own verification status → the design's E3 wall (x_expert); the hidden file input for E2
  let credKind = $state('');
  let credInput = $state(null);
  async function loadExpertStatus() {
    const r = await api('/api/expert/status').catch(() => null);
    if (r?.ok) logic.setState({ x_expert: { status: r.status, hasProfile: r.hasProfile, submittedAt: r.submittedAt, attached: r.attached ?? [] }, verif: ['certificate', 'id_document', 'proof_of_practice'].map((k) => (r.attached ?? []).includes(k)) });
  }
  // L165 consent queue: his NEWEST move of a purpose wins — an older queued move of the same purpose is removed first and
  // the flush waits for that local removal (never for the network). Shared by the A2b/S2 switches and the L709 feelings control.
  function pushConsent(/** @type {string} */ purpose, /** @type {boolean} */ granted) {
    // SG2: the words on his screen at the tap, and one reference for this answer however often it is sent
    const c = v.consents?.[SWITCHES.indexOf(purpose)];
    const version = wordingVersion(purpose, c ? `${c.title} — ${c.sub}` : v.feelingsSentence).catch(() => undefined);
    const clientRef = lastMove[purpose] = newClientRef();
    const tappedAt = Date.now();
    if (purpose === 'crisis_features') { setNo(granted ? 0 : tappedAt); noHere = null; noGone = granted || !clientRef ? null : { ref: clientRef, at: tappedAt }; }
    // a phone too slow for that does not hold his answer back; what it removes later is never this answer, or a newer one
    const cleared = inTime(removeWhere((/** @type {string} */ p, /** @type {{ purpose?: string, clientRef?: unknown } | undefined} */ b) => p === '/api/consent' && b?.purpose === purpose && b?.clientRef !== lastMove[purpose]).then(() => true));
    consentCleared = Promise.all([consentCleared, cleared]).then(() => {});
    // return the write so the feelings card can re-read AFTER the move lands (online: the POST; offline: the queue), never
    // before — otherwise the GET beats the POST and the card shows the pre-change state for the rest of the session.
    if (!granted && purpose === 'special_info_feelings' ) toWeek((m) => m.turnOff()); // F46; tried again when its page opens
    const sent = cleared.then(async () => saveOrQueue('/api/consent', { purpose, granted, clientRef, tappedAt, wordingVersion: await version }));
    if (!granted) void sent.then((r) => { if (r?.ok) noTaken({ purpose, granted, clientRef }); }, () => {});
    // he has turned it on: what waited for his yes goes as his, and the question goes away
    if (granted && purpose === 'crisis_features') {
      const waited = keptAsk.allowed(), me = myHandle;
      if (waited.length) logic.setState(aboutWaiting());
      // MCSA has it now, so a request that was refused while it was on its way goes as well
      void sent.then((r) => { if (r?.ok && r.consents?.[purpose] !== false) yesTaken({ purpose, clientRef }); }, () => {}).then(() => {
        if (signedIn && !loggedOut && !outElsewhere && myHandle === me) return older.go(waited);
        if (waited.length && (!myHandle || myHandle === me)) helpEnded(copyOverrides.additions.helpStopped.value); // he logged out meanwhile: it stopped, and he is told, unless somebody else is here
      });
    }
    return sent;
  }
  // L709: the special-information "feelings" consent for the privacy centre — current state + the wording version he
  // agreed to + when (x_feelings). Fetched when S2 opens and after a withdraw/grant; null when he has no record.
  async function loadFeelingsConsent() {
    const r = await api('/api/consent').catch(() => null);
    if (r?.ok) logic.setState({ x_feelings: r.feelings ?? null });
  }
  // L706: counts for the in-phone staff shells. 'loading' while in flight, 'ok' with the fields B returns (expert?, verify?,
  // review?, moderate?, mfaEnrolled), 'error' on a non-ok body or no signal. A count is shown only when it is a real number
  // (the shell renders nothing for null — never 0); `at` stamps "as of HH:MM".
  async function loadStaffSummary() {
    logic.setState({ x_staff: { state: 'loading', at: logic.state.x_staff?.at } });
    const r = await api('/api/staff/summary').catch(() => null);
    if (r?.ok) logic.setState({ x_staff: { state: 'ok', at: Date.now(), mfaEnrolled: r.mfaEnrolled, expert: r.expert, verify: r.verify, review: r.review, moderate: r.moderate } });
    else logic.setState({ x_staff: { state: 'error', reason: r?.reason ?? 'network', at: logic.state.x_staff?.at } });
  }
  async function uploadCredential(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !credKind) return;
    notice = await import('./phone-errands').then((m) => m.attachPaper(credKind, file)).catch(() => 'Could not reach us. Try again — the help button still works.');
    if (!notice) await loadExpertStatus();
  }

  // restore what the server holds: his four switches and whether he checked in today
  const SWITCHES = ['app_experience', 'crisis_features', 'research', 'messages'];
  /**
   * L311: the tap to the numbers was slow because HELP's text was laid out for the first time ON the tap (its sizes and
   * weights are new to the page: `ShapeTextIncludingFirstLine`, 107–246 ms at 4x CPU; the tap's own code is 3–7 ms).
   * Once per page, when the phone is idle and he is not on HELP, lay out HELP's text once, off-screen, and remove it in
   * the same task: never painted, never focusable, never read out, nothing to tap. The text is HELP's own rows (`v.lines`,
   * after the label and withdrawal overrides), so no number is typed here. It can only make the tap cheaper: the numbers
   * never wait for it, and if it never runs, HELP is exactly as before.
   */
  function warmHelpText() {
    if (!shell || v.screenId === 'help' || !Array.isArray(v.lines)) return;
    const box = document.createElement('div');
    box.dataset.warm = 'help';
    // L311 warm-up must lay HELP's text out in HELP's OWN font — the plain system stack — so the tap reuses this work.
    // Since the website look (L700) the themed .phone font is DM Sans; data-plain pins the box and its rows to the help
    // screen's system font (tokens.css `.phone [data-plain] *`), or the warm-up would shape the wrong font and be useless.
    box.dataset.plain = '';
    box.setAttribute('aria-hidden', 'true');
    box.setAttribute('inert', ''); // the attribute, so it holds wherever inert is supported
    box.style.cssText = 'position:absolute;left:0;top:0;width:100%;visibility:hidden;pointer-events:none;overflow:hidden;height:0';
    /** @param {string} text @param {string} css */
    const add = (text, css) => { const d = document.createElement('div'); d.style.cssText = css; d.textContent = text; box.appendChild(d); };
    add(String(v.t?.help ?? ''), 'font-size:26px;font-weight:700;letter-spacing:-.01em;line-height:1.15');
    if (v.helpSubline) add(String(v.helpSubline), 'font-size:16px;font-weight:400');
    for (const l of v.langs ?? []) add(String(l.short ?? ''), 'font-size:11px;font-weight:700');
    for (const h of v.lines) {
      add(String(h.name ?? ''), 'font-size:16px;font-weight:600');
      add(String(h.what ?? ''), 'font-size:13px');
      add(String(h.number ?? ''), 'font-size:19px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:.01em');
    }
    add(String(v.askNowQuestion ?? ''), 'font-size:13px;line-height:1.5;font-weight:600');
    add(String(v.askNowYesLabel ?? ''), 'font-size:16px;font-weight:600');
    /** @type {HTMLElement} */ (shell).appendChild(box); // shell is $state(null), so TS types it never
    // one layout lays out every row; the per-row reads cost nothing more and let the test see each row was laid out
    try { box.getBoundingClientRect(); for (const c of box.children) c.getBoundingClientRect(); } finally { box.remove(); }
    document.documentElement.dataset.helpWarm = 'done'; // a marker only (nothing reads it but the tests)
  }

  // K6: a form whose send needs this code is disabled until it runs. Before that a tap is the browser's own form send:
  // the page reloads and what he typed is lost with no message (a slow phone; the same defect as the journal, K5).
  let mounted = $state(false);
  onMount(() => { mounted = true; });

  onMount(() => {
    // L311: once, and only when the phone is idle (no deadline: a phone that is never idle is never made to do it); a
    // browser without requestIdleCallback (Safari) waits 2 s instead. Never on the critical path. A tap that lands while
    // it runs waits for it once (a tap to the numbers then reuses its work, so it is never slower than before L311).
    const ric = /** @type {any} */ (window).requestIdleCallback;
    // F73: opened on the crisis screen, his next tap is the numbers, so it runs at once, not when the phone is next idle.
    if (new URL(location.href).searchParams.get('screen') === 'crisis') setTimeout(warmHelpText);
    else if (typeof ric === 'function') ric(() => warmHelpText());
    else setTimeout(warmHelpText, 2000);
    // L131 (N3): with no signal the service worker answers ANY address with the one cached app page, which the
    // server built for its own address (usually plain "/", so Landing). Honour the address he actually opened:
    // the same validation as the server (a screen of the design's own index, never an overlay).
    const wanted = new URL(location.href).searchParams.get('screen');
    if (wanted && wanted !== startScreen && SCREEN_NAME.has(wanted) && wanted !== 'checkin' && wanted !== 'sticker') logic.go(wanted, { hist: [] });
    const linked = new URL(location.href).searchParams.get('room'); // F10: a page can lead back to its room
    const man = /[?&]man=(\w{3,24})(&|$)/.exec(location.search)?.[1]; // F23: and to a man's profile; anything but a handle is ignored
    if (man && wanted === 'member') logic.setState({ memberId: 'u:' + man });
    if (linked && wanted === 'room') logic.setState({ roomId: linked });
    // L309 (operator, 10 Nov): the check FAILED (no signal, a timeout, an error body) — not a real "signed out". Is
    // someone known on this phone? The hint read is bounded, and the numbers never wait for it (they are already up).
    // F67: a phone whose storage is slower than that still gets its answer used when it comes, unless something newer is
    // known by then (a real answer, a later check, a sign-up, a deletion).
    let failedChecks = 0, timed = 0, due = 0, /** @type {ReturnType<typeof setTimeout> | undefined} */ next;
    const noNext = () => { clearTimeout(next); next = undefined; };
    const afterFailedCheck = async (/** @type {unknown} */ signal = undefined) => {
      const check = ++failedChecks;
      sessionFailed = true; cutOff = Date.now() - leavingAt < 1000; // F316
      // with signal the fault is on our side or the way there, and no 'online' event will come: three timed tries, then stop
      if (signal) timed = 0; // signal came back: three more. Only the browser's own event says so, never one of the timed tries
      const wait = navigator.onLine !== false && [10, 30, 90][timed];
      if (navigator.onLine === false) noNext();
      else if (wait && (!next || due > performance.now() + wait * 1000)) { noNext(); timed++; due = performance.now() + wait * 1000; next = setTimeout(() => { next = undefined; void recheck(); }, wait * 1000); } // one that comes sooner stays, and takes none of these three
      // a request kept here waits on this check too: watched from the first failure, told to the monitor from the second
      // The first try after signal comes back can still fail on the old line: a timed check follows, so it is only watched then too
      void (wait && (check === 1 || signal) ? watchKept() : reportStuck());
      const hint = signedInHint().catch(() => false);
      const inTime = await Promise.race([hint, new Promise((r) => setTimeout(() => r(null), 1500))]);
      const useHint = (/** @type {boolean} */ yes) => {
        if (check !== failedChecks || !sessionFailed || signedIn || loggedOut) return;
        hinted = yes || (hinted && Boolean(logic.state.x_askNow)); // a phone that can't say it this time never takes away a question he has not answered
        if (askLate({ yes, waits: waiting, tap: tried, now: namedHere(), seconds: stillThatPressSeconds })) logic.setState({ ...noLonger(), x_askNow: 'asking' }); // he pressed before this phone could say so: he is asked now, as he would have been
        if (hinted) { sayStopped(true); logic.setState({ x_feed: 'failed' }); void showKept(); his = import('./post-store').then((m) => m.open(fetch, logic, '', quietRoom).then(() => m)).catch(() => null); } // re-render: HELP's "I'm not safe" may now show
        askAboutEarlyTap();
      };
      if (inTime === null) hint.then(useHint).catch(() => {});
      else useHint(inTime === true);
      markSessionKnown();
      window.addEventListener('online', recheck, { once: true }); // ask again when signal returns (the browser's own event; no polling)
    };
    // he has just pressed "I'm not safe": that press has three timed tries of its own, however often he pressed before. Who presses most must not get the fewest
    again = (pressed = false) => { if (pressed) timed = 0; void recheck(); };
    /** what the last answer about him set going: his kept request on its way @type {Promise<unknown>} */
    let sending = Promise.resolve();
    sendWith(() => (signedIn ? flushQueue() : recheck().then(() => sending))); // at each age step of a kept request; told only once that try is over
    /** both at once, so that a phone that is slow to say what it keeps costs him nothing while MCSA is slower */
    const whoIsIt = () => Promise.all([askMe(), findNo()]).then(([me]) => me);
    lookNow = () => { void recheck(); return looking; };
    let looking = Promise.resolve(), rechecking = false, /** @type {Event | undefined} signal came back while a check was under way: that check counts as asked after it */ missed;
    function recheck(/** @type {Event | undefined} */ e = undefined) {
      if (rechecking) missed ??= e;
      if (signedIn || rechecking || loggedOut) return Promise.resolve();
      rechecking = true;
      const signal = () => { const s = e ?? missed; missed = undefined; return s; };
      return looking = whoIsIt().then((me) => onMe(me, signal()), () => afterFailedCheck(signal())).catch(() => {}).finally(() => { rechecking = false; }); // a fault in onMe is not a failed check
    }
    const onMe = (/** @type {any} */ me, /** @type {unknown} */ signal = undefined) => { // /api/me's answer, as untyped as `api()` returns it
      if (loggedOut) { markSessionKnown(); return; } // asked before he logged out, answered after
      // L302: a sign-up that already succeeded on this page (submitJoin) is never undone by a late start-up answer
      if (signedIn && !me?.signedIn) { markSessionKnown(); return; }
      signedIn = Boolean(me?.signedIn);
      sessionFailed = false;
      try { if (localStorage.getItem('mcsa.leaving.v1')) void leaving(false, me); } catch { /* storage is blocked */ }
      if (typeof me?.signedIn !== 'boolean') { afterFailedCheck(signal); return; } // an error body, not a real "signed out"
      noNext();
      timed = 0;
      knownOut = !signedIn; outWho = namedHere();
      // L309: a real answer replaces the hint either way: signed out forgets it; signed in (re)writes it below
      const wasHinted = hinted;
      hinted = false;
      if (!signedIn) {
        forgot = forgetSignedIn().catch(() => {});
        // he had confirmed a log-out, MCSA ended his sign-in and the reply was lost, and a request for a person stopped the rest: it is finished
        // now. Only that request stays, for him alone. Nothing says whose it was: anybody may be holding the phone
        const over = stopped() && !leavingNow, tidy = over ? removeWhere((p) => p !== '/api/crisis/tickets').catch(() => {}) : Promise.resolve();
        if (over) { beginClearing(false, true); void finishClearing(); }
        import('./message-store').then((m) => m.onlyFor(null)).catch(() => {});
        markSessionKnown();
        import('./post-store').then((m) => m.signedOut(logic)).catch(() => {}); // F31, F32: what his phone kept is not for whoever is here now
        askAboutEarlyTap();
        // he is being asked whether to send it: the question stays, and a Yes sends it without a name, like a press from a page whose session has ended (F43)
        if (older.stop().lost) helpEnded(GONE_NO_ONE_LINE); // held by this page only: it can't go as his any more
        keptAsk.signedOut(); // one from before is his alone: a Yes from whoever is here is a new request
        const now = pressHeard();
        if (now) sending = now;
        // L309, F43: pressed on this page with no signal, and his session has ended. It goes now, without a name; the line
        // says "sending" until the server confirms. The kept copy is dropped then, so it cannot go again under his name.
        if (!now && WAITING.includes(logic.state.x_ticket)) { void watchKept(); sending = helpRequester.goNow().then(reportStuck); }
        else {
          tidy.then(keptByPath).then(async (k) => { if (Object.keys(k).some((p) => !['?', '/api/crisis/tickets'].includes(p)) || (k['/api/crisis/tickets'] && (await refsHere().catch(() => [''])).some((r) => !saidNo(r)))) { queuedNotice = WAITING_LINE; signedOutHere = true; } }).catch(() => {});
          void reportStuck(); // his sign-in has ended, so a request kept here cannot go: the monitor is told that one waits, not whose
        }
        return;
      }
      if (half) { half = false; if (del === 'logout') del = null; forgetHim(); } // somebody has signed in since: that log-out is over
      if (!myHandle) logic.setState({ posts: logic.state.posts.filter((/** @type {any} */ p) => !p.kept) }); // F31: his real ones come now
      if (myHandle && myHandle.toLowerCase() !== String(me.handle ?? '').toLowerCase()) { sync.cancelAll(); refusedKinds.clear(); forgetHim(); } // review: never another man's "Sent."
      myHandle = me.handle ?? '';
      hintWrite = rememberSignedIn(myHandle).catch(() => {}); // a tag of his handle on this phone, never the handle or the session
      // L66: his switches are restored AT ONCE — the A7 "I'm not safe" button reads the Crisis-features
      // switch to decide whether to raise a ticket, and nothing may delay that (a G1 flush placed
      // before this line left a window where a fresh open read the switch as off). The queue flushes
      // afterwards; if it delivered anything, the switches are refreshed from the server again.
      if (!lastNo && noHere && noHere.owner === myHandle.toLowerCase()) { setNo(noHere.at, noHere.ahead); lastMove.crisis_features = noHere.ref; } // turned off on this phone before it was closed, and MCSA has not heard
      applyMe(me);
      markSessionKnown(); // after his real switches are in place (L66 + L67)
      void pressHeard(); // we couldn't check who is here, and now we can
      sayStopped();
      // L117 (L88 note): a signed-in man opening the app plainly lands on Home, not Landing. Done here, not on the
      // server, so the cached app page stays the same for everyone (L88: it holds nothing about who is signed in).
      // A deep link (?screen=) is always honoured.
      if (logic.state.screen === 'landing' && !new URL(location.href).searchParams.has('screen')) logic.go('home', { hist: [] });
      askAboutEarlyTap();
      sending = flushQueue();
      sending.then(async (/** @type {any} */ r) => { if (r.sent) { const again = await api('/api/me').catch(() => null); if (again?.signedIn && myHandle === again.handle) applyMe(again); } }); // F295: another man may have signed in meanwhile
      loadHis();
      if (me.deletionRequestedAt) import('./app-notice').then((m) => m.tell('leaving')).catch(() => {}); // F34: he asked for deletion, and is back
      if (me.role === 'expert') { loadExpertStatus(); api('/api/expert/oncall').then((r) => { if (r?.ok && r.onCall) logic.setState({ x_onCall: r.onCall, onCall: !!r.onCall.active }); }).catch(() => {}); }
      if (logic.state.screen === 'room') loadRoom(logic.state.roomId ?? 'father'); // deep link straight into a room
      if (logic.state.screen === 'dms' || logic.state.screen === 'dm') { location.replace('/messages'); return; } // F17: an old link to the inbox
      if (logic.state.screen === 'saved') void loadSaved(); // U9: deep link straight into A17
    };
    window.addEventListener('online', () => { if (!signedIn) return; void signalBack(); void sync.drain(); if (del === 'checking') void leaving(false); }); // the browser's own event; no polling. Also for a man who has just joined here
    const back = () => { if (document.visibilityState === 'visible') void someoneNow(); }; // he may have signed in in another tab
    addEventListener('storage', (/** @type {StorageEvent} */ e) => { if (e.key === WHOSE) back(); });
    /** back in the app, and something saved still waits: once more. Not at every look, and nothing while the app is not in front */
    let lastLook = -Infinity;
    const stillWaits = () => { if (document.visibilityState !== 'visible' || !signedIn || !Object.values(syncStates).includes('waiting') || performance.now() - lastLook < 30_000) return; lastLook = performance.now(); void sync.drain(); };
    /** MCSA never answered who is here, its timed checks are spent, and he is back in the app: once more. Not at every look */
    let lastAsk = -Infinity;
    const askAgain = () => { if (document.visibilityState !== 'visible' || signedIn || knownOut || !sessionFailed || loggedOut || outElsewhere || performance.now() - lastAsk < 30_000) return Promise.resolve(); lastAsk = performance.now(); return recheck(); };
    document.addEventListener('visibilitychange', () => { back(); void askAgain(); if (document.visibilityState === 'visible') helpRequester.back(); stillWaits(); void watch.look(); if (document.visibilityState === 'visible' && logic.state.x_askNow === 'kept') void refsHere().then(stillAsked, () => {}); }); // N21: he is back in the app
    window.addEventListener('pageshow', (e) => { if (e.persisted) helpRequester.back(); if (e.persisted && sessionKnown) void someoneNow().then(askAgain).then(askAboutEarlyTap); }); // F63: Back brought this page as it was, without a load
    // no answer (no signal): numbers only, unless the hint says he was signed in here (L309: then his request is kept)
    whoIsIt().then((me) => onMe(me), () => afterFailedCheck()).catch(() => {}); // L309 review: a fault in onMe is not a failed check
  });

  const REASONS = {
    bad_handle: 'Use 3–24 letters, numbers or underscores — no spaces.',
    weak_passphrase: 'Make the passphrase at least 8 characters.',
    long_passphrase: 'Make the passphrase 200 characters or shorter.',
    handle_taken: 'That handle is taken. Try another.',
    rate_limited: 'Too many tries from here. Give it a while.',
    unavailable: 'Accounts are down right now. The help button still works.',
    signup_closed: 'Joining is closed on this demo. The help button still works.' // L821
  };

  async function submitJoin(e) {
    e.preventDefault();
    if (!join || busy) return;
    busy = true; error = '';
    if (!held) { held = true; history.replaceState(history.state, '', '/'); hold(); }
    try {
      await settleOut(); // F42: never ends the sign-in made here
      beginClearing(); // L795: a log-out in another tab clears what was there before he is here, never after
      const res = await api('/api/auth/signup', { handle: handle.trim(), passphrase, ...join.payload });
      if (res?.ok) {
        // a press that couldn't go is not lost with the last man: whoever has joined is asked, unless this phone named somebody then, who is another man
        const waits = waiting, press = pressAnswered({ signedIn: true, then: tried?.who, now: 'the man who has just joined', waits, question: logic.state.x_askNow ?? '', just: false, open: false });
        signedIn = true; knownOut = false; sessionFailed = signedOutHere = hinted = half = false; passphrase = ''; saved = false;
        forgetHim(); // whoever was here before, known by name or not
        if (myHandle && myHandle.toLowerCase() !== handle.trim().toLowerCase()) { sync.cancelAll(); refusedKinds.clear(); } // review: never another man's "Sent."
        myHandle = handle.trim(); // L309: his request can be kept as his from this page on, as after a fresh open
        beginClearing(); // a log-out that was stopped is another man's now
        hintWrite = rememberSignedIn(myHandle).catch(() => {});
        if (waits || press.ask) logic.setState({ x_askNow: press.ask ?? '', ...(waits ? noLonger() : {}) });
        helpRequester.notHis(true);
        codes = res.recoveryCodes;
        owe(owes('w') ? 'w' : ''); // F42: this sign-in is new; no log-out is owed. Stores the last man left are still being deleted, by name (L795)
        void flushQueue(); // F43: what another man left on this phone goes, unsent (offline-queue.js)
        loadHis();
        // J1 (review): a man who has just joined gets his own places, rooms and counts now, not after a reload; never the last account's
        logic.setState({ x_doors: [] });
        api('/api/me').then((me) => { if (me?.signedIn && myHandle === me.handle) applyMe(me); }).catch(() => {});
        if (join.payload?.role === 'expert') loadExpertStatus();
      } else if (res?.reason === 'attestation_required' || res?.reason === 'special_consent_required') {
        // he reached A2b without the A2 tick-boxes (e.g. a deep link) — send him back to them
        join = null;
        logic.go('popia', { consentFor: 'member' });
      } else {
        error = REASONS[res?.reason] ?? 'That did not work. Try again.';
      }
    } catch {
      error = 'Could not reach us. Try again — the help button still works.';
    } finally {
      busy = false;
    }
  }

  /** what /api/me says about him, onto his screens */
  const applyMe = (/** @type {any} */ me) => logic.setState({
    x_myRooms: me.rooms ?? [],
    x_stats: me.stats ?? null, // L601: his own counts for A14
    x_me: { handle: me.handle ?? '', joinedAt: me.joinedAt ?? null, scene: me.scene ?? null, leaving: !!me.deletionRequestedAt }, // L620: A14's header
    x_doors: Array.isArray(me.doors) ? me.doors : [], // J1: "Your places" on S1
    x_role: me.role ?? 'member', // L608: experts never send stickers (the server decides; the phone says why)
    consents: SWITCHES.map((p, i) => (i === 1 && lastNo ? false : p in (me.consents ?? {}) ? Boolean(me.consents[p]) : logic.state.consents[i])),
    checkedIn: Boolean(me.checkedInToday) || logic.state.checkedIn,
    x_avatar: presetSrc(me.avatarRecipe) ?? stockAvatar(me.handle) // L150: his chosen picture, on any device he signs in on; F3: until he picks one, the one other men see
  });

  function finishCodes() {
    const resume = join?.resume;
    fresh = join?.payload?.role === 'member';
    codes = null; join = null;
    resume?.();
  }
</script>

<svelte:head><script src="/early-help.js" async></script></svelte:head>

<!-- while his recovery codes show: Back keeps them, and any other way out asks first (never on the way to Help) -->
<svelte:window
  onpopstate={() => { if (codes || (join && busy)) hold(); else held = false; }}
  onclickcapture={(e) => { taps += 1; callAt = e.target instanceof Element && e.target.closest('a[href]:not([href^="/"], [href^="#"], [href^="http"])') ? Date.now() : 0; if (e.target instanceof Element && e.target.closest('a[href^="/help"]')) { toHelp = true; if (!signedIn || codes) quiet(true); } }}
  onclick={(e) => { if (!e.defaultPrevented && e.target instanceof Element && e.target.closest('a[href^="/"]:not([target], [download])')) leavingAt = Date.now(); }}
  onbeforeunload={(e) => { if (codes && !toHelp) e.preventDefault(); else if (Date.now() - callAt > 1000) leavingAt = Date.now(); }}
  onpagehide={pageLeft}
  onpageshow={(e) => { if (e.persisted && stillBy(wrote) && stopped()) owe(''); wrote = ''; }}
/>

<noscript>
  <!-- JS-off safety net (CLAUDE.md §2): the mock-up's buttons need JS; this link never does -->
  <a class="nojs-help" href="/help">I need help now</a>
</noscript>

<main class="phone" data-screen={v.screenId} data-host={codes ? 'codes' : join ? 'join' : ''} data-unsent={v.unsent || undefined} tabindex="-1" bind:this={shell} oninput={onPhoneInput}>
  <div class="sr-only" aria-live="polite" aria-atomic="true">{announce}</div>
  <!-- E1 (accessibility addendum v3.4, 23 Sep): the help route is the FIRST focusable element on
       every screen — one Tab, one switch activation, from anywhere. Invisible until it has focus
       (never display:none), then shown in the status-bar zone. A thumb user never sees it; the
       design's own Help tab and the HELP badge stay the visible routes. -->
  <!-- L77: tabindex="0" because Safari (WebKit) leaves LINKS out of the Tab order by default — its first Tab
       skipped this link and landed on a button (found by the cross-browser run). An explicit tabindex puts it
       first in every engine; it stays a plain link, so it works with JavaScript off. -->
  <a class="help-first" href="/help" data-sveltekit-reload tabindex="0">I need help now</a>
  <!-- F61: every button that opens the numbers belongs to this form, so before the app's code runs (or if it never does)
       the browser takes the tap to /help by itself. Once the screen it opens is up in the app, the page load is stopped. It has no
       fields: the address never says which button he pressed. -->
  <form id="help-now" action="/help" data-sveltekit-reload hidden onsubmit={(e) => { if (logic.state.screen === (e.submitter?.dataset.action === 'goCrisis' ? 'crisis' : 'help')) e.preventDefault(); }}></form>
  {#if v.showJoinPill && !del && !rep}
    <!-- operator, 22 Sep: "add leave and join buttons for rooms". Leave is the design's own A18
         button; this is the join half, on the room itself, in the HELP badge idiom. -->
    <button class="join-pill" data-action="joinRoom" onclick={v.joinRoom} aria-label="Join this room">
      <span>{v.joinPillLabel}</span>
    </button>
  {/if}


  {#if v.showHelpBadge || del || ((rep || infoNotice) && !onHelp())}
    <!-- the design's own tab-bar HELP badge, for screens that lack any help route. The join/codes
         panels sit on A2b (a badge screen) and are only HIDDEN while he is on the help screen —
         recovery codes are never discarded by asking for help. -->
    <button class="help-badge" data-action="goHelp" form="help-now" onclick={() => { del = null; infoNotice = ''; v.goHelp(); }} aria-label="Help — talk to someone now">
      <span>HELP</span>
    </button>
  {/if}

  {#if v.screenId === 'avatar'}
    <!-- L150: replaces the builder. Before <Phone> in the document, so it comes first in reading and tab order. -->
    {#await describeLoad}<div class="panel" role="status">Loading…</div>
    {:then Describe}{#if Describe}<Describe {describe} skip={v.goHome} choose={chooseAvatar} />{/if}
    {:catch}
      <div class="panel" data-host-screen="describe" role="alert">
        <p>This page didn't load. You can pick your picture later, or try again.</p>
        <button type="button" class="primary" onclick={() => (describeLoad = describePanel())}>Try again</button>
        <button type="button" class="skip" data-action="goHome" onclick={v.goHome}>Skip</button>
      </div>
    {/await}
  {/if}

  <Phone {v} />

  <!-- O4 loop 2: the honest line for kept check-ins and consent moves; in the page before any text, never over HELP or A7 -->
  <p class="sync-status" class:shown={!!syncLine && !v.is?.help && !v.is?.crisis} data-host="sync-status" role="status" aria-live="polite">{!v.is?.help && !v.is?.crisis ? syncLine : ''}{#if (syncLine === SYNC_LINE.waiting || syncLine === SYNC_LINE.maybe) && !v.is?.help && !v.is?.crisis}{' '}<a href="/settings/waiting">See what waits</a>{/if}</p>
  {#if (queuedNotice || crisisNotice) && !v.is?.help && !v.is?.crisis && !del}
    <!-- G1: he always knows whether what he just chose reached us. #30: never on top of the numbers or A7; it waits until he leaves them -->
    <div class="panel" data-host-screen="queued">
      <div class="head" role="status"><h1>{helpLost ? (new Set(helpEnds.map(endHead)).size > 1 ? 'Not sure' : endHead(helpEnds[0])) : helpTrying ? 'No answer yet' : helpTold ? 'Sent' : helpKept ? 'Saved on this phone' : queuedNotice.match(/^Not (posted|joined|taken back)/)?.[0] ?? (queuedNotice === MAYBE_LINE ? 'Saved on this phone' : queuedNotice === MAYBE_NOT_KEPT ? 'Not sure' : YES_NOT_TAKEN.test(queuedNotice) ? 'Not taken' : queuedNotice === REMOVED_LINE ? 'Removed from this phone' : 'Not sent')}</h1>{#if helpLost}<p>{helpLost}</p>{/if}{#if helpTrying}<p>{copyOverrides.additions.helpTrying.value}</p>{/if}{#if helpTold}<p>{helpTold}</p>{/if}{#if helpKept}<p>{HELP_KEPT_LINE}</p>{/if}{#if demo && (helpLost || helpTrying || helpTold || helpKept)}<p>{copyOverrides.additions.helpDemo.value}</p>{/if}{#if queuedNotice}<p>{queuedNotice}</p>{/if}</div>
      <div class="foot">
        {#if queuedNotice.includes('paused')}<a class="secondary" href="/firesides/timeout" target="_blank" rel="noopener">See why</a><a class="secondary" href="/help" data-sveltekit-reload>Help</a>{/if}
        {#if crisisNotice}<button class="primary" onclick={() => { readIt(); v.goHelp(); }}>See the help numbers</button>{:else}<button class="primary" onclick={readIt}>Sharp</button>{/if}{#if signedOutHere}<button class="ghost" onclick={() => { location.href = '/signin'; }}>Sign in</button>{/if}{#if crisisNotice}<button class="ghost" onclick={readIt}>Close</button>{:else}<button class="ghost" onclick={() => { readIt(); v.goHelp(); }}>See the help numbers</button>{/if}</div>
    </div>
  {/if}

  {#if bookNotice && !onHelp()}
    <!-- M3.6: the design ends A24 without a confirmation; this is the one line he gets -->
    <div class="panel" data-host-screen="booking">
      <div class="head" role="status"><h1>Session</h1><p>{bookNotice}</p></div>
      <div class="foot"><button class="primary" onclick={() => { bookNotice = ''; }}>Sharp</button></div>
    </div>
  {/if}

  {#if infoNotice && !v.is?.help && !v.is?.crisis}
    <!-- L607: a switch that is not a setting, or a saved one that needs a word -->
    <div class="panel" data-host-screen="info">
      <div class="head" role="status"><h1>{infoTitle}</h1><p>{infoNotice}</p></div>
      <div class="foot">{#if [CLEARED_LINE, STOPPED_LINE].includes(infoNotice)}<button class="primary" onclick={() => { infoNotice = ''; v.goHelp(); }}>See the help numbers</button><button class="ghost" onclick={() => { infoNotice = ''; }}>Close</button>{:else}<button class="primary" onclick={() => { infoNotice = ''; }}>Sharp</button>{/if}</div>
    </div>
  {/if}

  <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" bind:this={credInput} onchange={uploadCredential} hidden aria-hidden="true" tabindex="-1" data-host="credential-picker" />
  {#if join && !codes && (v.screenId === 'consent' || v.screenId === 'pro1')}
    <form class="panel" onsubmit={submitJoin} data-host-screen="join">
      <div class="head">
        <h1>Pick your handle.</h1>
        <p>This is your name in the rooms. Not your real one — no phone, no email.</p>
      </div>
      <label>Handle
        <input name="handle" bind:value={handle} autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="24" required />
      </label>
      <label>Passphrase
        <input name="passphrase" type="password" bind:value={passphrase} autocomplete="new-password" minlength="8" required />
        <span class="hint">At least 8 characters. A few words works well.</span>
      </label>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <div class="foot">
        <button class="primary" disabled={busy}>{busy ? 'One moment…' : 'Create my handle'}</button>
        <a class="quiet" href="/signin">Already have a handle? Sign in</a>
      </div>
    </form>
  {/if}

  {#if codes && (v.screenId === 'consent' || v.screenId === 'pro1')}
    <div class="panel" data-host-screen="codes">
      <div class="head">
        <h1>Keep these safe.</h1>
        <p>Forget your passphrase and any one of these gets you back in — once each. We can't reset it for you, because we don't know who you are. Screenshot them or write them down.</p>
      </div>
      <ol class="codes">
        {#each codes as c (c)}<li>{c}</li>{/each}
      </ol>
      <label class="check">
        <input type="checkbox" bind:checked={saved} />
        <span>I've saved my codes</span>
      </label>
      <div class="foot">
        <button class="primary" disabled={!saved} onclick={finishCodes}>Sharp. Let's set you up</button>
      </div>
    </div>
  {/if}

  {#if rep && !onHelp()}<div class="panel" data-host-screen="report"><Report {rep} who={myHandle} close={() => (rep = null)} /></div>{/if}

  {#if del}
    <div class="panel" data-host-screen="delete-{del}">
      {#if del === 'logout'}<Out who={myHandle} {half} trying={olderGoing || liveGoing} ended={`${helpTold} ${helpLost}`.trim()} demo={demo ? copyOverrides.additions.helpDemo.value : ''} numbers={() => { readIt(); helpInFront(); }} out={logOut} {stay} off={async () => { await offHelpNow(); if (signedIn) itStopped(); }} {tryHelp} line={(v, logic.state.x_ticket ?? '')} />
      {:else if del !== 'signin'}<Leave now={del} line={notice} {busy} {tryHelp} press={(/** @type {string} */ p) => leaving(true, undefined, p)} again={() => leaving(false)} close={() => { del = null; notice = ''; }} />
      {:else}
        <div class="head">
          <h1>Sign in first</h1>
          <p>You need a handle for this, so we know it's you.</p>
        </div>
        <div class="foot">
          <a class="primary link" href="/signin">Sign in</a>
          <button class="ghost" onclick={() => (del = null)}>Not now</button>
        </div>
      {/if}
    </div>
  {/if}

  {#if feelings && !onHelp()}
    <!-- L709 (s11(2)(b)): the feelings consent confirmation. Withdraw = one honest confirmation (what it stops, what it
         keeps, help always works). Grant = EXPLICIT: the A2 sentence itself (v.feelingsSentence, bound from the A2 tick,
         never retyped), a tick, then a button that does nothing until it is ticked. -->
    <div class="panel" data-host-screen="feelings-{feelings}">
      {#if feelings === 'withdraw'}
        <div class="head"><h1>{v.feelingsCopy.withdrawTitle}</h1><p>{v.feelingsCopy.withdrawBody}</p></div>
        <div class="foot">
          <button class="primary" data-action="confirmWithdrawFeelings" onclick={confirmWithdrawFeelings}>{v.feelingsCopy.withdrawConfirm}</button>
          <button class="ghost" data-action="cancelFeelings" onclick={cancelFeelings}>{v.feelingsCopy.keep}</button>
        </div>
      {:else}
        <div class="head"><h1>{v.feelingsCopy.grantTitle}</h1><p>{v.feelingsCopy.grantLead}</p></div>
        {#if v.feelingsPurposes}<p class="feelings-purposes">{v.feelingsPurposes}</p>{/if}
        <label class="feelings-tick"><input type="checkbox" bind:checked={feelingsTicked} data-action="toggleFeelingsTick" /> <span>{v.feelingsSentence}</span></label>
        <div class="foot">
          <button class="primary" disabled={!feelingsTicked} data-action="confirmGrantFeelings" onclick={confirmGrantFeelings}>{v.feelingsCopy.grantConfirm}</button>
          <button class="ghost" data-action="cancelFeelings" onclick={cancelFeelings}>{v.feelingsCopy.notNow}</button>
        </div>
      {/if}
    </div>
  {/if}

  {#if ON_THE_FIRE.has(v.screenId)}
    <!-- L425 (WEBSITE_LOOK step 5): the website's StatusTag on every screen the inventory marks DEMO ONLY, so a demo
         screen is never mistaken for a live one (docs/plan/screen-inventory-2026-11-09.md) -->
    <div class="status-tag" role="note" title="Still cooking. Not live yet."><b>On the fire</b><span class="sr-only"> Still cooking. Not live yet.</span></div>
  {:else if !NO_DEMO_CONTENT.has(v.screenId) && !allReal()}
    <div class="demo-chip" aria-label="This screen shows demo data">DEMO DATA</div>
  {/if}

</main>

<style>
  /* DOM order is now scan order, not paint order (E1) — every absolutely positioned layer
     states its own z-index: chip 1 < panels 2 < badge/pill 3 < focused help link 4. */
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  main.phone:focus { outline: none; }
  .help-first {
    position: absolute;
    top: 0;
    left: 0;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    z-index: 4;
  }
  .help-first:focus {
    width: auto;
    height: 48px;
    right: 0;
    padding: 0 16px;
    clip-path: none;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--ink);
    color: var(--white);
    font-weight: 700;
    font-size: 15px;
    text-decoration: none;
    outline: 3px solid var(--white);
    outline-offset: -5px;
  }
  .phone {
    position: relative;
    width: 100%;
    max-width: 480px;
    height: 100dvh;
    margin-inline: auto;
    overflow: hidden;
  }
  /* host panels follow the mock-up's onboarding idiom: white sheet, 66px top, 22px gutters */
  .feelings-purposes { margin: 0 0 4px; font-size: calc(14px * var(--access-text, 1)); line-height: 1.5; color: var(--muted); }
  .feelings-tick { display: flex; gap: 10px; align-items: flex-start; margin: 4px 0 0; font-size: calc(15px * var(--access-text, 1)); line-height: 1.45; cursor: pointer; }
  .feelings-tick input { width: 22px; height: 22px; flex: none; margin-top: 1px; }
  /* O4 loop 2: one honest line for kept writes; empty and borderless until it has something to say */
  .sync-status { position: absolute; left: 16px; right: 16px; bottom: 88px; z-index: 1; margin: 0; pointer-events: none; }
  .sync-status a { pointer-events: auto; display: inline-block; padding: 13px 0; color: inherit; font-weight: 700; }
  .sync-status.shown { padding: 8px 12px; border: 1px solid var(--ink); border-radius: 8px; background: var(--white); color: var(--ink); font-size: 14px; }
  .panel {
    position: absolute;
    inset: 0;
    z-index: 2;
    background: var(--white);
    color: var(--ink);
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 66px 22px 44px;
    overflow-y: auto;
  }
  /* L150 */
  :global(.phone[data-screen="avatar"] [data-screen-label^="A3"]) { visibility: hidden; }
  .row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
  .skip { min-height: 48px; min-width: 48px; border: 0; background: transparent; color: var(--muted); font: inherit; font-weight: 600; cursor: pointer; }
  .head h1 {
    font-size: calc(30px * min(var(--access-text, 1), 1.5)); /* F300: his own text size reaches these notices */
    overflow-wrap: anywhere;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.02em;
    margin: 0 0 8px;
  }
  .head p {
    font-size: calc(16px * var(--access-text, 1));
    color: var(--muted);
    margin: 0;
    text-wrap: pretty;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    color: var(--muted);
  }
  input:not([type='checkbox']) {
    height: 52px;
    border: 1.5px solid var(--wash);
    border-radius: 14px;
    padding: 0 14px;
    font-size: 17px;
    font-family: inherit;
    color: var(--ink);
    background: var(--white);
  }
  input:focus-visible {
    outline: 2.5px solid var(--ink);
    outline-offset: 1px;
  }
  .hint {
    font-weight: 400;
    font-size: 12.5px;
    color: var(--line);
  }
  .error {
    margin: 0;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--paper);
    border: 1.5px solid var(--ink);
    font-size: 14px;
  }
  .foot {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .primary {
    height: 54px;
    border: 0;
    border-radius: 14px;
    background: var(--ink);
    color: var(--white);
    font-size: 17px;
    font-weight: 600;
    font-family: inherit;
    cursor: pointer;
  }
  .primary:disabled {
    background: var(--wash);
    color: var(--muted);
    cursor: default;
  }
  .more { margin-top: 10px !important; font-size: 14px !important; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .ghost {
    height: 48px;
    border: 1.5px solid var(--ink);
    border-radius: 14px;
    background: transparent;
    color: var(--ink);
    font-size: 16px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
  }
  .foot .primary, .foot .ghost { height: auto; min-height: 48px; padding: 8px 12px; font-size: calc(16px * var(--access-text, 1)); } /* F300 */
  .foot .primary { min-height: 54px; font-size: calc(17px * var(--access-text, 1)); }
  .link { display: flex; align-items: center; justify-content: center; text-decoration: none; }
  .quiet {
    min-height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--muted);
    font-size: 14px;
  }
  .codes {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .codes li {
    font-family: ui-monospace, Menlo, monospace;
    font-size: 18px;
    letter-spacing: 0.06em;
    text-align: center;
    padding: 12px;
    border-radius: 12px;
    background: var(--paper);
    user-select: all;
  }
  .check {
    flex-direction: row;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    font-size: 15px;
    font-weight: 500;
    color: var(--ink);
  }
  .check input {
    width: 24px;
    height: 24px;
    accent-color: var(--ink);
  }
  /* 48px touch target (§9) around the mock-up's 20px badge; sits in the empty status-bar zone */
  .help-badge {
    position: absolute;
    z-index: 3;
    top: 10px;
    right: 10px;
    width: 64px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    background: transparent;
    padding: 0;
    cursor: pointer;
  }
  .join-pill {
    position: absolute;
    z-index: 3;
    top: 10px;
    right: 10px;
    width: 64px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    background: transparent;
    padding: 0;
    cursor: pointer;
  }
  .join-pill span {
    height: 20px;
    padding: 0 8px;
    border-radius: 4px;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.1em;
    display: flex;
    align-items: center;
    color: var(--white);
    background: var(--ink);
  }
  .help-badge span {
    height: 20px;
    padding: 0 6px;
    border: 1.5px solid var(--ink);
    border-radius: 4px;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.1em;
    display: flex;
    align-items: center;
    color: var(--ink);
    background: var(--white);
  }
  /* non-interactive label in the empty status-bar zone, mirroring the HELP badge */
  .status-tag {
    position: absolute;
    z-index: 1;
    top: 22px;
    left: 22px;
    display: flex;
    align-items: center;
    font-size: calc(11px * var(--access-text, 1));
    color: var(--t-accent); /* AA on ink-3 in both modes (L426 review): the website's light ember-text is 4.35:1 there */
    pointer-events: none;
  }
  .status-tag b {
    font-family: 'Montserrat', 'DM Sans', sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    padding: 3px 8px;
    border-radius: 999px;
    background: var(--w-ink-3);
  }
  .demo-chip {
    position: absolute;
    z-index: 1;
    top: 24px;
    left: 22px;
    height: 20px;
    padding: 0 6px;
    border: 1.5px dashed var(--line);
    border-radius: 4px;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.1em;
    display: flex;
    align-items: center;
    color: var(--line);
    background: var(--white);
    pointer-events: none;
  }
  .nojs-help {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 56px;
    font-weight: 700;
    color: var(--ink);
    background: var(--white);
    border-bottom: 1.5px solid var(--ink);
  }
</style>
