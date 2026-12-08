<script>
  // Host for the converted mock-up: instantiates the mock-up's own logic class and feeds
  // its view-model to the transpiled markup. Backend wiring is layered on in wire.js —
  // the generated files are never edited. The host also owns the ONE step the mock-up
  // has no screen for: choosing a handle + passphrase and being shown the recovery codes
  // (Gate 0.4). Its copy is new → ⟦COPY-UNREVIEWED⟧ in the ledger.
  import { onMount } from 'svelte';
  import { Component, INDEX } from './mockup/logic.js';
  import Phone from './mockup/Phone.svelte';
  import { wire, applyFeed, addCommunityRooms } from './mockup-runtime/wire.js';
  import { matchAvatars, presetSrc, PRESET_KEY } from './avatar-describe.js';
  import copyOverrides from '../../config/copy-overrides.v0.json';
  import { enqueue, flush, removeWhere, wipe as wipeQueue, rememberSignedIn, forgetSignedIn, signedInHint, keptByPath, keptTicketTimes } from './offline-queue.js';
  import { createSyncManager } from './sync-manager.js';
  import { wipeAllPrivate, wipeStale } from './private-store.js';
  import { cachesToWipe, SHELL_PREFIX, PRIVATE_PAGES } from './device-wipe.js';
  // L635: set when a wipe of his private journal/goals did not finish; the next open tries again (localStorage, no content)
  const PRIVATE_LEFT = 'mcsa.private.wipe-pending.v1';
  /** L635: '' | 'signout' — sign-out finished but his private journal/goals are still on this phone.
   *  L651: 'failed' | 'failed-left' — the sign-out call did not reach the server (the session cookie is httpOnly, so only
   *  the server can end it): never "Signed out."; the phone was cleared all the same ('-left': except the private stores) */
  let privateLeft = $state('');
  /** L654/L655: after a failed sign-out, whether a help request is really kept on this phone (said on that panel) */
  let signoutKept = $state(false);
  // L638 (gate BLOCKER; supervisor 23 Nov: "help must never be interrupted"): a log-out that finishes while he is on the
  // help or crisis screen never moves him off it; the move to the start waits until he leaves. One log-out at a time.
  let loggingOut = false;
  let homeAfterHelp = $state(false);
  let privateRetryLine = $state('');
  // ⟦COPY-UNREVIEWED⟧ (L635): plain, never "wiped" when it was not
  const PRIVATE_LEFT_LINE = 'Your private journal and goals are still on this phone. The phone would not let us clear them just now.';
  // ⟦COPY-UNREVIEWED⟧ (L651, L654, L655). Lines that speak about a help request are also ⟦CLINICIAN-UNSIGNED⟧. Each is
  // shown only when the phone knows it is true (gates 4 and 5): never a cause it cannot tell, never a promise it cannot keep.
  const SIGNOUT_NO_ANSWER_LINE = 'We got no answer from our server, so you may still be signed in there. This phone can still open your account if you are. Try again when you have signal.';
  const SIGNOUT_REFUSED_LINE = 'Our server could not sign you out just now. You are still signed in there. Try again in a moment.';
  const PRIVATE_CLEARED_LINE = 'Your private journal and goals have been cleared from this phone.';
  const HELP_STILL_KEPT_LINE = 'Your help request is still kept on this phone. It goes when it can, while you are signed in.';
  const LOGOUT_UNSENT_LINE = 'Something you changed with no signal (a privacy choice or a check-in) had not reached us, so it was not saved.';
  // ⟦COPY-UNREVIEWED⟧ (L655): before he confirms. Shared goals are deleted with his account (config/retention.v0.json goalSharesNote)
  const WIPE_WARNING = 'Deleting clears your private journal and goals from this phone at once, and they cannot be brought back. Goals you shared stop being shared at once and are deleted with your account.';
  // L402 gate 8 (#54): only what the app can do: signed in again, a pending deletion shows its date on Privacy ⟦COPY-UNREVIEWED⟧
  const DELETE_NO_ANSWER_LINE = 'We got no answer from our server, so we cannot tell whether your deletion started. When you have signal, sign in and open Privacy: if it started, its date shows there and you can still cancel it before then. Your private notes stay on this phone until you clear them.';
  const DELETE_REFUSED_LINE = 'Our server could not start the deletion just now. Nothing was deleted. Try again in a moment.';
  let loggingOutShown = $state(false);
  /**
   * L652–L655: a help request comes before a log-out. '' | 'ask' (the phone cannot tell: he is asked, operator 30 Nov "Ask
   * him") | 'waiting' | 'held' (not sent yet: not logged out) | 'unsure' (he said yes, the phone still cannot tell) |
   * 'trying' (his "try once more, then log out", operator 30 Nov "One more try first") | 'late' (sent while held) |
   * 'stopped' (it ended without being sent)
   */
  let helpFirst = $state('');
  /** L654: one announced line while a log-out talks to the server */
  let leavingLine = $state('');
  /** L653/L655: deletion waits for an unsent help request (operator 30 Nov: "No, deletion waits"); '' | 'ask' | 'held' | 'unsure' */
  let delHeld = $state('');
  let delHelpSent = $state(false);
  /** L655: what the deletion's last answer was, so the done screen can say a refused request was not sent */
  let delHelpStopped = $state(false);
  /** L402 gate 8 (#0/#11): what became of a request started while the delete call ran: '' | 'sent' | 'lost' */
  let delAnon = $state('');
  /** L654/L655: lines for the "Signed out." panel: a help request sent first, kept writes that were not sent */
  /** @type {string[]} */
  let outNotes = $state([]);
  /** L655: the answer to "Not signed out yet": no answer at all, or a refusal */
  let signoutFail = $state('');
  /** L655: he logged out on this page: a session check that was in flight before it can never sign him back in */
  let loggedOutHere = false;
  /** L655: counts help requests the server took (in-app or from the queue), so "it went while you waited" is never a stale
   *  'sent' left over from an earlier request */
  let helpSentTick = $state(0);
  let helpSentTickAtHold = 0;
  /** L656 (gate 6): the same for a request that ends UNSENT while a held panel is up */
  let helpStoppedTick = $state(0);
  let helpStoppedTickAtHold = 0;
  // the longest "One moment.": one attempt's own limit (config/crisis-retry.v0.json attemptTimeoutMs) and a second, then one
  // bounded try of a kept copy. tools/copy-for-clinician.mjs states these to the clinician from this file.
  const HELP_FIRST_WAIT_MS = crisisRetry.attemptTimeoutMs + 1000; // L654: from the config, never a copy of it
  const HELP_FLUSH_WAIT_MS = 13000; // L656 (gate 6): one queued send's own limit (12 s) and a second, so it finishes first
  // ⟦COPY-UNREVIEWED⟧ and ⟦CLINICIAN-UNSIGNED⟧ (L652–L655): plain crisis voice.
  const HELP_FIRST_WAITING = 'Sending your help request to the on-call team first.';
  const HELP_FIRST_TRYING = 'Trying once more to send your help request. Then you will be logged out, sent or not.';
  const HELP_FIRST_ASK = 'Did you ask for help in the last few minutes? This phone cannot check right now.';
  const HELP_SENT_LINE = 'Your help request was sent to the on-call team first. Now that you are logged out, this app cannot show you their answer on this phone. If you need someone now, the numbers are on the help page.';
  // L656: {from} becomes " from today at 21:40" (operator 1 Dec: "wait and date them")
  const HELP_FIRST_HELD_KEPT = 'Your help request{from} has not been sent yet. It is kept on this phone and can only go while you are logged in, so you have not been logged out. If you need someone now, please use a number on the help page.';
  const HELP_FIRST_HELD_TRYING = 'Your help request has not been sent yet. This phone is still trying, and it can only go while you are logged in, so you have not been logged out. If you need someone now, please use a number on the help page.';
  const HELP_FIRST_UNSURE = 'We cannot tell whether your help request was sent. You have not been logged out. If you need someone now, please use a number on the help page.';
  const HELP_FIRST_LATE = 'Your help request has now been sent to the on-call team. You are still logged in.';
  const HELP_FIRST_STOPPED = 'Your help request was not sent. You have not been logged out. If you need someone now, please use a number on the help page.';
  const HELP_FIRST_HELD_DELETE_KEPT = 'Your help request{from} has not been sent yet. It is kept on this phone and can only go while your account is here, so nothing has been deleted. You can delete once it has gone. If you need someone now, please use a number on the help page.';
  const HELP_FIRST_HELD_DELETE_TRYING = 'Your help request has not been sent yet. This phone is still trying, and it can only go while your account is here, so nothing has been deleted. You can delete once it has gone. If you need someone now, please use a number on the help page.';
  const HELP_FIRST_UNSURE_DELETE = 'We cannot tell whether your help request was sent, so nothing has been deleted. If you need someone now, please use a number on the help page.';
  const HELP_NOT_SENT_OUT_LINE = 'Your help request was not sent. If you need someone now, the numbers are on the help page.';
  const HELP_SENT_ANON_LINE = 'The help request you made while logging out was sent to the on-call team without your name, because you had just logged out.';
  const HELP_STOPPED_LATER = 'Your help request was not sent after all. If you need someone now, please use a number on the help page.';
  const HELP_LATE_DELETE = 'Your help request has now been sent to the on-call team. Nothing has been deleted yet.';
  // L655: true today (the deletion is requested; the server removes his account later; the ticket stays with the team). The
  // operator's 30 Nov "Erase on schedule" is a server change for Crisis and security: until it lands, no timing is promised.
  // L402 gate 8 (#17): the purge keeps only a request still open then; a closed one goes with his data ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN⟧
  const HELP_SENT_BEFORE_DELETE = 'Your help request was sent to the on-call team first, and the team keeps it while it is open. This app cannot show you their answer after this. If you need someone now, the numbers are on the help page.';
  const HELP_NOT_SENT_BEFORE_DELETE = 'Your help request was not sent. If you need someone now, the numbers are on the help page.';
  // L402 gate 8 (#0/#11): a request he started while the deletion was running went without his name ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN⟧
  const HELP_SENT_ANON_DURING_DELETE = 'The help request you made while deleting was sent to the on-call team without your name, because the deletion had just signed you out. This app cannot show you their answer. If you need someone now, the numbers are on the help page.';
  const PRIVATE_STILL_LINE = 'Still not cleared. Close any other tabs of this app and try again. We will also try the next time you open the app.';
  async function clearPrivateNow(/** @type {() => void} */ onDone) {
    privateRetryLine = '';
    if (await retryPrivateWipe()) onDone(); else privateRetryLine = PRIVATE_STILL_LINE;
  } // L630 (session B L430/L431): Better Man's encrypted journal + goals
  import { createHelpRequester } from './help-request.js';
  import crisisRetry from '../../config/crisis-retry.v0.json';
  import { classifyAnswer } from './server-answer.js';
  import { newClientRef } from './client-ref.js';

  let { startScreen = 'landing', startOverlay = '', dmUnlocked = true, rallyTiming = 'tiered' } = $props();

  let signedIn = $state(false);
  /** @type {null | { payload: any, resume: () => void }} */
  let join = $state(null);
  /** @type {null | string[]} */
  let codes = $state(null);
  let handle = $state('');
  let passphrase = $state('');
  let saved = $state(false);
  let busy = $state(false);
  let error = $state('');
  /** @type {null | 'confirm' | 'done' | 'signin'} */
  /** @type {'signin' | 'done' | 'done-private-left' | 'confirm' | null} */
  let del = $state(null);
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
  // markup stays untouched) and keeps the words in x_searchQ; wire.js filters on the phone. Coming back to A16 (Back from
  // a result) puts his words back in the box, so the box and the list never disagree. Nothing is sent anywhere.
  const SEARCH_BOX = '[data-screen-label="A16 Search"] input';
  function onPhoneInput(/** @type {Event} */ e) {
    const t = /** @type {HTMLElement | null} */ (e.target);
    if (t instanceof HTMLInputElement && t.matches(SEARCH_BOX)) logic.setState({ x_searchQ: t.value });
  }
  $effect(() => {
    if (v.screenId !== 'search') return;
    const box = /** @type {HTMLInputElement | null} */ ((/** @type {HTMLElement | null} */ (shell))?.querySelector(SEARCH_BOX) ?? null);
    const q = logic.state.x_searchQ ?? '';
    if (box && box.value !== q) box.value = q;
    if (box && !box.getAttribute('aria-label')) box.setAttribute('aria-label', 'Search rooms, majita, posts');
  });
  // M6 report control: what he is reporting, his optional words, and the outcome shown to him
  let rep = $state(null);
  let repReason = $state('');
  let repDone = $state('');
  let repDemo = $state(false);
  async function sendReport() {
    if (!rep) return;
    busy = true; notice = '';
    try {
      const res = await api('/api/reports', { kind: rep.kind, ref: rep.ref, roomId: rep.roomId ?? null, reason: repReason.trim() || null });
      if (res?.ok) { repDone = 'sent'; rep = null; repReason = ''; }
      else notice = res?.reason === 'signed_out' ? 'Sign in first.' : 'That did not work. Try again.';
    } catch { notice = 'Could not reach us. Try again — the help page still works.'; }
    finally { busy = false; }
  }
  let myHandle = '';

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
  const QUEUED_LINE = 'Saved on this phone, not sent yet — no connection. It goes through next time you open the app with signal.';
  const NOT_SAVED_LINE = 'Not sent — no connection, and this phone would not let us save it. Try again when you have signal.';
  const NOT_SENT_LINE = 'Not sent — no connection, so we could not check it is you. Try again when you have signal.';
  let queuedNotice = $state('');
  // L67: has the start-up /api/me answered (or failed)? Until then signedIn is "not yet known", not "no".
  let sessionKnown = false;
  let sessionFailed = false;
  // L309 (operator, 10 Nov): the check failed, but the phone's hint says he was signed in here. Not "signed in": only his
  // help request may be kept on that basis, and the server decides when it arrives.
  let hinted = false;
  /** L309 review: the last hint write, awaited before a wipe so it cannot re-create the database after log-out */
  let hintWrite = Promise.resolve();
  let choiceNoticeShown = false; // L302 // it never answered: he may be signed in, so a tap is not "signed out, nothing to do"
  /** @type {(() => void)[]} */
  const sessionWaiters = [];
  function markSessionKnown() { if (sessionKnown) return; sessionKnown = true; for (const fn of sessionWaiters.splice(0)) { try { fn(); } catch { /* one waiter never blocks another */ } } }

  /** POST with the same 12 s timeout; on no signal, a timeout or a server error, queue it */
  async function saveOrQueue(path, body) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      if (res.status >= 500) throw new Error('server');
      return await res.json().catch(() => null);
    } catch {
      try {
        await enqueue(path, body, myHandle);
        queuedNotice = QUEUED_LINE;
        if (path === '/api/checkin' || path === '/api/consent') sync.add({ key: `${path}:${++syncSeq}`, path }); // O4 loop 2
      } catch { queuedNotice = NOT_SAVED_LINE; }
      return null;
    } finally {
      clearTimeout(t);
    }
  }

  /** @param {string} path @param {Record<string, unknown>} body @param {boolean} [last] @returns {Promise<'sent' | 'retry' | 'after_consent'>} answered (accepted or definitively refused) vs try later; L315 after_consent */
  async function sendQueued(path, body, last = true) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      const json = await res.json().catch(() => null);
      // L163: only OUR server settles a kept item; a proxy's 429/404/413 page or an HTML 403 is "try again", never a delete
      const outcome = classifyAnswer(res.status, json);
      // L315: refused only for a consent he gave on this phone that has not been sent yet: not final on the first ask
      if (!last && outcome === 'refused' && path === '/api/crisis/tickets' && res.status === 403 && json?.reason === 'consent_required') return 'after_consent';
      const answered = outcome !== 'retry';
      // L93: the kept help request was answered — the in-app attempts for it (same ref) stop, and the line says so
      if (answered && path === '/api/crisis/tickets') { queuedTicketOutcome.v = outcome === 'sent' ? 'sent' : 'stopped'; if (outcome === 'sent') helpSentTick++; else helpStoppedTick++; helpRequester.settledByQueue(body?.clientRef, outcome === 'sent'); }
      if (outcome === 'refused') refusedKinds.add(path); // O4 loop 2: the honest line says it was not taken
      return answered ? 'sent' : 'retry';
    } catch {
      return 'retry';
    } finally {
      clearTimeout(t);
    }
  }

  const helpRequester = createHelpRequester({
    enqueue: (path, body) => enqueue(path, body, myHandle, { hinted: !signedIn && hinted }), // L94: kept as HIS request (L309: under the hint's tag)
    removeQueued: removeWhere,
    setState: (st) => { if (st === 'sent') helpSentTick++; logic.setState({ x_ticket: st }); },
    onStopped: () => { helpStoppedTick++; }, // L656: a held panel never stays on "still trying"
    believesSignedIn: () => signedIn, // L656 "do both": a 401 while this page knows he is signed in is the server's lookup failing
    // L133: the server says his switch is off — the phone's copy was stale. Take the server's word, then ask him in the moment.
    askNow: () => logic.setState({ consents: (logic.state.consents ?? []).map((/** @type {boolean} */ c, /** @type {number} */ i) => (i === 1 ? false : c)), x_askNow: 'asking' })
  });

  // L150 "Describe your avatar" (operator: 19 Oct, 31 Oct, 8 Nov): his words stay in this variable and go nowhere
  let describeText = $state('');
  /** @type {{ matched: boolean, picks: { n: number, src: string, alt: string }[] } | null} */
  let describeResult = $state(null);
  /** @type {number | null} */
  let describeChoice = $state(null);
  function findAvatar(/** @type {SubmitEvent} */ e) {
    e.preventDefault();
    describeResult = matchAvatars(describeText);
    describeChoice = describeResult.picks[0].n;
  }
  function chooseAvatar() {
    const pick = describeResult?.picks.find((p) => p.n === describeChoice);
    if (!pick) return;
    logic.setState({ avSel: { [PRESET_KEY]: pick.n }, x_avatar: pick.src }); // the existing save on leaving this screen stores the number
    describeText = '';
    v.goHome();
  }

  /** @type {Promise<{ sent: number, left: number }> | null} O4: one flush at a time; a second caller joins the running one */
  let flushRun = null;
  /** L165: settles once every older kept move of a switch he has just moved is removed (local IndexedDB only) */
  let consentCleared = Promise.resolve();
  function flushQueue() {
    if (!signedIn) return Promise.resolve({ sent: 0, left: 0 });
    if (flushRun) return flushRun;
    flushRun = (async () => {
      refusedKinds.clear(); // review: a refusal counts only for the flush that saw it
      await consentCleared; // never the network: only the local removal, so a kept help request is not held back
      try {
        const r = await flush(sendQueued, myHandle); // L94: only his own items
        if (r.sent && !r.left && queuedNotice === QUEUED_LINE) queuedNotice = '';
        return r;
      } catch { return { sent: 0, left: 0 }; }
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
    if (all.length && all.every((x) => x === 'sent' || x === 'failed')) settleTimer = setTimeout(() => { settleTimer = null; sync.clearSettled(); }, 8000);
  });
  const SYNC_LINE = /** @type {const} */ ({
    sending: 'Sending…',
    waiting: 'Saved on this phone, not sent yet. It goes when there is signal.',
    failed: 'Not sent: it was not taken. Try again when you can.',
    sent: 'Sent.'
  }); // ⟦COPY-UNREVIEWED⟧
  const syncLine = $derived.by(() => {
    const all = Object.values(syncStates);
    if (!all.length) return '';
    for (const k of /** @type {const} */ (['sending', 'waiting', 'failed'])) if (all.includes(k)) return SYNC_LINE[k];
    return SYNC_LINE.sent;
  });

  const logic = wire(new Component({ startScreen, startOverlay, boardMode: true, dmUnlocked, rallyTiming }), {
    signedIn: () => signedIn,
    // L67: run fn once the start-up session check (/api/me) has answered — at once if it already has.
    // If the check fails (no signal), fn still runs: he counts as signed out, numbers only.
    whenSessionKnown: (fn) => { if (sessionKnown) fn(); else sessionWaiters.push(fn); },
    // L309: the check failed (no signal) and the hint says someone was signed in on this phone
    hintedOffline: () => !signedIn && hinted,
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
      api('/api/members/' + encodeURIComponent(h)).then((r) => { logic.setState({ x_memberRooms: { ...(logic.state.x_memberRooms ?? {}), [h]: r?.ok ? r.rooms : [] } }); }).catch(() => {});
    },
    info: (/** @type {string} */ text, title = 'Room settings') => { infoNotice = text; infoTitle = title; },
    // L613 (MJ-04, N11): a room's rules, pins and this week's Fireside
    loadRoomAbout: (/** @type {string} */ roomId) => { api('/api/rooms/' + encodeURIComponent(roomId) + '/about').then((r) => { if (r?.ok) logic.setState({ x_roomAbout: { ...(logic.state.x_roomAbout ?? {}), [roomId]: { heldBy: r.heldBy, rules: r.rules, pins: r.pins, weekly: r.weekly } } }); else if (r?.reason === 'bad_room') logic.setState({ x_roomAbout: { ...(logic.state.x_roomAbout ?? {}), [roomId]: { denied: true } } }); }).catch(() => {}); }, // L626: members-only room
    // L612: the real staff pages (the server checks the role there), and an expert's next real session thread
    openStaffPage: (/** @type {string} */ path) => { if (['/expert', '/moderate', '/review'].includes(path)) window.location.href = path; },
    openSession: async () => {
      try {
        const r = await api('/api/expert/bookings');
        const list = /** @type {{ memberHandle: string, status: string, startsAt: string | null }[]} */ (r?.ok ? r.bookings : []);
        const now = Date.now();
        const next = list.filter((b) => b.status === 'confirmed' && b.startsAt && Date.parse(b.startsAt) > now - 3600_000).sort((a, b) => Date.parse(a.startsAt ?? '') - Date.parse(b.startsAt ?? ''))[0] ?? list[0];
        if (!next) { infoTitle = 'Session'; infoNotice = copyOverrides.additions.sessionNone.value; return; }
        await loadDms();
        const thread = (logic.state.x_dm?.threads ?? []).find((/** @type {{ handle: string }} */ t) => t.handle.toLowerCase() === next.memberHandle.toLowerCase());
        if (!thread) { infoTitle = 'Session'; infoNotice = copyOverrides.additions.sessionNotYet.value.replace('{handle}', next.memberHandle); return; }
        logic.go('dm', { dmId: 'u:' + thread.handle });
      } catch { infoTitle = 'Session'; infoNotice = copyOverrides.additions.bookingFailed.value; }
    },
    // L611 (A24): a real expert's next five days and which times are off
    loadAvailability: (/** @type {string} */ h) => { api('/api/experts/' + encodeURIComponent(h) + '/availability').then((r) => { if (r?.ok) logic.setState({ x_avail: { ...(logic.state.x_avail ?? {}), [h]: { days: r.days } } }); }).catch(() => {}); },
    // L608 (W7): a sticker on a real post, and his recently used ones
    loadRecentStickers: () => { api('/api/stickers').then((r) => { if (r?.ok) logic.setState({ x_recentStickers: r.recent }); }).catch(() => {}); },
    sendSticker: async (/** @type {string} */ postId, /** @type {string} */ category, /** @type {number} */ number) => {
      try {
        const r = await api('/api/posts/' + encodeURIComponent(postId) + '/sticker', { category, number });
        if (r?.ok) {
          const label = category + ' · ' + number;
          logic.setState({ x_recentStickers: [label, ...(logic.state.x_recentStickers ?? []).filter((/** @type {string} */ x) => x !== label)].slice(0, 4) });
          infoTitle = 'Stickers'; infoNotice = copyOverrides.additions.stickerSent.value; // L623: an honest success state (Feaster audit point 4, 7 Nov)
          return;
        }
        infoTitle = 'Stickers'; infoNotice = r?.reason === 'experts_never' ? copyOverrides.additions.stickersStaff.value : copyOverrides.additions.bookingFailed.value;
      } catch { infoTitle = 'Stickers'; infoNotice = copyOverrides.additions.bookingFailed.value; }
    },
    markNotificationsRead: () => { api('/api/notifications', {}).catch(() => {}); },
    // M5.4: DMs with the safety design — the server decides who may open a thread; the host only shows why not
    openDm: async (handle, navigate = false) => {
      if (!signedIn) { del = 'signin'; return; }
      logic.setState({ x_dmFor: handle, x_dmThread: null });
      try {
        // L50: a thread he already has (e.g. one another man opened) is just loaded — the open rules apply only to a new thread
        const known = (logic.state.x_dm?.threads ?? []).find((t) => t.handle.toLowerCase() === String(handle).toLowerCase());
        const r = known ? { ok: true, threadId: known.id } : await api('/api/dm', { handle });
        if (!r?.ok) { notice = ''; bookNotice = copyOverrides.additions[r?.reason === 'locked' ? 'dmLockedNotice' : r?.reason === 'not_met' ? 'dmNotMetNotice' : r?.reason === 'staff_never_initiates' ? 'dmStaffNotice' : r?.reason === 'blocked' ? 'dmBlockedNotice' : 'bookingFailed'].value; if (navigate) logic.go('dms'); return; }
        const t = await api('/api/dm/' + encodeURIComponent(r.threadId));
        if (t?.ok) logic.setState({ x_dmThread: t, x_dmFor: handle });
        if (navigate) logic.go('dm', { dmId: 'u:' + handle });
        loadDms();
      } catch { bookNotice = copyOverrides.additions.bookingFailed.value; }
    },
    sendDm: async (threadId, body, handle) => {
      try { const r = await api('/api/dm/' + encodeURIComponent(threadId), { body }); if (r?.ok) { const t = await api('/api/dm/' + encodeURIComponent(threadId)); if (t?.ok) logic.setState({ x_dmThread: t, x_dmFor: handle }); loadDms(); } else if (r?.reason === 'blocked') bookNotice = copyOverrides.additions.dmBlockedNotice.value; }
      catch { bookNotice = copyOverrides.additions.bookingFailed.value; }
    },
    blockDm: async (handle, on) => {
      try { const r = await api('/api/dm', { block: handle, on }); if (r?.ok) { const cur = logic.state.x_dmThread; if (cur) logic.setState({ x_dmThread: { ...cur, blocked: on } }); loadDms(); } } catch { /* unchanged */ }
    },
    // M5.3: the majita rally — ask, read, write a word (words are ordinary replies: same path, same pre-sort)
    requestRally: (postId, on) => { if (!signedIn) { del = 'signin'; return; } api('/api/rally/' + encodeURIComponent(postId), { on }).catch(() => {}); },
    openRally: (postId) => {
      logic.setState(logic.state.x_rallyFor === postId ? {} : { x_rallyFor: postId, x_rally: null }); // L603: a re-read of the same rally keeps the card
      api('/api/rally/' + encodeURIComponent(postId)).then((r) => { if (r?.ok) logic.setState({ x_rally: { post: r.post, timing: r.timing, words: r.words } }); }).catch(() => {});
    },
    sendRallyWord: async (postId, roomId, body) => {
      if (!signedIn) { del = 'signin'; return; }
      try { await api('/api/posts', { roomId, body, parentId: postId }); const r = await api('/api/rally/' + encodeURIComponent(postId)); if (r?.ok) logic.setState({ x_rally: { post: r.post, timing: r.timing, words: r.words } }); } catch { /* the word stays in the box */ }
    },
    saveLessonProgress: (trackId, done) => { api('/api/learn/progress', { trackId, done }).catch(() => {}); },
    setOnCall: async (active) => {
      try { const r = await api('/api/expert/oncall', { active }); if (r?.ok) logic.setState({ x_onCall: { active: r.active, isBackup: r.isBackup }, onCall: r.active }); }
      catch { /* unchanged on failure */ }
    },
    saveAvatar: (recipe) => { api('/api/profile/avatar', { recipe }).catch(() => {}); },
    // the post appears in the feed at once (the mock-up's own behaviour); saving is best-effort
    // and never blocks or delays what he sees
    savePost: (post) => { api('/api/posts', post).catch(() => {}); },
    // G1: no signal → kept on this phone, encrypted, and sent when the app next opens online
    // L165 (step 6 review): his NEWEST move of a switch wins. An older move of the same switch, kept on the phone with no
    // signal, is removed first, and the queue's flush waits for that removal (local only, never for the network), so the
    // old move can never land after the new one.
    saveConsent: (purpose, granted) => {
      const cleared = removeWhere((/** @type {string} */ p, /** @type {{ purpose?: string } | undefined} */ b) => p === '/api/consent' && b?.purpose === purpose).catch(() => {});
      consentCleared = Promise.all([consentCleared, cleared]).then(() => {});
      cleared.then(() => saveOrQueue('/api/consent', { purpose, granted }));
    },
    // L91 DG1: one ref per check-in; the queued copy keeps it, so a lost reply + retry lands once
    saveCheckin: (moodId) => { saveOrQueue('/api/checkin', { moodId, clientRef: newClientRef() }); },
    checkinNotSent: () => { if (sessionFailed) queuedNotice = NOT_SENT_LINE; }, // N7 keeps the tap itself
    consentNotSent: () => { if (sessionFailed) queuedNotice = NOT_SENT_LINE; }, // L165: a consent move is never lost silently
    // L302: a post, a lesson step or the avatar, the same; once per page, so it never covers every tap (review, 10 Nov)
    choiceNotSent: () => { if (sessionFailed && !choiceNoticeShown) { choiceNoticeShown = true; queuedNotice = NOT_SENT_LINE; } },
    downloadData: async () => {
      if (!signedIn) { del = 'signin'; return; }
      // L77: fetch the file, then save it from memory. Probed 2 Oct on Chromium and WebKit: this downloads in both.
      // Navigating to the URL (Content-Disposition alone) did not download in Linux WebKit (CI run 36980020815),
      // and a link with the download attribute did nothing in WebKit. Same explicit timeout as every call (§4).
      notice = '';
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 12000);
      try {
        const res = await fetch('/api/me/export', { signal: ctrl.signal });
        if (!res.ok) { notice = res.status === 429 ? 'You asked a few times already. Try again in an hour.' : 'That did not work. Try again.'; return; }
        const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'mcsa-my-data.json';
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000); // his data leaves memory once saved
      } catch {
        notice = 'Could not reach us. Try again — the help page still works.';
      } finally {
        clearTimeout(t);
      }
    },
    // L402 gate 8 (#23/#31/#43; operator 8 Dec "Build the cancel"): signed in during the grace days, he can keep his
    // account. Only the server's answer changes what he is told; once the deletion has started it is refused, plainly.
    keepAccount: async () => {
      if (logic.state.x_keep === 'busy') return;
      logic.setState({ x_keep: 'busy' });
      let r;
      try { r = await api('/api/me/delete', { cancel: true }); } catch { r = null; }
      if (r?.ok && r.cancelled) logic.setState({ x_keep: 'kept', x_deletionDueAt: null });
      else if (r?.reason === 'nothing_pending') logic.setState({ x_keep: 'nothingPending', x_deletionDueAt: null });
      else if (r?.reason === 'started') logic.setState({ x_keep: 'started' });
      else if (r?.reason === 'signed_out') logic.setState({ x_keep: 'signedOut' });
      else logic.setState({ x_keep: 'failed' });
    },
    requestDelete: () => { notice = ''; delHeld = ''; delHelpSent = false; delHelpStopped = false; delAnon = ''; del = signedIn ? 'confirm' : 'signin'; },
    needSignIn: () => { del = 'signin'; },
    // M6: a visible button on every post/message/profile/thread files a report; never a gesture
    report: (target) => { if (!signedIn) { del = 'signin'; return; } notice = ''; repDone = ''; repDemo = false; rep = target; },
    reportDemo: () => { repDemo = true; repDone = ''; },
    // A7: a Tier-1 ticket alongside the numbers (never instead of them); best-effort, timed out, silent on failure
    // L93 (F-009 A+B): the numbers are already on screen; the request is kept encrypted on the phone and retried on a
    // bounded schedule with one ref, and the line under the numbers says where it is. Only "not_safe" reaches here.
    raiseTicket: (_hint, opts) => { helpTaps++; helpRequester.start(opts); }, // L133: opts.askedNow — he said Yes in the moment
    openRoom: (roomId) => { loadRoom(roomId); },
    react: (postId, kind, on) => api('/api/posts/' + encodeURIComponent(postId) + '/react', { kind, on }).catch(() => {}), // L603: returns the save, so a rally can re-read its count after it
    setMembership: async (roomId, member) => {
      try {
        const res = await api(member ? '/api/rooms/join' : '/api/rooms/leave', { roomId });
        if (!res?.ok) return;
        // L628 (MJ-04): on a JOIN, show the room's rules sheet once (who holds it, the rules, the pins)
        logic.setState({ x_myRooms: res.rooms, ...(member ? { x_rulesSheetFor: roomId } : { x_rulesSheetFor: null }) });
        await loadRoom(roomId); // joining reveals a sensitive room's posts; leaving hides them again
        api('/api/feed').then((f) => { if (f?.ok) applyFeed(logic, f.posts, myHandle); }).catch(() => {});
      } catch { /* unchanged on failure */ }
    },
    logOut: () => logOut()
  });

  /** L654: what the queue's own flush last did with a kept help request (set in sendQueued), so a copy kept by an earlier
   *  open of the app, which this page's requester does not own, is still known to be sent or refused. */
  /** @type {{ v: '' | 'sent' | 'stopped' }} a box, so TypeScript does not narrow it across the await that sets it */
  const queuedTicketOutcome = { v: /** @type {'' | 'sent' | 'stopped'} */ ('') };
  /** is a help request kept on this phone? null: the queue could not be read (never taken as "nothing kept": gate 4) */
  async function helpKept() { try { return ((await keptByPath())['/api/crisis/tickets'] ?? 0) > 0; } catch { return null; } }
  /** L655: kept writes that are not a help request (a consent change, a check-in); null when the queue cannot be read */
  async function otherKept() {
    try { const k = await keptByPath(); return Object.entries(k).filter(([p]) => p !== '/api/crisis/tickets').reduce((n, [, c]) => n + c, 0); } catch { return null; }
  }

  /** L402 gate 8 (#13): every "I'm not safe" tap, so a log-out can tell a NEW tap from the request he chose to leave */
  let helpTaps = 0;
  /**
   * L652–L656: before a log-out or a deletion, let a help request finish. Cancels nothing.
   *  'none'    nothing was going;
   *  'sent'    the on-call team has THIS request (never a stale 'sent' from an earlier one: gate 5);
   *  'stopped' it ended without being sent (refused, the consent question asked instead, or not kept and every attempt spent);
   *  'kept'    not sent yet, kept on this phone;   'trying' not sent yet, not kept, still being tried in this page;
   *  'unknown' the phone cannot read its queue, so cannot tell (operator 30 Nov: "Ask him").
   * Waits at most HELP_FIRST_WAIT_MS for the request in this page (with tryNow: one real attempt NOW, operator 30 Nov "One
   * more try first"), then at most HELP_FLUSH_WAIT_MS for one try of a kept copy, long enough for its own send to finish
   * (gate 6: a shorter race left the send in flight while the log-out went on).
   * @param {() => void} onWait called only once there IS something to wait for (no "One moment" on a plain log-out)
   * @param {{ assumeAsked?: boolean, ignoreUnreadable?: boolean, tryNow?: boolean }} [opts]
   * @returns {Promise<'none' | 'sent' | 'stopped' | 'kept' | 'trying' | 'unknown'>}
   */
  async function helpBeforeLeaving(onWait, opts = {}) {
    let live = helpRequester.active();
    const keptBefore = await helpKept();
    // gate 6: a kept run whose copy another tab has since sent or dropped is no longer this page's to wait for
    if (live && helpRequester.kept() && keptBefore === false) live = false;
    const unread = keptBefore === null && !opts.ignoreUnreadable;
    if (!live && !unread && !keptBefore) return 'none';
    if (!live && unread && !opts.assumeAsked) return 'unknown';
    onWait();
    const tick0 = helpSentTick;
    let how = /** @type {'none' | 'sent' | 'stopped' | 'pending'} */ ('none');
    if (live && opts.tryNow) {
      await Promise.race([helpRequester.tryNow(), new Promise((r) => setTimeout(r, HELP_FIRST_WAIT_MS))]);
      how = await helpRequester.whenSettled(50);
    } else if (live) how = await helpRequester.whenSettled(logic.state.x_ticket === 'sending' ? HELP_FIRST_WAIT_MS : 3000);
    if (how === 'sent' || how === 'stopped') return how;
    // not sent in the app: one try of the kept copy (it may be from an earlier open of the app, or another tab)
    queuedTicketOutcome.v = '';
    /** @returns {'' | 'sent' | 'stopped'} read after the flush, never the value narrowed above */
    const queueSaid = () => queuedTicketOutcome.v;
    await Promise.race([flushQueue().catch(() => {}), new Promise((r) => setTimeout(r, HELP_FLUSH_WAIT_MS))]);
    const left = await helpKept();
    if (helpRequester.active() && !(helpRequester.kept() && left === false)) return helpRequester.kept() ? 'kept' : 'trying';
    // operator, 1 Dec: "wait and date them": an older kept request is waited for even when a newer one went
    if (left === true) return 'kept';
    if (queueSaid() === 'sent' || helpSentTick > tick0) return 'sent';
    if (queueSaid() === 'stopped') return 'stopped';
    if (left === null && !opts.ignoreUnreadable) return 'unknown';
    return 'none';
  }

  /** L656: when the oldest kept help request was made, said on the held panel (operator 1 Dec: "wait and date them") */
  async function oldestKeptAt() {
    try {
      const t = (await keptTicketTimes())[0];
      if (!Number.isFinite(t)) return '';
      const d = new Date(t), now = new Date();
      const hm = d.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
      return d.toDateString() === now.toDateString() ? `today at ${hm}` : `${d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' })} at ${hm}`;
    } catch { return ''; }
  }

  /** @param {{ anyway?: boolean, asked?: 'yes' | 'no', ackStopped?: boolean }} [opts]
   *  anyway: he chose "Try once more, then log out"; asked: his answer to "Did you ask for help?" ('no' still waits for a
   *  request this page is trying, it only stops asking about storage it cannot read); ackStopped: he read "not sent" */
  async function logOut(opts = {}) {
    if (loggingOut) return; // L638: a second tap never starts a second log-out
    loggingOut = true; loggingOutShown = true; lastLogOutOpts = opts;
    const taps0 = helpTaps;
    try {
      // L652 (operator, 29 Nov, relayed: "Let it complete"): a request still unsent is never cancelled by a log-out on his
      // behalf. 30 Nov: "One more try first" for his "Try once more, then log out"; "Ask him" when the phone cannot tell.
      const how = await helpBeforeLeaving(() => { helpFirst = opts.anyway ? 'trying' : 'waiting'; }, { assumeAsked: opts.asked === 'yes', ignoreUnreadable: opts.asked === 'no', tryNow: opts.anyway });
      if (!opts.anyway) {
        if (how === 'unknown' && opts.asked !== 'yes') { helpFirst = 'ask'; return; }
        if (how === 'unknown') { helpFirst = 'unsure'; holdNow(); return; }
        if (how === 'stopped' && !opts.ackStopped) { helpFirst = 'stopped'; return; }
        if (how === 'kept' || how === 'trying') { heldSince = how === 'kept' ? await oldestKeptAt() : ''; helpFirst = how === 'kept' ? 'held' : 'held-trying'; holdNow(); return; }
      }
      helpFirst = '';
      leavingLine = 'Logging out…'; // L654: never a silent wait of up to 12 s
      const helpSent = how === 'sent' || sentWhileHeld;
      const helpNotSent = !helpSent && (how === 'stopped' || how === 'kept' || how === 'trying' || how === 'unknown' || opts.ackStopped === true);
      // L655 (gate 5, legal): a consent change or check-in kept with no signal goes first if it can (one try, long enough to
      // finish); what still cannot go is named on the way out, never dropped in silence
      if (((await otherKept()) ?? 0) > 0) await Promise.race([flushQueue().catch(() => {}), new Promise((r) => setTimeout(r, HELP_FLUSH_WAIT_MS))]);
      // L651/L655: only the server can end the session. A reply we cannot read is checked once more before anything is said.
      let out = await api('/api/auth/signout', {}).catch(() => null);
      if (out === null) { const me = await api('/api/me').catch(() => null); if (me && me.signedIn === false) out = { ok: true }; }
      const serverOut = out?.ok === true;
      if (!serverOut) {
        // Still signed in on the server (or it cannot be told). His kept writes stay, a help request above all (it can still go
        // as his); only what is private to this phone is cleared. Never "Signed out."
        const { privateGone } = await wipeDevice({ keepQueue: true });
        signoutKept = (await helpKept()) === true;
        signoutFail = out === null ? 'no-answer' : 'refused';
        privateLeft = privateGone ? 'failed' : 'failed-left';
        return;
      }
      // A request he started WHILE the sign-out call was running can no longer go as his. L656 (operator, 1 Dec: "Hold the
      // log-out for it"): it is not dropped: it goes now without his name (the help path's fail-open), and he is told.
      // L402 gate 8 (#13): after "Try once more, then log out" the request he chose to leave stays left, but a NEW tap made
      // during that last try or the sign-out call is a new request, and it goes too.
      const started = !helpSent && helpRequester.active() && (!opts.anyway || helpTaps > taps0);
      const anonOk = started ? await Promise.race([helpRequester.sendAnonymousNow(), new Promise((r) => setTimeout(() => r(false), HELP_FIRST_WAIT_MS))]) : false;
      const unsentOther = (await otherKept()) ?? 0;
      loggedOutHere = true;
      signedIn = false; hinted = false; sessionFailed = false; myHandle = '';
      const { privateGone } = await wipeDevice();
      logic.setState({ x_askNow: '', ...(started ? { x_ticket: anonOk ? 'sentAnon' : 'signedOut' } : helpSent ? { x_ticket: 'sent' } : {}) });
      outNotes = [
        ...(helpSent ? [HELP_SENT_LINE] : []),
        ...(helpNotSent ? [HELP_NOT_SENT_OUT_LINE] : []),
        ...(started ? [anonOk ? HELP_SENT_ANON_LINE : HELP_NOT_SENT_OUT_LINE] : []),
        ...(unsentOther > 0 ? [LOGOUT_UNSENT_LINE] : [])
      ];
      sentWhileHeld = false;
      if (!privateGone) { privateLeft = 'signout'; return; } // L635: never "wiped" falsely; he is told, with a retry
      if (outNotes.length) { privateLeft = 'out-notes'; return; } // he reads what happened, then goes on
      privateLeft = '';
      leaveToStart();
    } finally { loggingOut = false; loggingOutShown = false; leavingLine = ''; }
  }
  /** @type {{ anyway?: boolean, asked?: 'yes' | 'no', ackStopped?: boolean }} "Try again" on "Not signed out yet" repeats his choice */
  let lastLogOutOpts = {};
  /** L656: his request was sent while a held panel was up ("Log out now" then says so on the way out) */
  let sentWhileHeld = false;
  /** L656: when the oldest kept request was made ("today at 21:40"), for the held panel */
  let heldSince = $state('');
  /** L655: the held panels say "now sent" only for a request sent AFTER they appeared */
  function holdNow() { helpSentTickAtHold = helpSentTick; helpStoppedTickAtHold = helpStoppedTick; }

  // Device storage policy (operator, 28 Nov, supersedes Gate 0.5's "deletion wipes the lot"): sign-out AND account
  // deletion wipe everything user-linked on this phone but KEEP the offline crisis card, the app shell and the worker that
  // serves them with no signal (they hold no personal data). L647: deletion used to clear every cache, the card included.
  /** @param {{ keepQueue?: boolean }} [opts] keepQueue (L654): the sign-out did not reach the server, so he is still signed
   *  in there: his kept writes (a help request, a consent change, a check-in) and the hint that lets them go as his stay. */
  async function wipeDevice(opts = {}) {
    if (!opts.keepQueue) {
      helpRequester.cancel(); // L93: sign-out and deletion stop any help request still being retried
      sync.cancelAll(); // O4: and every kept write's timers and lines
      refusedKinds.clear();
    }
    try { localStorage.clear(); sessionStorage.clear(); } catch { /* storage may be blocked */ }
    await hintWrite; // L309 review: a hint still being written must land before the wipe, not after it
    if (!opts.keepQueue) await wipeQueue(); // G1: unsent consent changes and check-ins, and their key, go too
    // L630/L635: the encrypted journal and goals go too. A blocked or refused delete never hangs (private-store WIPE_WAIT_MS)
    // and never stops the rest of the wipe; its result is returned so he is told the truth.
    let privateGone = false;
    try { privateGone = await wipeAllPrivate(); } catch { privateGone = false; }
    if (!privateGone) { try { localStorage.setItem(PRIVATE_LEFT, '1'); } catch { /* storage blocked: no marker is kept and no mark can be checked later; he was told, and "Clear them now" retries in this page (L639) */ } }
    if ('caches' in window) {
      try {
        const keys = await caches.keys();
        for (const k of cachesToWipe(keys)) await caches.delete(k);
        // L654: the kept shells stay, but never a private page an older build may have rendered with his words in it
        for (const k of keys.filter((n) => n.startsWith(SHELL_PREFIX))) { const c = await caches.open(k); for (const p of PRIVATE_PAGES) await c.delete(p); }
      } catch { /* the wipe of storage above still stands */ }
    }
    // L654/L655: another tab showing his journal or goals reloads, but only AFTER the private pages are gone from every kept
    // shell (gate 5: a reload before could land on an older build's kept /goals with his words in it)
    try { new BroadcastChannel('mcsa-private-wipe').postMessage('wiped'); } catch { /* no BroadcastChannel: the other tab clears on its next open */ }
    return { privateGone };
  }

  /** L635: "Clear them now" — try the private wipe again; true when it is done */
  async function retryPrivateWipe() {
    busy = true;
    try {
      const ok = await wipeAllPrivate().catch(() => false);
      if (ok) { try { localStorage.removeItem(PRIVATE_LEFT); } catch { /* fine */ } }
      return ok;
    } finally { busy = false; }
  }

  /** @param {{ asked?: 'yes' | 'no' }} [opts] asked: his answer to "Did you ask for help?" (operator 30 Nov: "Ask him") */
  async function confirmDelete(opts = {}) {
    if (busy) return;
    busy = true;
    try {
      // L653 (operator, 29 Nov: "Let it complete too") and L655 (30 Nov: "No, deletion waits"): the request goes first,
      // while the account is still his. Not sent yet: nothing is deleted, and there is no "delete anyway"; he can delete once
      // it has gone or been refused. The server removes his account after the grace period; his own open help request is
      // kept with the team without his name (rights.ts purgeClinical, L402); the account is not held for it.
      // L402 gate 8 (#1): his "No" only stops the question about storage the phone cannot read; a request this page is
      // trying is still waited for (as logOut's 'no')
      const how = await helpBeforeLeaving(() => { notice = HELP_FIRST_WAITING; }, { assumeAsked: opts.asked === 'yes', ignoreUnreadable: opts.asked === 'no' });
      if (how === 'unknown' && opts.asked !== 'yes') { delHeld = 'ask'; notice = HELP_FIRST_ASK; focusNotice(); return; }
      if (how === 'unknown') { delHeld = 'unsure'; notice = HELP_FIRST_UNSURE_DELETE; holdNow(); focusNotice(); return; }
      if (how === 'kept' || how === 'trying') { const since = how === 'kept' ? await oldestKeptAt() : ''; delHeld = 'held'; notice = (how === 'kept' ? HELP_FIRST_HELD_DELETE_KEPT : HELP_FIRST_HELD_DELETE_TRYING).replace('{from}', since ? ' from ' + since : ''); holdNow(); focusNotice(); return; }
      if (how === 'sent') delHelpSent = true; // once sent, it stays said, even if this delete call fails and he tries again
      delHelpStopped = how === 'stopped';
      delHeld = ''; notice = '';
      // a reply we cannot read is checked once more: the deletion may have started even though the answer was lost
      let res = await api('/api/me/delete', { confirm: 'DELETE' }).catch(() => null);
      // gate 6: only "signed out" proves it: a deletion request ends every session, so a deletionRequestedAt seen while still
      // signed in is an EARLIER request, not this one
      if (res === null) { const me = await api('/api/me').catch(() => null); if (me && me.signedIn === false) res = { ok: true }; }
      if (res?.ok) {
        // L402 gate 8 (#0, #11; operator 1 Dec "Hold the log-out for it", which names deletion too): a request he started
        // WHILE the delete call was running can no longer go as his. It is not dropped: it goes now without his name (as on
        // log-out). A copy only kept on this phone gets one try first (signed out now, it goes without his name). Only a
        // request that still did not go is "not sent".
        const started = !delHelpSent && helpRequester.active();
        let anonOk = started ? await Promise.race([helpRequester.sendAnonymousNow(), new Promise((r) => setTimeout(() => r(false), HELP_FIRST_WAIT_MS))]) : false;
        if (!delHelpSent && !started && (await helpKept()) === true) {
          queuedTicketOutcome.v = '';
          await Promise.race([flushQueue().catch(() => {}), new Promise((r) => setTimeout(r, HELP_FLUSH_WAIT_MS))]);
          anonOk = /** @type {string} */ (queuedTicketOutcome.v) === 'sent'; // only the server's yes counts: a copy that vanished may have been refused
        }
        const lost = !delHelpSent && !anonOk && (started || ['sending', 'queued', 'notSaved'].includes(logic.state.x_ticket));
        loggedOutHere = true;
        signedIn = false; hinted = false; sessionFailed = false; myHandle = '';
        const { privateGone } = await wipeDevice();
        delAnon = anonOk && !delHelpSent ? 'sent' : lost ? 'lost' : '';
        logic.setState({ x_askNow: '', ...(anonOk && !delHelpSent ? { x_ticket: 'sentAnon' } : lost ? { x_ticket: 'signedOut' } : delHelpSent ? { x_ticket: 'sent' } : {}) });
        del = privateGone ? 'done' : 'done-private-left'; // L635: the deletion is requested either way (s24); the server removes the data later
      } else {
        // nothing was deleted (refused) or it cannot be told (no answer): never "nothing was deleted" unless the server said so
        notice = (res ? DELETE_REFUSED_LINE : DELETE_NO_ANSWER_LINE) + ((await helpKept()) === true ? ' ' + HELP_STILL_KEPT_LINE : '');
      }
    } finally { busy = false; }
  }
  /** L654: the button he pressed is replaced by the held choices: focus goes to what he must read, never to the page body */
  function focusNotice() { setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-host-screen="delete-confirm"] [role="alert"]'))?.focus(), 0); }
  /** L654: leaving the delete panel (Keep my account, the HELP badge, opening it again) never leaves a stale "held" behind */
  function closeDelete() { del = null; notice = ''; delHeld = ''; delHelpSent = false; delHelpStopped = false; delAnon = ''; }

  // L654/L655: the held panels are not frozen. When THIS request is sent after they appeared (never a stale 'sent'), they say so.
  $effect(() => {
    if (helpSentTick <= helpSentTickAtHold) return;
    if (helpFirst === 'held' || helpFirst === 'held-trying' || helpFirst === 'unsure') { helpFirst = 'late'; sentWhileHeld = true; }
    if ((delHeld === 'held' || delHeld === 'unsure') && del === 'confirm' && !busy) { delHeld = ''; delHelpSent = true; notice = HELP_LATE_DELETE; }
  });
  // L656 (gate 6): and when it ends UNSENT after they appeared (refused, or not kept and every attempt spent), they say that
  $effect(() => {
    if (helpStoppedTick <= helpStoppedTickAtHold) return;
    helpStoppedTickAtHold = helpStoppedTick;
    // only when nothing else of his is still unsent: an older kept copy keeps the hold (operator 1 Dec: "wait and date them")
    helpKept().then((k) => {
      if (k === true || helpRequester.active()) return;
      if (helpFirst === 'held' || helpFirst === 'held-trying' || helpFirst === 'unsure') helpFirst = 'stopped-later';
      if ((delHeld === 'held' || delHeld === 'unsure') && del === 'confirm' && !busy) { delHeld = ''; delHelpStopped = true; notice = HELP_STOPPED_LATER; }
    });
  });
  // L655 (gate 5): a panel that appears takes focus on its heading, so a screen reader starts there, not on what it covers
  // L402 gate 8 (#32): a finished deletion is said aloud and focus moves to it, never left on a button that is gone
  $effect(() => { if (del === 'done' || del === 'done-private-left') { const at = del; setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelector(`[data-host-screen="delete-${at}"] h1`))?.focus(), 0); } });
  $effect(() => { if (helpFirst && helpFirst !== 'waiting' && helpFirst !== 'trying') setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-host-screen="logout-help-first"] h1'))?.focus(), 0); });

  // Ground rule 3: demo data is always labelled. These screens show no seeded people/posts.
  const NO_DEMO_CONTENT = new Set(['landing', 'role', 'popia', 'consent', 'avatar', 'crisis', 'help']);
  // L425: DEMO ONLY in the screen inventory (10 Nov): built as a design, nothing saved yet
  const ON_THE_FIRE = new Set(['sticker', 'map', 'profile', 'member', 'search', 'saved', 'bigbro', 'session', 'health', 'mod', 'escalation']);
  let tick = $state(0);
  logic.onChange = () => tick++;
  /** L638: go to the start, unless he is on help or crisis: then only once he leaves them */
  function leaveToStart() {
    if (v.is?.help || v.is?.crisis) { homeAfterHelp = true; return; }
    window.location.href = '/';
  }
  $effect(() => { if (homeAfterHelp && !v.is?.help && !v.is?.crisis) window.location.href = '/'; });

  const v = $derived.by(() => {
    tick; // re-derive whenever the logic calls setState
    return logic.renderVals();
  });

  async function loadRoom(roomId) {
    try {
      const res = await api('/api/rooms/' + encodeURIComponent(roomId) + '/posts');
      if (res?.ok) logic.setState({ x_roomPosts: { ...(logic.state.x_roomPosts ?? {}), [roomId]: res.posts } });
    } catch { /* the design's own thread still shows; nothing else to do */ }
  }

  let bookNotice = $state('');
  let infoNotice = $state(''); // L607: one plain line about a switch
  let infoTitle = $state('Room settings');
  // L613 (N7): "Start a Fireside" is a request. His words go to staff; he sees each request's status (and why, if declined).
  /** @type {null | { name: string, purpose: string, language: string, error: string, sent: boolean, mine: { name: string, status: string, reason: string | null }[] }} */
  let fsReq = $state(null);
  async function openFiresideRequest() {
    // L619: wait for the start-up session check (as every other control does), or a tap before it answers reads "sign in"
    if (!sessionKnown) await new Promise((r) => sessionWaiters.push(() => r(undefined)));
    if (!signedIn) { del = 'signin'; return; }
    fsReq = { name: '', purpose: '', language: 'English', error: '', sent: false, mine: [] };
    const r = await api('/api/firesides/requests').catch(() => null);
    if (r?.ok && fsReq) fsReq.mine = r.requests;
  }
  async function sendFiresideRequest(/** @type {SubmitEvent} */ e) {
    e.preventDefault();
    if (!fsReq || busy) return;
    busy = true; fsReq.error = '';
    try {
      const r = await api('/api/firesides/requests', { name: fsReq.name, purpose: fsReq.purpose, language: fsReq.language });
      if (r?.ok) { const again = await api('/api/firesides/requests').catch(() => null); fsReq = { ...fsReq, sent: true, mine: again?.ok ? again.requests : fsReq.mine }; }
      else fsReq.error = copyOverrides.additions[r?.reason === 'bad_name' ? 'fsReqBadName' : r?.reason === 'too_many_open' ? 'fsReqTooMany' : r?.reason === 'members_only' ? 'fsReqMembersOnly' : 'bookingFailed'].value;
    } catch { if (fsReq) fsReq.error = copyOverrides.additions.bookingFailed.value; }
    finally { busy = false; }
  }
  async function loadDms() {
    const r = await api('/api/dm').catch(() => null);
    if (r?.ok) logic.setState({ x_dm: { unlocked: r.unlocked, marks: r.marks, threads: r.threads ?? [] } });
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
    if (file.size > 5 * 1024 * 1024) { notice = 'That file is over 5 MB. A smaller scan or photo works.'; return; }
    const fd = new FormData(); fd.append('kind', credKind); fd.append('file', file, file.name);
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 30000);
    try {
      const res = await fetch('/api/expert/credentials', { method: 'POST', body: fd, signal: ctrl.signal });
      const r = await res.json().catch(() => null);
      if (r?.ok) { notice = ''; await loadExpertStatus(); }
      else notice = r?.reason === 'bad_type' ? 'Use a PDF, JPG or PNG.' : r?.reason === 'bad_size' ? 'That file is over 5 MB.' : 'Could not attach that file. Try again.';
    } catch { notice = 'Could not reach us. Try again — the help button still works.'; }
    finally { clearTimeout(t); }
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

  onMount(() => {
    // L311: once, and only when the phone is idle (no deadline: a phone that is never idle is never made to do it); a
    // browser without requestIdleCallback (Safari) waits 2 s instead. Never on the critical path. A tap that lands while
    // it runs waits for it once (a tap to the numbers then reuses its work, so it is never slower than before L311).
    const ric = /** @type {any} */ (window).requestIdleCallback;
    if (typeof ric === 'function') ric(() => warmHelpText());
    else setTimeout(warmHelpText, 2000);
    // L635: a wipe that did not finish last time is tried again now (nothing else waits on it)
    try { if (localStorage.getItem(PRIVATE_LEFT)) wipeStale().then((ok) => { if (ok) { try { localStorage.removeItem(PRIVATE_LEFT); } catch { /* fine */ } } }).catch(() => {}); } catch { /* storage blocked */ }
    // L131 (N3): with no signal the service worker answers ANY address with the one cached app page, which the
    // server built for its own address (usually plain "/", so Landing). Honour the address he actually opened:
    // the same validation as the server (a screen of the design's own index, never an overlay).
    const wanted = new URL(location.href).searchParams.get('screen');
    if (wanted && wanted !== startScreen && SCREEN_NAME.has(wanted) && wanted !== 'checkin' && wanted !== 'sticker') logic.go(wanted, { hist: [] });
    // A22: verified experts are public information (handle, profession, languages) — loaded for everyone
    api('/api/experts').then((r) => { if (r?.ok) logic.setState({ x_experts: r.experts ?? [] }); }).catch(() => {});
    const applyMe = (me) => logic.setState({
      x_myRooms: me.rooms ?? [],
      x_stats: me.stats ?? null, // L601: his own counts for A14
      x_me: { handle: me.handle ?? '', joinedAt: me.joinedAt ?? null }, // L620: A14's header
      x_role: me.role ?? 'member', // L608: experts never send stickers (the server decides; the phone says why)
      consents: SWITCHES.map((p, i) => (p in (me.consents ?? {}) ? Boolean(me.consents[p]) : logic.state.consents[i])),
      checkedIn: Boolean(me.checkedInToday) || logic.state.checkedIn,
      x_avatar: presetSrc(me.avatarRecipe), // L150: his chosen picture, on any device he signs in on
      x_deletionDueAt: me.deletionDueAt ?? null // L402 gate 8 (#23): a pending deletion's due date, from the server
    });
    // L309 (operator, 10 Nov): the check FAILED (no signal, a timeout, an error body) — not a real "signed out". Is
    // someone known on this phone? The hint read is bounded, and the numbers never wait for it (they are already up).
    const afterFailedCheck = async () => {
      sessionFailed = true;
      hinted = await Promise.race([signedInHint(), new Promise((r) => setTimeout(() => r(false), 1500))]).catch(() => false);
      markSessionKnown();
      if (hinted) logic.setState({}); // re-render: HELP's "I'm not safe" may now show
      window.addEventListener('online', recheck, { once: true }); // ask again when signal returns (the browser's own event; no polling)
      // L654 (gate 4): a server fault with signal never fires 'online' (/api/me now answers 503 on a failed lookup), and he
      // stayed "not signed in" until a reload. Three more tries on a fixed schedule, then no more: never a loop.
      if (recheckTries < RECHECK_AFTER_MS.length) recheckTimer = setTimeout(recheck, RECHECK_AFTER_MS[recheckTries++]);
    };
    let rechecking = false;
    const RECHECK_AFTER_MS = [10_000, 30_000, 90_000];
    let recheckTries = 0;
    /** @type {any} */ let recheckTimer = null;
    function recheck() {
      clearTimeout(recheckTimer);
      if (signedIn || rechecking) return;
      rechecking = true;
      api('/api/me').then(onMe, afterFailedCheck).catch(() => {}).finally(() => { rechecking = false; }); // a fault in onMe is not a failed check
    }
    const onMe = (/** @type {any} */ me) => { // /api/me's answer, as untyped as `api()` returns it
      if (loggedOutHere) return; // L655 (gate 5): an answer that left before his log-out never signs him back in
      // L302: a sign-up that already succeeded on this page (submitJoin) is never undone by a late start-up answer
      if (signedIn && !me?.signedIn) { markSessionKnown(); return; }
      signedIn = Boolean(me?.signedIn);
      sessionFailed = false;
      if (typeof me?.signedIn !== 'boolean') { afterFailedCheck(); return; } // an error body, not a real "signed out"
      // L309: a real answer replaces the hint either way: signed out forgets it; signed in (re)writes it below
      const wasHinted = hinted;
      hinted = false;
      if (!signedIn) {
        forgetSignedIn().catch(() => {});
        markSessionKnown();
        if (wasHinted) {
          // L309 review: kept on the hint, but the server says he is signed out here now. It can never go as his, so stop,
          // drop the kept copy, and say so plainly: never leave "it goes when there's signal" on screen.
          const t = logic.state.x_ticket;
          if (t === 'sending' || t === 'queued') {
            helpRequester.cancel();
            removeWhere((p) => p === '/api/crisis/tickets').catch(() => {});
            logic.setState({ x_ticket: 'signedOut' });
          } else logic.setState({});
        }
        return;
      }
      if (myHandle && myHandle.toLowerCase() !== String(me.handle ?? '').toLowerCase()) { sync.cancelAll(); refusedKinds.clear(); } // review: never another man's "Sent."
      myHandle = me.handle ?? '';
      hintWrite = rememberSignedIn(myHandle).catch(() => {}); // a tag of his handle on this phone, never the handle or the session
      // L66: his switches are restored AT ONCE — the A7 "I'm not safe" button reads the Crisis-features
      // switch to decide whether to raise a ticket, and nothing may delay that (a G1 flush placed
      // before this line left a window where a fresh open read the switch as off). The queue flushes
      // afterwards; if it delivered anything, the switches are refreshed from the server again.
      applyMe(me);
      markSessionKnown(); // after his real switches are in place (L66 + L67)
      // L117 (L88 note): a signed-in man opening the app plainly lands on Home, not Landing. Done here, not on the
      // server, so the cached app page stays the same for everyone (L88: it holds nothing about who is signed in).
      // A deep link (?screen=) is always honoured.
      if (logic.state.screen === 'landing' && !new URL(location.href).searchParams.has('screen')) logic.go('home', { hist: [] });
      flushQueue().then(async (r) => { if (r.sent) { const again = await api('/api/me').catch(() => null); if (again?.signedIn) applyMe(again); } });
      window.addEventListener('online', () => { flushQueue(); void sync.drain(); }); // the browser's own event; no polling
      api('/api/feed').then((f) => { if (f?.ok) applyFeed(logic, f.posts, myHandle); }).catch(() => {});
      loadDms(); // M5.4
      // L613/L624 (N7): rooms opened from approved Fireside requests join the room list, for signed-in men only
      api('/api/rooms/community').then((r) => { if (r?.ok) { addCommunityRooms(r.rooms ?? []); logic.setState({}); } }).catch(() => {});
      // M5.1/M5.2: his notifications (server-composed lines) and how far he got in Learn
      api('/api/notifications').then((r) => { if (r?.ok) logic.setState({ x_notifs: (r.notifications ?? []).map((n) => ({ ...n, time: sinceLabel(n.createdAt) })) }); }).catch(() => {});
      api('/api/learn/progress').then((r) => { if (r?.ok && r.progress && Object.keys(r.progress).length) logic.setState({ lessonDone: { ...Object.fromEntries(Object.keys(logic.state.lessonDone ?? {}).map((k) => [k, 0])), ...r.progress } }); }).catch(() => {});
      if (me.role === 'expert') { loadExpertStatus(); api('/api/expert/oncall').then((r) => { if (r?.ok && r.onCall) logic.setState({ x_onCall: r.onCall, onCall: !!r.onCall.active }); }).catch(() => {}); }
      if (logic.state.screen === 'room') loadRoom(logic.state.roomId ?? 'father'); // deep link straight into a room
    };
    // no answer (no signal): numbers only, unless the hint says he was signed in here (L309: then his request is kept)
    api('/api/me').then(onMe, afterFailedCheck).catch(() => {}); // L309 review: a fault in onMe is not a failed check
  });

  const REASONS = {
    bad_handle: 'Use 3–24 letters, numbers or underscores — no spaces.',
    weak_passphrase: 'Make the passphrase at least 8 characters.',
    handle_taken: 'That handle is taken. Try another.',
    rate_limited: 'Too many tries from here. Give it a while.',
    unavailable: 'Accounts are down right now. The help button still works.'
  };

  async function submitJoin(e) {
    e.preventDefault();
    if (!join || busy) return;
    busy = true; error = '';
    try {
      const res = await api('/api/auth/signup', { handle: handle.trim(), passphrase, ...join.payload });
      if (res?.ok) {
        signedIn = true; sessionFailed = false; hinted = false; passphrase = ''; saved = false;
        if (myHandle && myHandle.toLowerCase() !== handle.trim().toLowerCase()) { sync.cancelAll(); refusedKinds.clear(); } // review: never another man's "Sent."
        myHandle = handle.trim(); // L309: his request can be kept as his from this page on, as after a fresh open
        hintWrite = rememberSignedIn(myHandle).catch(() => {});
        codes = res.recoveryCodes;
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

  function finishCodes() {
    const resume = join?.resume;
    codes = null; join = null;
    resume?.();
  }
</script>

<noscript>
  <!-- JS-off safety net (CLAUDE.md §2): the mock-up's buttons need JS; this link never does -->
  <a class="nojs-help" href="/help">I need help now</a>
</noscript>

<main class="phone" data-screen={v.screenId} data-host={codes ? 'codes' : join ? 'join' : ''} tabindex="-1" bind:this={shell} oninput={onPhoneInput}>
  <div class="sr-only" aria-live="polite" aria-atomic="true">{announce}</div>
  <!-- E1 (accessibility addendum v3.4, 23 Sep): the help route is the FIRST focusable element on
       every screen — one Tab, one switch activation, from anywhere. Invisible until it has focus
       (never display:none), then shown in the status-bar zone. A thumb user never sees it; the
       design's own Help tab and the HELP badge stay the visible routes. -->
  <!-- L77: tabindex="0" because Safari (WebKit) leaves LINKS out of the Tab order by default — its first Tab
       skipped this link and landed on a button (found by the cross-browser run). An explicit tabindex puts it
       first in every engine; it stays a plain link, so it works with JavaScript off. -->
  <a class="help-first" href="/help" data-sveltekit-reload tabindex="0">I need help now</a>
  {#if v.showJoinPill && !del}
    <!-- operator, 22 Sep: "add leave and join buttons for rooms". Leave is the design's own A18
         button; this is the join half, on the room itself, in the HELP badge idiom. -->
    <button class="join-pill" data-action="joinRoom" onclick={v.joinRoom} aria-label="Join this room">
      <span>{v.joinPillLabel}</span>
    </button>
  {/if}

  {#if v.screenId === 'rooms' && !del && !fsReq}
    <!-- L613 (N7): the request button, in the JOIN pill's idiom, top right of the rooms list -->
    <button class="join-pill" data-action="startFireside" onclick={openFiresideRequest} aria-label="Start a Fireside"><span>START ONE</span></button>
  {/if}

  {#if v.showHelpBadge || del}
    <!-- the design's own tab-bar HELP badge, for screens that lack any help route. The join/codes
         panels sit on A2b (a badge screen) and are only HIDDEN while he is on the help screen —
         recovery codes are never discarded by asking for help. -->
    <button class="help-badge" data-action="goHelp" onclick={() => { if (del === 'confirm' && !busy) closeDelete(); v.goHelp(); }} aria-label="Help — talk to someone now">
      <span>HELP</span>
    </button>
  {/if}

  {#if v.screenId === 'avatar'}
    <!-- L150: replaces the builder. Before <Phone> in the document, so it comes first in reading and tab order. -->
    <div class="panel describe" data-host-screen="describe">
      <div class="head row">
        <h1>Describe your avatar</h1>
        <button type="button" class="skip" data-action="goHome" onclick={v.goHome}>Skip</button>
      </div>
      <form onsubmit={findAvatar}>
        <label for="describe-text">What does he look like?</label>
        <textarea id="describe-text" rows="3" maxlength="300" bind:value={describeText} placeholder="Dreads and a beard, or grey hair and glasses"></textarea>
        <button type="submit" class="primary">Find my avatar</button>
      </form>
      <p class="note">Demo: these are pre-made pictures, not made for you yet. What you type stays on this phone.</p>
      {#if describeResult}
        <fieldset>
          <legend>{describeResult.matched ? 'Closest to what you said' : 'Nothing matched those words. Pick one anyway, or try other words.'}</legend>
          <div class="choices">
            {#each describeResult.picks as p (p.n)}
              <label class="choice" class:on={describeChoice === p.n}>
                <input type="radio" name="avatar" value={p.n} bind:group={describeChoice} aria-label={p.alt} />
                <img src={p.src} alt="" width="84" height="84" />
              </label>
            {/each}
          </div>
        </fieldset>
        <div class="foot"><button type="button" class="primary" onclick={chooseAvatar}>That's me</button></div>
      {/if}
    </div>
  {/if}

  <Phone {v} />

  <!-- O4 loop 2: the honest line for kept check-ins and consent moves; in the page before any text, never over HELP or A7 -->
  <p class="sync-status" class:shown={!!syncLine && !v.is?.help && !v.is?.crisis} data-host="sync-status" role="status" aria-live="polite">{!v.is?.help && !v.is?.crisis ? syncLine : ''}</p>
  {#if queuedNotice && !v.is?.help && !v.is?.crisis}
    <!-- G1: he always knows whether what he just chose reached us. #30: never on top of the numbers or A7; it waits until he leaves them -->
    <div class="panel" data-host-screen="queued">
      <div class="head" role="status"><h1>No connection</h1><p>{queuedNotice}</p></div>
      <div class="foot"><button class="primary" onclick={() => { queuedNotice = ''; }}>Sharp</button></div>
    </div>
  {/if}

  {#if privateLeft === 'signout' && !v.is?.help && !v.is?.crisis}
    <!-- L635: signed out, but the private stores could not be cleared. Never on top of the numbers: help stays one tap away -->
    <div class="panel" data-host-screen="signout-private-left">
      <div class="head" role="status"><h1>Signed out.</h1>{#each outNotes as n}<p>{n}</p>{/each}<p>{PRIVATE_LEFT_LINE}</p>{#if privateRetryLine}<p>{privateRetryLine}</p>{/if}</div>
      <div class="foot">
        <button class="primary" disabled={busy} data-action="clearPrivateNow" onclick={() => clearPrivateNow(() => { privateLeft = ''; leaveToStart(); })}>{busy ? 'One moment…' : 'Clear them now'}</button>
        <a class="ghost link" href="/" data-sveltekit-reload>Continue</a>
        <a class="ghost link" href="/help">Help — talk to someone now</a>
      </div>
    </div>
  {/if}

  <p class="sr-only" role="status" aria-live="polite" data-leaving>{leavingLine}</p>
  {#if leavingLine && !v.is?.help && !v.is?.crisis}<p class="leaving" aria-hidden="true">{leavingLine}</p>{/if}

  {#if helpFirst && !v.is?.help && !v.is?.crisis}
    <!-- L652–L655: a help request comes before a log-out. Never on top of the numbers; help stays one tap away -->
    <div class="panel" data-host-screen="logout-help-first" data-help-first={helpFirst}>
      <div class="head" role="status">
        <h1 tabindex="-1">{helpFirst === 'waiting' || helpFirst === 'trying' ? 'One moment.' : helpFirst === 'late' ? 'Help request sent.' : helpFirst === 'ask' ? 'Before you log out' : 'Not logged out.'}</h1>
        <p>{(({ waiting: HELP_FIRST_WAITING, trying: HELP_FIRST_TRYING, ask: HELP_FIRST_ASK, held: HELP_FIRST_HELD_KEPT, 'held-trying': HELP_FIRST_HELD_TRYING, unsure: HELP_FIRST_UNSURE, late: HELP_FIRST_LATE, stopped: HELP_FIRST_STOPPED, 'stopped-later': HELP_STOPPED_LATER })[helpFirst] ?? '').replace('{from}', heldSince ? ' from ' + heldSince : '')}</p>
      </div>
      <div class="foot">
        {#if helpFirst === 'ask'}
          <!-- L655 (operator, 30 Nov: "Ask him"): the phone cannot read its storage, so it cannot tell whether he asked -->
          <button class="primary" data-action="askedYes" onclick={() => { helpFirst = ''; logOut({ asked: 'yes' }); }}>Yes, I asked for help</button>
          <button class="ghost" data-action="askedNo" onclick={() => { helpFirst = ''; logOut({ asked: 'no' }); }}>No, log me out</button>
        {/if}
        {#if helpFirst === 'late'}<button class="primary" data-action="logOutNow" onclick={() => { helpFirst = ''; logOut(); }}>Log out now</button>{/if}
        {#if ['held', 'held-trying', 'unsure', 'stopped', 'stopped-later', 'late'].includes(helpFirst)}<button class={['held', 'held-trying', 'unsure'].includes(helpFirst) ? 'primary' : 'ghost'} onclick={() => { helpFirst = ''; }}>Stay logged in</button>{/if}
        <!-- L653/L655 (operator: "Add 'log out anyway'", 30 Nov "One more try first"): his way out on a shared phone; what it
             does is on the button itself -->
        {#if ['held', 'held-trying', 'unsure'].includes(helpFirst)}<button class="ghost" data-action="logOutAnyway" onclick={() => { helpFirst = ''; logOut({ anyway: true, asked: 'yes' }); }}>Try once more, then log out: if it still cannot be sent, it will not be</button>{/if}
        {#if helpFirst === 'stopped' || helpFirst === 'stopped-later'}<button class="ghost" data-action="logOutAnyway" onclick={() => { helpFirst = ''; logOut({ ackStopped: true }); }}>Log out</button>{/if}
        <a class="ghost link" href="/help">Help — talk to someone now</a><!-- in every state, waiting included: help is never behind a wait -->
      </div>
    </div>
  {/if}

  {#if privateLeft === 'out-notes' && !v.is?.help && !v.is?.crisis}
    <!-- L654/L655: logged out; what happened on the way is said before the page moves on -->
    <div class="panel" data-host-screen="signed-out-notes">
      <div class="head" role="status"><h1 tabindex="-1">Signed out.</h1>{#each outNotes as n}<p>{n}</p>{/each}</div>
      <div class="foot">
        <button class="primary" onclick={() => { privateLeft = ''; leaveToStart(); }}>Go to the start</button>
        <a class="ghost link" href="/help">Help — talk to someone now</a>
      </div>
    </div>
  {/if}

  {#if (privateLeft === 'failed' || privateLeft === 'failed-left') && !v.is?.help && !v.is?.crisis}
    <!-- L651 (gate 3): the sign-out call did not reach the server. Never "Signed out."; never on top of the numbers -->
    <div class="panel" data-host-screen="signout-failed">
      <div class="head" role="status"><h1 tabindex="-1">Not signed out yet.</h1><p>{signoutFail === 'no-answer' ? SIGNOUT_NO_ANSWER_LINE : SIGNOUT_REFUSED_LINE}</p><p>{privateLeft === 'failed-left' ? PRIVATE_LEFT_LINE : PRIVATE_CLEARED_LINE}</p>{#if signoutKept}<p data-help-kept>{HELP_STILL_KEPT_LINE}</p>{/if}</div>
      <div class="foot">
        <button class="primary" disabled={loggingOutShown} data-action="logOutAgain" onclick={() => logOut(lastLogOutOpts)}>{loggingOutShown ? 'One moment…' : 'Try again'}</button>
        <a class="ghost link" href="/help">Help — talk to someone now</a>
      </div>
    </div>
  {/if}

  {#if bookNotice}
    <!-- M3.6: the design ends A24 without a confirmation; this is the one line he gets -->
    <div class="panel" data-host-screen="booking">
      <div class="head" role="status"><h1>Session</h1><p>{bookNotice}</p></div>
      <div class="foot"><button class="primary" onclick={() => { bookNotice = ''; }}>Sharp</button></div>
    </div>
  {/if}

  {#if fsReq}
    <!-- L613 (N7): name → purpose → language → Send request → status. Staff decide and assign the moderator who holds it. -->
    <form class="panel" data-host-screen="fireside-request" onsubmit={sendFiresideRequest}>
      <div class="head">
        <h1>Start a Fireside</h1>
        <p>{copyOverrides.additions.fsReqLead.value}</p>
      </div>
      {#if !fsReq.sent}
        <label class="field">Name <input name="name" bind:value={fsReq.name} maxlength="40" required placeholder="New Dads, After the Loss" /></label>
        <label class="field">What it is for <input name="purpose" bind:value={fsReq.purpose} maxlength="300" required /></label>
        <label class="field">Language <input name="language" bind:value={fsReq.language} maxlength="20" required /></label>
        {#if fsReq.error}<p class="error" role="alert">{fsReq.error}</p>{/if}
      {:else}
        <p class="head" role="status">{copyOverrides.additions.fsReqSent.value}</p>
      {/if}
      {#if fsReq.mine.length}
        <ul class="requests" aria-label="Your requests">
          {#each fsReq.mine as q (q.name + q.status)}<li>{q.name} · {q.status === 'requested' ? 'waiting' : q.status === 'approved' ? 'approved: it is in the rooms list' : 'not this time'}{q.reason ? ' · ' + q.reason : ''}</li>{/each}
        </ul>
      {/if}
      <div class="foot">
        {#if !fsReq.sent}<button class="primary" disabled={busy}>{busy ? 'One moment…' : 'Send request'}</button>{/if}
        <button type="button" class="ghost" onclick={() => { fsReq = null; }}>{fsReq.sent ? 'Sharp' : 'Not now'}</button>
      </div>
    </form>
  {/if}

  {#if infoNotice}
    <!-- L607: a switch that is not a setting, or a saved one that needs a word -->
    <div class="panel" data-host-screen="info">
      <div class="head" role="status"><h1>{infoTitle}</h1><p>{infoNotice}</p></div>
      <div class="foot"><button class="primary" onclick={() => { infoNotice = ''; }}>Sharp</button></div>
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

  {#if rep || repDone || repDemo}
    <div class="panel" data-host-screen="report">
      {#if rep}
        <div class="head">
          <h1>Report this?</h1>
          <p>Room moderators see reports, not rooms.</p>
          <p class="more">Say what's wrong if you want to. Nothing you write here is shown to anyone but a moderator.</p>
        </div>
        <label class="field">Your words (optional)
          <input maxlength="300" bind:value={repReason} />
        </label>
        {#if notice}<p class="error" role="alert" tabindex="-1">{notice}</p>{/if}
        <div class="foot">
          <button class="primary" disabled={busy} onclick={sendReport}>{busy ? 'One moment…' : 'Send report'}</button>
          <button class="ghost" onclick={() => { rep = null; repReason = ''; notice = ''; }}>Cancel</button>
        </div>
      {:else if repDemo}
        <div class="head">
          <h1>This is demo content.</h1>
          <p>Nothing here was written by a real person, so there is nothing to report. On real posts this button reaches a moderator.</p>
        </div>
        <div class="foot"><button class="primary" onclick={() => { repDemo = false; }}>Sharp</button></div>
      {:else}
        <div class="head" role="status">
          <h1>Received.</h1>
          <p>Room moderators see reports, not rooms.</p>
        </div>
        <div class="foot"><button class="primary" onclick={() => { repDone = ''; }}>Sharp</button></div>
      {/if}
    </div>
  {/if}

  {#if del && !(v.is?.help || v.is?.crisis)}
    <!-- L651 (gate 3): no deletion panel is ever drawn over the numbers; its result waits until he leaves help (L638's rule) -->
    <div class="panel" data-host-screen="delete-{del}">
      {#if del === 'confirm'}
        <div class="head">
          <h1>Delete your data</h1>
          <p>{copyOverrides.additions.deleteHeadline.value}</p><!-- L402: the design said "Gone in 30 days", untrue for a kept help request (config/copy-overrides) -->
          <p class="more">You will be signed out now. Your handle, posts, check-ins and consent history are removed after the 30 days. Sign in again before then and you can cancel. After that it cannot be undone.</p>
          <p class="more">{WIPE_WARNING}</p>
          <!-- L402 (operator 8 Dec, "Honest lines, marked for review"): his own open help request is kept, unlinked, at the
               purge (rights.ts purgeClinical); the account itself is no longer held for it. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER⟧ ⟦CLINICIAN⟧ -->
          <p class="more" data-testid="delete-keeps-help">{copyOverrides.additions.deleteKeepsHelpIfSent.value}</p><!-- L402 gate 8 (#34): he may never have asked -->
        </div>
        {#if notice}<p class="error" role="alert" tabindex="-1">{notice}</p>{/if}
        <div class="foot">
          {#if delHeld === 'ask'}
            <!-- L655 (operator, 30 Nov: "Ask him") -->
            <button class="primary" disabled={busy} data-action="askedYes" onclick={() => confirmDelete({ asked: 'yes' })}>Yes, I asked for help</button>
            <button class="ghost" disabled={busy} data-action="askedNo" onclick={() => confirmDelete({ asked: 'no' })}>No, delete my data</button>
            <button class="ghost" disabled={busy} onclick={closeDelete}>Keep my account</button>
          {:else if delHeld}
            <!-- L655 (operator, 30 Nov: "No, deletion waits"): no "delete anyway"; he can delete once the request has gone -->
            <button class="primary" disabled={busy} onclick={closeDelete}>Keep my account</button>
            <a class="ghost link" href="/help">Help — talk to someone now</a>
          {:else}
            <button class="primary" disabled={busy} onclick={() => confirmDelete()}>{busy ? 'One moment…' : copyOverrides.additions.deleteButton.value}</button>
            <button class="ghost" disabled={busy} onclick={closeDelete}>Keep my account</button>
          {/if}
        </div>
      {:else if del === 'done-private-left'}
        <div class="head" role="status">
          <h1 tabindex="-1">Deletion started.</h1>
          <p>You're signed out and your data is set to be removed. {PRIVATE_LEFT_LINE}</p>
          {#if delHelpSent}<p>{HELP_SENT_BEFORE_DELETE}</p><p>{copyOverrides.additions.deleteKeepsHelp.value}</p>{:else if delAnon === 'sent'}<p data-testid="delete-anon">{HELP_SENT_ANON_DURING_DELETE}</p>{:else if delHelpStopped || delAnon === 'lost'}<p>{HELP_NOT_SENT_BEFORE_DELETE}</p>{/if}
          {#if privateRetryLine}<p>{privateRetryLine}</p>{/if}
        </div>
        <div class="foot">
          <button class="primary" disabled={busy} data-action="clearPrivateNow" onclick={() => clearPrivateNow(() => { del = 'done'; })}>{busy ? 'One moment…' : 'Clear them now'}</button>
          <a class="ghost link" href="/" data-sveltekit-reload>Back to the start</a>
          <a class="ghost link" href="/help">Help — talk to someone now</a>
        </div>
      {:else if del === 'done'}
        <div class="head" role="status">
          <h1 tabindex="-1">Done.</h1>
          <p>You're signed out and your data is set to be removed. The help page keeps working.</p>
          {#if delHelpSent}<p>{HELP_SENT_BEFORE_DELETE}</p><p>{copyOverrides.additions.deleteKeepsHelp.value}</p>{:else if delAnon === 'sent'}<p data-testid="delete-anon">{HELP_SENT_ANON_DURING_DELETE}</p>{:else if delHelpStopped || delAnon === 'lost'}<p>{HELP_NOT_SENT_BEFORE_DELETE}</p>{/if}
        </div>
        <div class="foot"><a class="primary link" href="/" data-sveltekit-reload>Back to the start</a></div>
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

  {#if ON_THE_FIRE.has(v.screenId)}
    <!-- L425 (WEBSITE_LOOK step 5): the website's StatusTag on every screen the inventory marks DEMO ONLY, so a demo
         screen is never mistaken for a live one (docs/plan/screen-inventory-2026-11-09.md) -->
    <div class="status-tag" role="note" title="Still cooking. Not live yet."><b>On the fire</b><span class="sr-only"> Still cooking. Not live yet.</span></div>
  {:else if !NO_DEMO_CONTENT.has(v.screenId)}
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
  /* O4 loop 2: one honest line for kept writes; empty and borderless until it has something to say */
  .sync-status { position: absolute; left: 16px; right: 16px; bottom: 88px; z-index: 1; margin: 0; pointer-events: none; }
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
  .describe form { display: flex; flex-direction: column; gap: 10px; }
  .describe label[for] { font-weight: 600; font-size: 15px; }
  .describe textarea { width: 100%; padding: 12px; font: inherit; font-size: 16px; border-radius: 12px; border: 2px solid var(--line); background: var(--wash); color: var(--ink); resize: vertical; box-sizing: border-box; }
  .describe .note { margin: 0; font-size: 14px; color: var(--muted); border: 1px dashed var(--line); border-radius: 10px; padding: 8px 10px; }
  .describe fieldset { border: 0; padding: 0; margin: 0; }
  .describe legend { font-weight: 600; font-size: 15px; padding: 0 0 10px; }
  .row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
  .skip { min-height: 48px; min-width: 48px; border: 0; background: transparent; color: var(--muted); font: inherit; font-weight: 600; cursor: pointer; }
  .choices { display: flex; gap: 12px; justify-content: space-between; }
  .choice { position: relative; display: block; border-radius: 50%; padding: 4px; border: 3px solid transparent; cursor: pointer; }
  .choice.on { border-color: var(--accent); }
  .choice input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .choice:focus-within { outline: 3px solid var(--ink); outline-offset: 2px; }
  .choice img { display: block; width: 84px; height: 84px; border-radius: 50%; }
  .head h1 {
    font-size: 30px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.02em;
    margin: 0 0 8px;
  }
  .head p {
    font-size: 16px;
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
    min-height: 54px;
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
  .leaving { position: absolute; left: 16px; right: 16px; bottom: 88px; z-index: 3; margin: 0; padding: 8px 12px; border: 1px solid var(--ink); border-radius: 8px; background: var(--white); color: var(--ink); font-size: 14px; }
  .more { margin-top: 10px !important; font-size: 14px !important; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .ghost {
    min-height: 48px; /* L654: a long label ("Log out anyway: my help request will not be sent") wraps, never clipped */
    padding: 8px 14px;
    line-height: 1.3;
    border: 1.5px solid var(--ink);
    border-radius: 14px;
    background: transparent;
    color: var(--ink);
    font-size: 16px;
    font-weight: 500;
    font-family: inherit;
    cursor: pointer;
  }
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
  /* L621: the Fireside request status list reads in the page's font (it borrowed the recovery codes' monospace) */
  .requests { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .requests li { font-size: 15px; padding: 12px; border-radius: 12px; background: var(--paper); overflow-wrap: anywhere; }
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
