<script>
  import { play } from '$lib/look/sound.svelte.js'; // U7: the send tone plays only once the server has taken the message
  // Host for the converted mock-up: instantiates the mock-up's own logic class and feeds
  // its view-model to the transpiled markup. Backend wiring is layered on in wire.js —
  // the generated files are never edited. The host also owns the ONE step the mock-up
  // has no screen for: choosing a handle + passphrase and being shown the recovery codes
  // (Gate 0.4). Its copy is new → ⟦COPY-UNREVIEWED⟧ in the ledger.
  import { onMount } from 'svelte';
  import { Component, INDEX } from './mockup/logic.js';
  import Phone from './mockup/Phone.svelte';
  import { wire, applyFeed, putBack, addCommunityRooms } from './mockup-runtime/wire.js';
  import { SEARCH_HIDDEN_ROOMS } from './mockup-runtime/search.js';
  import { roomsNeverNamed } from '../../config/notifications.v0.json';
  import { matchAvatars, presetSrc, stockAvatar, PRESET_KEY } from './avatar-describe.js';
  import Icon from '$lib/look/Icon.svelte';
  import copyOverrides from '../../config/copy-overrides.v0.json';
  import { enqueue, flush, removeWhere, wipe as wipeQueue, rememberSignedIn, forgetSignedIn, signedInHint, keptByPath } from './offline-queue.js';
  import { createSyncManager } from './sync-manager.js';
  import { wipeAllPrivate } from './private-wipe.js';
  import { createHelpRequester } from './help-request.js';
  import { classifyAnswer } from './server-answer.js';
  import { newClientRef } from './client-ref.js';

  let { startScreen = 'landing', startOverlay = '', dmUnlocked = true, rallyTiming = 'tiered', startMan = '' } = $props();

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
  /** @type {null | 'confirm' | 'done' | 'signin'} */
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
  let rep = $state(null);
  let repReason = $state('');
  let repDone = $state(''), repWaits = $state(false);
  let repDemo = $state(false);
  async function sendReport() {
    if (!rep) return;
    busy = true; notice = '';
    try {
      const r = await (await import('./report-client')).fileReport(fetch, rep.kind, rep.ref, rep.roomId ?? null, repReason.trim() || null, myHandle);
      if (r.state === 'sent' || r.state === 'waits') { repDone = r.line; repWaits = r.state === 'waits'; rep = null; repReason = ''; }
      else notice = r.line;
    } catch { notice = 'Could not reach us. Try again — the help page still works.'; }
    finally { busy = false; }
  }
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
    if (!r || r.state === 'unkept') { if (signedIn) return sendPost(post); queuedNotice = NOT_SENT_LINE; return false; }
    const why = r.message ?? (r.reason === 'signed_out' ? 'Not posted. You are signed out. Your words are still here. Sign in and try again.' : r.reason === 'gone' ? 'Not posted from this page. Your words are still here. If you share them again, they are posted once.' : 'Not posted. Your words are still here. Try again in a moment.');
    if (r.state === 'refused') { if (r.reason === 'gone') lostPosts.set(key, ref); queuedNotice = why; return false; }
    await m?.showWaiting(logic, r.state === 'done' ? undefined : id).catch(() => {}); // others in the line may have gone with it
    if (r.state === 'done') return r.id || true;
    queuedNotice = r.state === 'waits' ? QUEUED_LINE : r.reason === 'signed_out' ? 'Not posted yet. You are signed out. This post is kept on this phone and goes when you sign in again.' : why;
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
      if (answered && path === '/api/crisis/tickets') helpRequester.settledByQueue(body?.clientRef, outcome === 'sent');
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
    setState: (st) => logic.setState({ x_ticket: st }),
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
    whenSessionKnown: whenKnown,
    // L309: the check failed (no signal) and the hint says someone was signed in on this phone
    hintedOffline: () => !signedIn && hinted, loadOlder, loadFeed: async () => {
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
      try {
        const r = await api('/api/expert/bookings');
        const list = /** @type {{ memberHandle: string, status: string, startsAt: string | null }[]} */ (r?.ok ? r.bookings : []);
        const now = Date.now();
        const next = list.filter((b) => b.status === 'confirmed' && b.startsAt && Date.parse(b.startsAt) > now - 3600_000).sort((a, b) => Date.parse(a.startsAt ?? '') - Date.parse(b.startsAt ?? ''))[0] ?? list[0];
        if (!next) { infoTitle = 'Session'; infoNotice = copyOverrides.additions.sessionNone.value; return; }
        const box = await api('/api/dm');
        const thread = (box?.ok ? box.threads : []).find((/** @type {{ handle: string }} */ t) => t.handle.toLowerCase() === next.memberHandle.toLowerCase());
        if (!thread) { infoTitle = 'Session'; infoNotice = copyOverrides.additions.sessionNotYet.value.replace('{handle}', next.memberHandle); return; }
        location.assign('/messages/' + thread.id);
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
    requestRally: (postId, on) => { if (!signedIn) { del = 'signin'; return; } api('/api/rally/' + encodeURIComponent(postId), { on }).catch(() => {}); },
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
    saveCheckin: (moodId) => { saveOrQueue('/api/checkin', { moodId, clientRef: newClientRef() }); },
    checkinNotSent: () => { if (sessionFailed) queuedNotice = NOT_SENT_LINE; }, // N7 keeps the tap itself
    consentNotSent: () => { if (sessionFailed) queuedNotice = NOT_SENT_LINE; }, // L165: a consent move is never lost silently
    // L302: a post, a lesson step or the avatar, the same; once per page, so it never covers every tap (review, 10 Nov)
    choiceNotSent: (always = false) => { if (sessionFailed && (always || !choiceNoticeShown)) { choiceNoticeShown = true; queuedNotice = NOT_SENT_LINE; } },
    downloadData: async () => {
      await new Promise((ok) => whenKnown(() => ok(null)));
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
    requestDelete: () => whenKnown(() => { del = signedIn ? 'confirm' : 'signin'; }),
    needSignIn: () => { del = 'signin'; },
    // M6: a visible button on every post/message/profile/thread files a report; never a gesture
    report: (target) => { if (!signedIn) { del = 'signin'; return; } notice = ''; repDone = ''; repDemo = false; rep = target; },
    reportDemo: () => { repDemo = true; repDone = ''; },
    // A7: a Tier-1 ticket alongside the numbers (never instead of them); best-effort, timed out, silent on failure
    // L93 (F-009 A+B): the numbers are already on screen; the request is kept encrypted on the phone and retried on a
    // bounded schedule with one ref, and the line under the numbers says where it is. Only "not_safe" reaches here.
    raiseTicket: (_hint, opts) => { helpRequester.start(opts); }, // L133: opts.askedNow — he said Yes in the moment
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
    logOut: async () => {
      await api('/api/auth/signout', {}).catch(() => {});
      await wipeDevice({ keepCrisisCard: true });
      window.location.href = '/';
    }
  });
  // svelte-ignore state_referenced_locally
  if (startMan) logic.state.memberId = 'u:' + startMan;

  // Device storage policy (Gate 0.5, approved): log-out wipes everything user-linked but KEEPS
  // the crisis card + app shell (they hold no personal data); account deletion wipes the lot.
  async function wipeDevice({ keepCrisisCard }) {
    helpRequester.cancel(); // L93: sign-out and deletion stop any help request still being retried
    sync.cancelAll(); // O4: and every kept write's timers and lines
    refusedKinds.clear();
    try { localStorage.clear(); sessionStorage.clear(); } catch { /* storage may be blocked */ }
    await hintWrite; // L309 review: a hint still being written must land before the wipe, not after it
    await wipeQueue(); // G1: unsent consent changes and check-ins, and their key, go too
    // K4: his encrypted journal and goals go now too, not only the next time a store is opened (the marker cleared above
    // stays the backstop). A store another tab holds open is waited for 3 s at most, so log-out can never hang on it.
    await Promise.race([wipeAllPrivate(), new Promise((r) => setTimeout(r, 3000))]);
    if (keepCrisisCard || !('caches' in window)) return;
    for (const k of await caches.keys()) await caches.delete(k);
    for (const r of await navigator.serviceWorker?.getRegistrations?.() ?? []) await r.unregister();
  }

  async function confirmDelete() {
    busy = true;
    try {
      const res = await api('/api/me/delete', { confirm: 'DELETE' });
      if (res?.ok) { signedIn = false; sessionFailed = false; await wipeDevice({ keepCrisisCard: false }); del = 'done'; }
      else notice = 'That did not work. Try again.';
    } catch { notice = 'Could not reach us. Try again — the help page still works.'; }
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
    addEventListener('mcsa:posted', went);
    return () => removeEventListener('mcsa:posted', went);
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
  let again = () => {}; // asks who he is once more (set at start-up)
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
    const cleared = removeWhere((/** @type {string} */ p, /** @type {{ purpose?: string } | undefined} */ b) => p === '/api/consent' && b?.purpose === purpose).catch(() => {});
    consentCleared = Promise.all([consentCleared, cleared]).then(() => {});
    // return the write so the feelings card can re-read AFTER the move lands (online: the POST; offline: the queue), never
    // before — otherwise the GET beats the POST and the card shows the pre-change state for the rest of the session.
    return cleared.then(() => saveOrQueue('/api/consent', { purpose, granted }));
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

  // K6: a form whose send needs this code is disabled until it runs. Before that a tap is the browser's own form send:
  // the page reloads and what he typed is lost with no message (a slow phone; the same defect as the journal, K5).
  let mounted = $state(false);
  onMount(() => { mounted = true; });

  onMount(() => {
    // L311: once, and only when the phone is idle (no deadline: a phone that is never idle is never made to do it); a
    // browser without requestIdleCallback (Safari) waits 2 s instead. Never on the critical path. A tap that lands while
    // it runs waits for it once (a tap to the numbers then reuses its work, so it is never slower than before L311).
    const ric = /** @type {any} */ (window).requestIdleCallback;
    if (typeof ric === 'function') ric(() => warmHelpText());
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
    // A22: verified experts are public information (handle, profession, languages) — loaded for everyone
    api('/api/experts').then((r) => { if (r?.ok) logic.setState({ x_experts: r.experts ?? [] }); }).catch(() => {});
    // L309 (operator, 10 Nov): the check FAILED (no signal, a timeout, an error body) — not a real "signed out". Is
    // someone known on this phone? The hint read is bounded, and the numbers never wait for it (they are already up).
    const afterFailedCheck = async () => {
      sessionFailed = true;
      hinted = !signedIn && await Promise.race([signedInHint(), new Promise((r) => setTimeout(() => r(false), 1500))]).catch(() => false);
      markSessionKnown();
      if (hinted) { logic.setState({ x_feed: 'failed' }); void showKept(); his = import('./post-store').then((m) => m.open(fetch, logic, '', quietRoom).then(() => m)).catch(() => null); } // re-render: HELP's "I'm not safe" may now show
      window.addEventListener('online', recheck, { once: true }); // ask again when signal returns (the browser's own event; no polling)
    };
    again = recheck;
    let rechecking = false;
    function recheck() {
      if (signedIn || rechecking) return;
      rechecking = true;
      api('/api/me').then(onMe, afterFailedCheck).catch(() => {}).finally(() => { rechecking = false; }); // a fault in onMe is not a failed check
    }
    const onMe = (/** @type {any} */ me) => { // /api/me's answer, as untyped as `api()` returns it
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
        import('./message-store').then((m) => m.onlyFor(null)).catch(() => {});
        markSessionKnown();
        import('./post-store').then((m) => m.signedOut(logic)).catch(() => {}); // F31, F32: what his phone kept is not for whoever is here now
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
      if (!myHandle) logic.setState({ posts: logic.state.posts.filter((/** @type {any} */ p) => !p.kept) }); // F31: his real ones come now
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
      loadHis();
      if (me.deletionRequestedAt) import('./app-notice').then((m) => m.tell('leaving')).catch(() => {}); // F34: he asked for deletion, and is back
      if (me.role === 'expert') { loadExpertStatus(); api('/api/expert/oncall').then((r) => { if (r?.ok && r.onCall) logic.setState({ x_onCall: r.onCall, onCall: !!r.onCall.active }); }).catch(() => {}); }
      if (logic.state.screen === 'room') loadRoom(logic.state.roomId ?? 'father'); // deep link straight into a room
      if (logic.state.screen === 'dms' || logic.state.screen === 'dm') { location.replace('/messages'); return; } // F17: an old link to the inbox
      if (logic.state.screen === 'saved') void loadSaved(); // U9: deep link straight into A17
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
    if (!held) { held = true; history.replaceState(history.state, '', '/'); hold(); }
    try {
      const res = await api('/api/auth/signup', { handle: handle.trim(), passphrase, ...join.payload });
      if (res?.ok) {
        signedIn = true; sessionFailed = false; hinted = false; passphrase = ''; saved = false;
        if (myHandle && myHandle.toLowerCase() !== handle.trim().toLowerCase()) { sync.cancelAll(); refusedKinds.clear(); } // review: never another man's "Sent."
        myHandle = handle.trim(); // L309: his request can be kept as his from this page on, as after a fresh open
        hintWrite = rememberSignedIn(myHandle).catch(() => {});
        codes = res.recoveryCodes;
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
    consents: SWITCHES.map((p, i) => (p in (me.consents ?? {}) ? Boolean(me.consents[p]) : logic.state.consents[i])),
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

<!-- while his recovery codes show: Back keeps them, and any other way out asks first (never on the way to Help) -->
<svelte:window
  onpopstate={() => { if (codes || (join && busy)) hold(); else held = false; }}
  onclickcapture={(e) => { taps += 1; if (e.target instanceof Element && e.target.closest('a[href^="/help"]')) { toHelp = true; if (!signedIn || codes) quiet(true); } }}
  onbeforeunload={(e) => { if (codes && !toHelp) e.preventDefault(); }}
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
  {#if v.showJoinPill && !del}
    <!-- operator, 22 Sep: "add leave and join buttons for rooms". Leave is the design's own A18
         button; this is the join half, on the room itself, in the HELP badge idiom. -->
    <button class="join-pill" data-action="joinRoom" onclick={v.joinRoom} aria-label="Join this room">
      <span>{v.joinPillLabel}</span>
    </button>
  {/if}


  {#if v.showHelpBadge || del}
    <!-- the design's own tab-bar HELP badge, for screens that lack any help route. The join/codes
         panels sit on A2b (a badge screen) and are only HIDDEN while he is on the help screen —
         recovery codes are never discarded by asking for help. -->
    <button class="help-badge" data-action="goHelp" onclick={() => { del = null; v.goHelp(); }} aria-label="Help — talk to someone now">
      <span>HELP</span>
    </button>
  {/if}

  {#if v.screenId === 'avatar'}
    <!-- L150: replaces the builder. Before <Phone> in the document, so it comes first in reading and tab order. -->
    <!-- U5: this one host panel takes the website look (lk: its tokens and type); the other host panels are unchanged -->
    <div class="panel describe lk" data-host-screen="describe">
      <div class="head row">
        <h1>Describe your avatar</h1>
        <button type="button" class="skip" data-action="goHome" onclick={v.goHome}>Skip</button>
      </div>
      <form onsubmit={findAvatar}>
        <label for="describe-text">What does he look like?</label>
        <textarea id="describe-text" rows="3" maxlength="300" bind:value={describeText} placeholder="Dreads and a beard, or grey hair and glasses"></textarea>
        <button type="submit" class="primary" disabled={!mounted}>Find my avatar</button>
      </form>
      <p class="note"><span class="note-i" aria-hidden="true"><Icon name="info" size={18} /></span><span>Demo: these are pre-made pictures, not made for you yet. What you type stays on this phone.</span></p>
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
      <div class="head" role="status"><h1>{queuedNotice.match(/^Not (posted|joined|taken back)/)?.[0] ?? "No connection"}</h1><p>{queuedNotice}</p></div>
      <div class="foot">
        {#if queuedNotice.includes('paused')}<a class="secondary" href="/firesides/timeout" target="_blank" rel="noopener">See why</a><a class="secondary" href="/help" data-sveltekit-reload>Help</a>{/if}
        <button class="primary" onclick={() => { queuedNotice = ''; }}>Sharp</button></div>
    </div>
  {/if}

  {#if bookNotice}
    <!-- M3.6: the design ends A24 without a confirmation; this is the one line he gets -->
    <div class="panel" data-host-screen="booking">
      <div class="head" role="status"><h1>Session</h1><p>{bookNotice}</p></div>
      <div class="foot"><button class="primary" onclick={() => { bookNotice = ''; }}>Sharp</button></div>
    </div>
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
        {#if notice}<p class="error" role="alert">{notice}</p>{/if}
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
          <h1>{repWaits ? 'Kept on this phone.' : 'Received.'}</h1>
          <p>{repDone}</p>
        </div>
        <div class="foot"><button class="primary" onclick={() => { repDone = ''; }}>Sharp</button></div>
      {/if}
    </div>
  {/if}

  {#if del}
    <div class="panel" data-host-screen="delete-{del}">
      {#if del === 'confirm'}
        <div class="head">
          <h1>Delete your data</h1>
          <p>Gone in 30 days. Help page still works after.</p>
          <p class="more">You will be signed out now. Your handle, posts, check-ins and consent history are removed after the 30 days. What is only on this phone, like your journal and goals, goes now for good. Sign in again before then and you can cancel. After that it cannot be undone.</p>
        </div>
        {#if notice}<p class="error" role="alert">{notice}</p>{/if}
        <div class="foot">
          <button class="primary" disabled={busy} onclick={confirmDelete}>{busy ? 'One moment…' : 'Delete everything'}</button>
          <button class="ghost" onclick={() => { del = null; notice = ''; }}>Keep my account</button>
        </div>
      {:else if del === 'done'}
        <div class="head">
          <h1>Done.</h1>
          <p>You're signed out and your data is set to be removed. The help page keeps working.</p>
        </div>
        <div class="foot"><a class="primary link" href="/goodbye" data-sveltekit-reload>Go on</a></div>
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

  {#if feelings}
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
  .describe textarea { width: 100%; padding: 12px; font: inherit; font-size: 16px; border-radius: 12px; border: 2px solid var(--line); background: var(--wash); color: var(--ink); resize: vertical; box-sizing: border-box; }
  /* U5: the demo line is information, not a warning: a quiet line with an info mark, no dashed box (words unchanged) */
  .describe .note { margin: 0; display: flex; gap: 10px; align-items: flex-start; font-size: calc(14px * var(--lk-a)); line-height: 1.5; color: var(--t-muted); }
  .describe .note-i { flex: none; margin-top: 2px; color: var(--w-ember-text); }
  .describe .head h1 { font: 500 calc(38px * var(--lk-a)) / 1 var(--lk-display); letter-spacing: -0.01em; font-synthesis: none; }
  .describe label[for] { font: 600 calc(13.5px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; color: var(--t-text); }
  .describe textarea { padding: 12px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-text); font-size: calc(16px * var(--lk-a)); }
  .describe textarea:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 1px; }
  .describe legend { padding: 0 0 10px; font: 600 calc(15px * var(--lk-a)) / 1.4 "DM Sans", system-ui, sans-serif; color: var(--t-text); } /* a sentence when nothing matched: never all-caps */
  .describe .choice.on { border-color: var(--w-ember); }
  .describe .skip { color: var(--t-muted); }
  .describe { gap: calc(24px * var(--lk-a)); padding-top: 66px; background: var(--t-page); } /* the page tone every look screen uses */
  .describe .head { margin-bottom: 4px; }
  .describe form { gap: 12px; }
  .describe textarea { min-height: 96px; }
  /* the look's primary button (as .lk-page .primary in look.css), for this panel's two buttons */
  .describe .primary { min-height: 54px; width: 100%; display: flex; align-items: center; justify-content: center; border: 0; border-radius: var(--lk-radius-btn); background: var(--w-ember); color: var(--w-on-ember); font: 700 calc(12.5px * var(--lk-a)) / 1 var(--lk-label); letter-spacing: 0.12em; text-transform: uppercase; cursor: pointer; }
  .describe .primary:focus-visible { outline: 3px solid var(--w-glow); outline-offset: 2px; }
  .describe fieldset { border: 0; padding: 0; margin: 0; }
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
