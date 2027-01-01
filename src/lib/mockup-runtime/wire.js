/**
 * wire.js — where the mock-up meets the real backend.
 *
 * The generated logic (src/lib/mockup/logic.js) is the design's demo behaviour, verbatim.
 * Real behaviour is layered on here by wrapping renderVals() and intercepting navigation,
 * one flow at a time, in CLAUDE.md §8 priority order. Anything not yet wired keeps the
 * mock-up's demo behaviour and stays labelled as demo data.
 *
 * The help path (A7 → A8) stays data-free: Data-Lifecycle type 6 — the help button "needs no
 * data collection at all" — so tapping through to the numbers creates no ticket, no record, no
 * request. ONE exception, decided by the operator on 23 Sep: "I'm not safe right now" ALSO raises a
 * Tier-1 ticket to the on-call experts for a signed-in man whose Crisis-features consent is on —
 * numbers first, ticket alongside, never instead. Signed out or unconsented: nothing changes.
 *
 * Wired so far:
 *   - screenId on the view-model (tests, deep links)
 *   - showHelpBadge: the seven screens with no help route of their own (L12/L13)
 *   - ONBOARDING (M2, L14): A2b → host handle/passphrase step → account + consent records
 *     → recovery codes → A3; leaving A3 saves the avatar recipe
 *   - GBV addendum (L16, operator answers of 22 Sep):
 *       · the "Better Man Journey" room, added THROUGH the mock-up's own ROOMS list, so
 *         A10/A11/A18 and the composer's room picker show it with no new screen
 *       · its demo threads + an honest empty "pinned resources" slot
 *       · sticker categories restricted for posts from that room
 *       · the composer's routing card: GBV wording → plain GBV copy that does NOT claim
 *         "Nobody was notified" (a human-review item IS created server-side)
 *       · the operator-approved GBV row on the in-app help screen (A8)
 *       · composer "share" also saves the post for real when he is signed in
 *   - CHECK-IN + PRIVACY CENTRE (L17): a mood tap is saved (field-encrypted, consent-gated);
 *     the four S2 switches record a grant/withdrawal each time they move; the design's
 *     handler-less "Download your data", "Delete your data" and "Log out" buttons get real
 *     handlers through the converter's action seams.
 *   - FEED + ROOMS (L18): real posts from the server sit above the design's seeded (demo)
 *     posts in A4; a room shows its real posts after the design's thread; the room's
 *     handler-less message box sends for real (converter INPUT SEAM). Reactions and
 *     stickers on real posts are still the mock-up's local demo behaviour.
 *   - REACTIONS + MEMBERSHIP (L19): Respect / Solidarity on REAL posts are saved (counted,
 *     one per man, no downvote — NODE A9). Room membership is explicit (operator, 22 Sep):
 *     the design's own "Leave this room" button in A18 now works and reads "Join this room"
 *     for a non-member; the host adds a JOIN pill on the room screen. Opening a room no
 *     longer joins it; posting in it still does.
 *   - FIVE LANGUAGES (L21, operator language addendum v1.3): the switcher lists English,
 *     isiZulu, isiXhosa, Setswana, Afrikaans. Words come only from the mock-up or from
 *     config/i18n/supplied/. A language with any missing string shows English for that
 *     string AND is visibly marked incomplete in its pill — never a silent fallback.
 *   - M6 REPORT CONTROL (L33): a visible Report button on every post/message/profile/thread.
 *   - A7 "I'm not safe right now" (operator, 23 Sep): numbers first, a consented Tier-1 ticket alongside.
 *   - EXPERTS (M3, L40–L42): the professional path creates the account at E1 → E2; E2's rows open a
 *     real file picker; E3 follows the real status; A22/A23 show REAL verified experts (never a name
 *     or registration); A24's confirm (converter BOOK seam) asks the expert for a session; E4's
 *     on-call switch is the server's.
 *   - NOTIFICATIONS + LEARN (M5, L43): A26 shows his real server-composed lines; a completed Learn
 *     step is saved and restored.
 */

/** A2b / S2 switch order → consent purpose (must match src/lib/server/consent-wording.ts). */
const SWITCH_PURPOSES = ['app_experience', 'crisis_features', 'research', 'messages'];
import { stockAvatar } from '../avatar-describe.js';
import { ROOMS, PEOPLE, LANG } from '../mockup/logic.js';
import { LOCALES, STRINGS, INCOMPLETE, INCOMPLETE_SUFFIX, A11Y_KEYS } from '../generated/i18n';
import copyDefaults from '../mockup/copy-defaults.json';
import { room as gbvRoom, routingCard as gbvCard, demoThreads, helpFirstCard } from '../../../config/gbv.v0.json'; // L1090: by name, never the whole file
import copyOverrides from '../../../config/copy-overrides.v0.json';
import { categories } from '../../../config/lexicon.v2.json';
import { checkinEscalates } from '../../../config/triage.v0.json';
import { presortWith, termsIn } from '../lexicon.js';
import { WAITING } from '../help-request.js';
import { tapNow, waitedSince } from '../press-answer.js';
import { extraCrisisLines, labelOverrides, withdrawnLines } from '../generated/crisis-lines';
import { mergeCrisisLines, dropWithdrawnNumbers } from '../crisis-merge.js';
import { searchResults, SEARCH_HIDDEN_ROOMS, PAGE } from './search.js';
import { expertFilters } from './expert-filters.js';
import { roomsNeverNamed } from '../../../config/notifications.v0.json';

/** Screens with no Help tab, no help control and no Back in the design itself. */
const NEEDS_HELP_BADGE = new Set(['role', 'consent', 'avatar', 'pro3', 'expert', 'health', 'mod']);

const GBV_ROOM = gbvRoom.id;
/** L618 (safety review of L616): read an own property only; a handle may be "constructor" or "__proto__" */
const own = (/** @type {any} */ o, /** @type {string} */ k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
/** L606: the design's PEOPLE table, indexed by any key (real men are added as 'u:<handle>') */
const PEOPLE_BY = /** @type {Record<string, { name: string, av: string, mood: string }>} */ (/** @type {unknown} */ (PEOPLE));

// Add the room through the design's own data — once per process (SSR shares the module).
if (!ROOMS.some((r) => r.id === GBV_ROOM)) {
  ROOMS.push({ id: GBV_ROOM, name: gbvRoom.name, desc: gbvRoom.desc, avs: [PEOPLE.sipho.av, PEOPLE.zakes.av, PEOPLE.thabo.av] });
}

const DEMO_MSGS = demoThreads.threads.flatMap((t) => t.messages);

// Register every locale in the design's own LANG table (once per process). A missing string
// takes the ENGLISH value — and the language is then listed in INCOMPLETE, which the pill shows.
for (const { id } of LOCALES) {
  // `display` = the words, plus the unreviewed marker on crisis strings no native speaker has checked
  const known = Object.fromEntries(Object.entries(STRINGS[id] ?? {}).map(([k, s]) => [k, s.display]));
  LANG[id] = { ...LANG.EN, ...known };
}

/** The design's OWN pill styles (selected / not), borrowed by rendering once with English selected. */
function pillStyles(logic) {
  const probe = Object.getPrototypeOf(logic).renderVals.call({
    state: { ...logic.state, lang: 'EN' }, props: logic.props, go() {}, back() {}, setState() {}
  });
  const pick = (l) => ({ bg: l.bg, fg: l.fg, border: l.border });
  return { on: pick(probe.langs.find((l) => l.label === 'EN')), off: pick(probe.langs.find((l) => l.label !== 'EN')) };
}

/** "now", "5m", "3h", "2d" — the mock-up's own time style */
function shortAgo(iso, now = Date.now()) {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (m < 1) return 'now';
  if (m < 60) return m + 'm';
  if (m < 60 * 24) return Math.round(m / 60) + 'h';
  return Math.round(m / (60 * 24)) + 'd';
}


/** The design's OWN unread dot colour (A26), borrowed by rendering its demo list unread — no colour is typed here. */
function notifDot(logic) {
  const probe = Object.getPrototypeOf(logic).renderVals.call({
    state: { ...logic.state, notifFilter: 'All', readAll: false }, props: logic.props, go() {}, back() {}, setState() {}
  });
  return (probe.notifs ?? []).find((n) => n.dot && n.dot !== 'transparent')?.dot ?? 'transparent';
}

/** L611: the design's OWN booking-time styles (picked / free / off), borrowed by rendering A24 with the first time picked. */
function bookTimeStyles(/** @type {any} */ logic) {
  const probe = Object.getPrototypeOf(logic).renderVals.call({ state: { ...logic.state, screen: 'book', bookTime: 0 }, props: logic.props, go() {}, back() {}, setState() {} });
  const pick = (/** @type {any} */ t) => ({ bg: t.bg, fg: t.fg, border: t.border });
  return { on: pick(probe.bookTimes[0]), free: pick(probe.bookTimes[1]), off: pick(probe.bookTimes[2]) };
}

/** The design's OWN bubble styles, borrowed by rendering its Fatherhood room — no colour is typed here. */
function bubbleStyles(logic) {
  const probe = Object.getPrototypeOf(logic).renderVals.call({
    state: { ...logic.state, roomId: 'father' }, props: logic.props, go() {}, back() {}, setState() {}
  });
  const pick = (m) => ({ dir: m.dir, align: m.align, bg: m.bg, fg: m.fg });
  return {
    mine: pick(probe.room.msgs.find((m) => m.align === 'right') ?? probe.room.msgs[0]),
    other: pick(probe.room.msgs.find((m) => m.align === 'left') ?? probe.room.msgs[0])
  };
}

/** L604 (W5, 7 Nov "don't ask twice"): his language is kept on THIS phone only (never sent), wiped at log-out with the rest. */
const LANG_KEY = 'mcsa.lang';
function keepLang(/** @type {string} */ id) { try { globalThis.localStorage?.setItem(LANG_KEY, id); } catch { /* storage may be blocked */ } }
function keptLang() { try { const x = globalThis.localStorage?.getItem(LANG_KEY); return LOCALES.some((l) => l.id === x) ? x : null; } catch { return null; } }

/**
 * @param {any} logic an instance of the mock-up's Component
 * @param {{ signedIn: () => boolean,
 *           requestJoin: (payload: {role: string, acks: boolean[], consents: boolean[]}, resume: () => void) => void,
 *           saveAvatar: (recipe: Record<string, number>) => void,
 *           takeBack: (row: number, id: string) => void, savePost: (post: {roomId: string, body: string, rally?: boolean, visibility?: string, repliesClosed?: boolean}, id?: number, said?: object) => void, loadOlder: () => void,
 *           saveConsent: (purpose: string, granted: boolean) => void, consentNotSent: () => void, choiceNotSent: (always?: boolean) => void,
 *           saveCheckin: (moodId: string) => void, checkinNotSent: () => void,
 *           downloadData: () => void, requestDelete: () => void, logOut: () => void,
 *           openRoom: (roomId: string) => void, needSignIn: () => void,
 *           setMembership: (roomId: string, member: boolean) => void,
 *           react: (postId: string, kind: 'respect' | 'solidarity', on: boolean) => void,
 *           loadSaved: () => void, setSaved: (postId: string, on: boolean) => void,
 *           report: (target: {kind: string, ref: string, roomId: string | null}) => void, reportDemo: () => void,
 *           raiseTicket: (hint: string, opts?: { askedNow?: boolean, notHim?: boolean, at?: number }) => void, tryAgain?: (nameless?: boolean, at?: number) => boolean, knownOut?: () => boolean, checkAgain?: (tap: import('../press-answer.js').Tap) => void, named?: () => string, unanswered?: () => boolean,
 *           whenSessionKnown: (fn: () => void) => void,
 *           stillOut?: (fn: () => void) => void, noAnswer?: () => boolean,
 *           hintedOffline?: () => boolean, loadFeed: () => void,
 *           saveExpertProfile: (profile: {profession: string, years: string, registration: string, languages: string[]}) => void,
 *           pickCredential: (kind: string) => void, submitExpert: (resume: () => void) => void, openExpertView: () => void,
 *           requestBooking: (b: {expertHandle: string, mode: string, day: string, time: string}) => void,
 *           setOnCall: (active: boolean) => void,
 *           openPost: (postId: string) => void, openInbox: () => void,
 *           loadRoomPrefs: (roomId: string) => void, saveRoomPref: (roomId: string, key: string, on: boolean) => void,
 *           loadMember: (handle: string) => void, info: (text: string, title?: string) => void,
 *           blockDm: (handle: string, on: boolean) => Promise<boolean>,
 *           loadRecentStickers: () => void, sendSticker: (postId: string, category: string, number: number) => void,
 *           loadAvailability: (handle: string) => void, openSession: () => void, openStaffPage: (path: string) => void,
 *           loadStaffSummary: () => void, refreshStaffSummary: () => void,
 *           loadFeelingsConsent: () => void, askWithdrawFeelings: () => void, askGrantFeelings: () => void,
 *           loadRoomAbout: (roomId: string) => void }} [host]
 */
export function wire(logic, host) {
  { const kept = keptLang(); if (kept && logic.state.lang !== kept) logic.state = { ...logic.state, lang: kept }; }
  // L619: the composer's default audience is the Majita wall (operator decision 25 Oct, "Default audience (A5/MJ-17)":
  // "posts go to the Majita wall ... He can change it in place"); the design's "Room. Default." is superseded
  logic.state = { ...logic.state, visibility: 'Public' };
  /** L165: his last move of each consent switch, waiting for the session check @type {Map<number, boolean>} */
  const consentIntent = new Map();
  const STYLE = bubbleStyles(logic);
  const PILL = pillStyles(logic);
  const NOTIF_DOT = notifDot(logic);
  const BOOK = bookTimeStyles(logic);
  // L48: renderVals runs inside the host's $derived — loading a rally or a thread from here must be
  // deferred (a state write during derivation throws), and asked for once, not on every render.
  let pendingRally = null;
  /** L607: asked once per room / per member, deferred out of the render @type {Set<string>} */
  const asked = new Set();
  const askOnce = (/** @type {string} */ key, /** @type {() => void} */ fn) => { if (asked.has(key)) return; asked.add(key); queueMicrotask(fn); };
  const baseRender = logic.renderVals.bind(logic);
  logic.renderVals = () => {
    // L602: the design's member card reads PEOPLE[memberId]; a real man reached by search or a deep link may not be there yet
    const mid = logic.state.memberId;
    if (typeof mid === 'string' && mid.startsWith('u:') && !Object.hasOwn(PEOPLE_BY, mid)) PEOPLE_BY[mid] = { name: mid.slice(2), av: stockAvatar(mid.slice(2)), mood: STYLE.other.bg };
    const v = baseRender();
    const s = logic.state;
    v.screenId = s.screen;

    // five languages, in the operator's order, in the design's own pill style
    v.langs = LOCALES.map(({ id, short }) => {
      const incomplete = INCOMPLETE.includes(id);
      return {
        label: incomplete ? id + INCOMPLETE_SUFFIX : id,
        short: incomplete ? short + INCOMPLETE_SUFFIX.trimEnd() : short,
        incomplete,
        pick: () => { logic.setState({ lang: id }); keepLang(id); }, // L604 (W5): kept on this phone
        ...(s.lang === id ? PILL.on : PILL.off)
      };
    });
    v.showHelpBadge = NEEDS_HELP_BADGE.has(s.screen) && !s.overlay;
    // A2/E3: accessible names for the design's icon-only controls, from the i18n table for the active
    // language (English when a language has none supplied — the language is already marked incomplete).
    v.a11y = Object.fromEntries(A11Y_KEYS.map((k) => [k.replace(/^a11y_/, ''), (STRINGS[s.lang]?.[k] ?? STRINGS.EN[k]).value]));
    // A4: the document's language follows the active locale (BCP-47 from config/i18n.v0.json)
    if (typeof document !== 'undefined') { const tag = LOCALES.find((l) => l.id === s.lang)?.bcp47; if (tag && document.documentElement.lang !== tag) document.documentElement.lang = tag; }

    // routing card: the mock-up's words by default; GBV wording gets the GBV card
    const hit = presortWith({ categories }, s.text ?? '');
    const gbvHit = hit.categories.some((c) => c.startsWith('gbv_'));
    // E2/E3 (M3): the copy follows the operator's SC5 decision and the REAL verification status
    v.e2Retention = copyOverrides.overrides.e2Retention?.value ?? copyDefaults.e2Retention;
    // L122 (honest copy): the notice's lead and footer, the moderator tag — the override wins, the design's words are the default
    for (const k of /** @type {const} */ (['popiaLead', 'popiaFooter', 'moderatorTag', 'helpSubline'])) v[k] = copyOverrides.overrides[k]?.value ?? copyDefaults[k];
    // F25: his once he is signed in, or was here last and there is no signal: then nothing of the design's sample is shown as his
    const his = Boolean(host?.signedIn() || host?.hintedOffline?.());
    const face = v.heroAv; // the design's own picture of "me", also on his posts and reactions
    /** men whose posts he can already read in that room @param {string} id */
    const facesIn = (id) => (SEARCH_HIDDEN_ROOMS(id) ? [] : [...new Set((s.posts ?? []).filter((/** @type {any} */ p) => p.real && p.roomId === id && p.who !== 'me').map((/** @type {any} */ p) => p.who.slice(2)))].slice(0, 4).map(stockAvatar));
    if (his && !s.x_mood && v.mood) v.mood = { ...v.mood, label: '', color: 'var(--t-line)' }; // a mood he has not picked on this visit is not known here (the server keeps it)
    if (logic.state.x_avatar) v.heroAv = logic.state.x_avatar; // L150: the picture he chose in "Describe your avatar"
    // the 'Who we are' section named a company (NPC) that no record confirms
    // L134: and the two sections that promised what is not true (hosting, a 12-month deletion, correcting his data)
    const SECTION_OVERRIDE = { 'Who we are': copyOverrides.overrides.whoWeAre.value, 'Who sees it': copyOverrides.overrides.whoSeesIt.value, 'Your rights': copyOverrides.overrides.yourRights.value };
    v.popiaSections = v.popiaSections.map((/** @type {{ title: string, body: string }} */ ps) => (ps.title in SECTION_OVERRIDE ? { ...ps, body: SECTION_OVERRIDE[/** @type {keyof typeof SECTION_OVERRIDE} */ (ps.title)] } : ps));
    // L705 (class A): the A2 continue button shows an inactive state (greyed, aria-disabled, no press animation) until all
    // three consent boxes are ticked, so a dead tap never looks actionable (7 Nov "leave no doubt"). This flag lives HERE,
    // in the override layer, not in the generated logic.js (convert-mockup regenerates logic.js and would wipe it). It is
    // derived the same way PopiaScreen reads each box (boxBg ticked), so it stays in step with the per-box aria-checked and
    // with the generated popiaContinue gate (`if(popiaOk)`), which also needs all three ticked before it navigates.
    v.popiaOk = Array.isArray(v.popiaChecks) && v.popiaChecks.length > 0 && v.popiaChecks.every((/** @type {{ boxBg: string }} */ pc) => pc.boxBg !== 'var(--t-surface)');
    // the design's demo notification said the crisis numbers were re-checked; no person has checked them (§12.4)
    v.notifs = v.notifs.filter((/** @type {{ text: string }} */ n) => !/re-checked\. All current/.test(n.text));
    // no streaks (17 Oct): the design's 5/6-day bar was invented; nothing is counted
    v.streakMarks = [];
    v.streakLabel = copyOverrides.overrides.streakLabel.value;
    // the check-in card said "Sharp" whatever mood he picked
    if (s.checkedIn) v.checkinTitle = copyOverrides.overrides.checkedInTitle.value;
    {
      const x = s.x_expert; // { status, hasProfile, submittedAt, attached[] } from /api/expert/status, or undefined
      v.e3Status = !x ? copyDefaults.e3Status
        : x.status === 'verified' ? copyOverrides.additions.e3Verified.value
        : x.status === 'declined' ? copyOverrides.additions.e3Declined.value
        : !x.submittedAt ? copyOverrides.additions.e3Unsubmitted.value
        : copyDefaults.e3Status;
      if (x && host && Array.isArray(v.verifDocs)) {
        // the three rows show what is really attached, and each opens the host's file picker
        const KINDS = ['certificate', 'id_document', 'proof_of_practice'];
        // (the design's own 'Attached' labels and button colours follow s.verif, which the host syncs from the server)
        v.verifDocs = v.verifDocs.map((d, i) => ({ ...d, toggle: () => host.pickCredential(KINDS[i]) }));
        const all = KINDS.every((k) => x.attached.includes(k));
        v.goPro3 = () => { if (all) host.submitExpert(() => logic.go('pro3')); };
        if (Array.isArray(v.verifSteps)) {
          const step = x.status === 'verified' || x.status === 'declined' ? 4 : x.submittedAt ? 2 : x.attached.length ? 1 : 0;
          v.verifSteps = v.verifSteps.map((st, i) => ({ ...st, done: i < step || (i === step && step === 4), current: i === step - 1 }));
        }
        // "Preview the expert view": only a verified expert has one — and it is the real claim view
        v.goExpert = () => { if (x.status === 'verified') host.openExpertView(); else logic.go('pro3'); };
      }
    }
    // A22/A23 (M3.6): REAL verified experts replace the design's demo people when any exist. Only what
    // members may see: handle, profession, languages, the outlined badge — never a name or registration.
    // L829: the list is fetched when he opens this page or Search. Until it is here nobody is shown, the design's sample people least of all.
    // Nor when the list came and is empty: it says so ("none"), beside a way to the help numbers.
    if (host && (s.screen === 'experts' || s.screen === 'search') && !(s.x_expertsAt === 'ok' && s.x_experts?.length)) {
      v.expertsSay = s.x_expertsAt === 'ok' ? 'none' : s.x_expertsAt === 'error' ? 'error' : 'loading';
      v.expertsAgain = () => host.loadExperts();
      v.expertList = []; v.expertFilters = [];
    }
    if (host && Array.isArray(s.x_experts) && s.x_experts.length && Array.isArray(v.expertList)) {
      const demo = v.expertList[0] ?? {};
      const real = s.x_experts.map((e) => ({
        id: 'real:' + e.handle, name: e.handle, av: demo.av, role: e.profession, langs: (e.languages ?? []).join(', '), next: '',
        bio: copyOverrides.additions.expertRealBio.value,
        facts: [{ label: 'Speaks', value: (e.languages ?? []).join(', ') || '—' }, { label: 'Verified', value: 'by a person' }],
        how: copyOverrides.additions.expertRealHow.value, real: true
      }));
      const by = expertFilters(s.x_experts, s.expertFilter), shown = new Set(by.shown.map((e) => 'real:' + e.handle));
      v.expertFilters = by.pills.map((p) => ({ label: p.label, bg: p.on ? 'var(--t-text)' : 'var(--t-surface)', pick: () => logic.setState({ expertFilter: p.label }) }));
      v.expertList = real.filter((e) => shown.has(e.id)).map((e) => ({ ...e, open: () => logic.go('expertProfile', { expertId: e.id, x_expertReal: e }) }));
      if (typeof s.expertId === 'string' && s.expertId.startsWith('real:')) v.expert = real.find((e) => e.id === s.expertId) ?? v.expert;
    }
    // A26 (M5.1): the man's real notifications replace the demo list once signed in; the design's
    // filter pills and dot rule stay. "Mark all read" goes to the server.
    if (host && Array.isArray(s.x_notifs) && Array.isArray(v.notifs)) {
      const filter = s.notifFilter ?? 'All';
      v.notifs = s.x_notifs.filter((n) => filter === 'All' || n.kind === filter).map((n) => ({
        kind: n.kind, text: n.text, time: n.time, unread: n.unread && !s.readAll, id: n.id, href: n.href, hasAv: false, isSystem: true,
        dot: n.unread && !s.readAll ? NOTIF_DOT : 'transparent'
      }));
      const baseMark = v.markRead;
      v.markRead = () => { baseMark(); host.markNotificationsRead(); };
    }
    v.earned = s.x_earned; // F9 BM-25
    // L1/L2 (M5.2): a completed step is saved; the design's own progress logic is untouched
    if (host && typeof v.lessonNext === 'function') {
      const baseNext = v.lessonNext;
      v.lessonNext = () => {
        const trackId = s.trackId, step = s.step ?? 0;
        baseNext();
        // L302: wait for the session check, or a step taken before it answers is never saved
        try { host.whenSessionKnown(() => { if (host.signedIn()) host.saveLessonProgress(trackId, step + 1); else host.choiceNotSent(); }); } catch { /* the step still moves on */ }
      };
    }
    // A12 (M5.3): a REAL rally is read from the server — its words with badges and review state
    if (host && typeof s.rallyId === 'string' && s.rallyId.startsWith('r:')) {
      const postId = s.rallyId.slice(2);
      if (s.x_rallyFor !== postId && pendingRally !== postId) { pendingRally = postId; queueMicrotask(() => host.openRally(postId)); } // once per rally; the host writes x_rally + x_rallyFor
      const x = s.x_rally;
      if (v.rallyPost) v.rallyPost = { ...v.rallyPost, solN: null }; // F4: no number until the server says he may see it
      if (x && s.x_rallyFor === postId) {
        v.rallyOrigin = x.post.byAuthor ? (v.rallyPost?.who === 'me' ? 'You asked for this rally' : `${x.post.handle} asked for this rally`) : x.post.asked ? `${x.post.asked} majita asked for this rally` : 'Opened by a moderator';
        v.rallyCluster = (x.post.solidarityBy ?? []).map(stockAvatar).slice(0, 8);
        const noRing = STYLE.other.bg;
        v.rallyComments = x.words.map((w) => ({ name: w.mine ? 'You' : w.handle, av: stockAvatar(w.handle), mood: noRing, text: w.body, badge: w.badge, pending: w.pending, opacity: w.pending ? 0.55 : 1 }));
        if (v.rallyPost) v.rallyPost = { ...v.rallyPost, solN: x.post.solidarityN };
        // L603 (W4): Solidarity on a REAL rally is saved, like Solidarity on the feed. Only when the card IS this rally's post
        // (the design falls back to another post when the rally's post is not loaded; that one is never touched)
        if (v.rallyPost && v.rallyPost.id === s.rallyId && typeof v.rallyPost.solidarity === 'function') {
          const baseSol = v.rallyPost.solidarity;
          v.rallyPost = { ...v.rallyPost, solidarity: () => { const on = !(logic.state.reacted[s.rallyId] ?? {}).sol; baseSol(); Promise.resolve(host.react(postId, 'solidarity', on)).then(() => host.openRally(postId)); } }; // the count comes back from the server
        } else if (v.rallyPost) {
          // the rally's post is not in the phone's feed (a deep link, an older post): the card shows the SERVER's post, never
          // the design's fallback post, and Solidarity is kept in the design's own `reacted` map under this rally's id
          const mine = (logic.state.reacted[s.rallyId] ?? {}).sol;
          v.rallyPost = {
            ...v.rallyPost, id: s.rallyId, name: x.post.handle, av: stockAvatar(x.post.handle), mood: STYLE.other.bg, room: x.post.room,
            time: shortAgo(x.post.createdAt), text: x.post.body, solN: x.post.solidarityN, solBg: mine ? 'var(--t-page)' : 'var(--t-surface)', // the design's own two Solidarity backgrounds (PAPER / surface)
            solidarity: () => { const on = !(logic.state.reacted[s.rallyId] ?? {}).sol; logic.setState({ reacted: { ...logic.state.reacted, [s.rallyId]: { ...(logic.state.reacted[s.rallyId] ?? {}), sol: on } } }); Promise.resolve(host.react(postId, 'solidarity', on)).then(() => host.openRally(postId)); } // the count comes back from the server
          };
        }
        v.sendComment = () => {
          const text = (s.comment ?? '').trim();
          if (!text) return;
          logic.setState({ comment: '' });
          host.sendRallyWord(postId, x.post.roomId, text);
        };
      }
    }
    if (v.blockDmLabel === undefined) { v.blockDmLabel = copyOverrides.additions.dmBlock.value; v.blockDm = () => host && host.reportDemo(); }
    // A23 → a thread with a REAL expert (expert-first DMs); a demo expert has nothing to open
    v.messageExpert = () => {
      const ex = typeof s.expertId === 'string' && s.expertId.startsWith('real:') ? s.expertId.slice(5) : null;
      if (host && ex) host.openDm(ex); else if (host) host.reportDemo();
    };
    // A24 (L611): a REAL expert's calendar from the server: the next five real days, and the times he cannot take marked off
    // (already booked, or too soon to reach). A demo expert keeps the design's sample days; Confirm books nothing for him.
    const realEx = typeof s.expertId === 'string' && s.expertId.startsWith('real:') ? s.expertId.slice(5) : null;
    const cal = realEx ? own(s.x_avail, realEx) : null;
    if (host && realEx && s.screen === 'book' && host.signedIn()) askOnce('avail:' + realEx, () => host.loadAvailability(realEx));
    // E1: psychiatrists are among the professionals (operator/SPEC_PROFESSIONAL_v1.md; 31 Oct) but not in the design's list
    if (Array.isArray(v.professions)) {
      const label = 'Psychiatrist', on = s.pro?.profession === label;
      v.professions.splice(1, 0, { label, pick: () => logic.setState((/** @type {any} */ st) => ({ pro: { ...st.pro, profession: label } })),
        bg: on ? 'var(--t-text)' : 'transparent', fg: on ? 'var(--t-surface)' : 'var(--t-muted)', border: on ? 'var(--t-text)' : 'var(--t-wash)' });
    }
    if (cal && Array.isArray(v.bookDays) && Array.isArray(v.bookTimes)) {
      const di = Math.min(s.bookDay ?? 0, cal.days.length - 1);
      const tpl = v.bookDays[0];
      v.bookDays = cal.days.map((/** @type {any} */ d, /** @type {number} */ i) => ({ ...(v.bookDays[i] ?? tpl), dow: d.dow, d: d.d, pick: () => logic.setState({ bookDay: i, bookTime: null }) }));
      v.bookTimes = cal.days[di].times.map((/** @type {any} */ t, /** @type {number} */ i) => ({
        label: t.time, off: t.off, ...(t.off ? BOOK.off : s.bookTime === i ? BOOK.on : BOOK.free),
        pick: () => { if (!t.off) logic.setState({ bookTime: i }); }
      }));
    }
    v.confirmBooking = () => {
      if (s.bookTime === null || s.bookTime === undefined) return; // the design's own rule: pick a time first
      const ex = realEx;
      const cd = cal?.days[Math.min(s.bookDay ?? 0, cal.days.length - 1)];
      if (cd && cd.times[s.bookTime]?.off) return; // never a time the calendar says he cannot take
      const day = cd ? cd.dow + ' ' + cd.d : ['Mon 15', 'Tue 16', 'Wed 17', 'Thu 18', 'Fri 19'][s.bookDay ?? 0];
      const time = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'][s.bookTime];
      if (host && ex) host.requestBooking({ expertHandle: ex, mode: s.bookMode ?? 'Call', day, time });
      else if (host) host.reportDemo(); // a demo expert: nothing to book
    };
    // E4 (M3.7): the on-call switch is the server's; the design's label/colour logic follows it
    if (host && s.x_onCall) {
      const on = !!s.x_onCall.active;
      v.onCallLabel = on ? 'On call' : 'Off';
      v.onCallBg = on ? v.onCallBg : 'transparent';
      v.toggleOnCall = () => host.setOnCall(!on);
    }
    // A16 (L600, W1): the box filters ON THE PHONE (search.js). Signed in: rooms, verified experts, tracks and the real
    // posts already loaded. Signed out: the design's own demo rows, filtered the same way (the screen carries DEMO DATA).
    if (host && s.screen === 'search' && Array.isArray(v.searchResults)) {
      const q = String(s.x_searchQ ?? '');
      v.searchBox = q;
      if (host.signedIn()) {
        v.searchResults = searchResults({ q, tab: s.searchTab ?? 'All', go: (sc, extra) => logic.go(sc, extra), rooms: ROOMS.map((r) => ({ ...r, avs: facesIn(r.id) })), posts: (s.posts ?? []).filter((/** @type {any} */ p) => !p.kept), experts: s.x_experts ?? [], tracks: v.tracks ?? [], people: PEOPLE });
        // F25: his own words from this visit only: in memory, never kept on the phone or sent. One counts when it led somewhere.
        const words = q.trim(), past = /** @type {string[]} */ (s.x_searches ?? []);
        v.recentSearches = past;
        v.searchQ = words;
        v.openPost = (/** @type {string} */ id) => host.openPost(id);
        v.searchAgain = (/** @type {string} */ w) => logic.setState({ x_searchQ: w });
        v.clearSearches = () => logic.setState({ x_searches: [] });
        // L829: thirty at a time, and never a silent cut. New words, or another tab, start at the top again.
        const forWhat = (s.searchTab ?? 'All') + '|' + words, total = v.searchResults.length, more = s.x_searchMore;
        const upTo = more?.for === forWhat ? more.upTo : PAGE;
        if (total > PAGE) v.searchCount = { shown: Math.min(upTo, total), total };
        if (total > upTo) v.searchMore = () => logic.setState({ x_searchMore: { for: forWhat, upTo: upTo + PAGE } });
        v.searchResults = v.searchResults.slice(0, upTo);
        if (words) v.searchResults = v.searchResults.map((/** @type {any} */ r) => (r.empty ? r : { ...r, open: () => { logic.setState({ x_searches: [words, ...past.filter((w) => w !== words)].slice(0, 5) }); r.open(); } }));
      } else if (q.trim()) {
        const n = q.trim().toLowerCase();
        const kept = v.searchResults.filter((/** @type {{ title: string, sub: string }} */ r) => (r.title + ' ' + r.sub).toLowerCase().includes(n));
        v.searchResults = kept.length ? kept : searchResults({ q, tab: 'All', go: () => {}, rooms: [], posts: [], experts: [], tracks: [], people: {} });
      }
    }
    v.routeBody = gbvHit ? gbvCard.body : copyDefaults.routeBody;
    // HP-14: which of the three lines. Harm to him first, then to someone close, then his own worry.
    const kind = gbvHit ? /** @type {const} */ (['gbv_experiencing', 'gbv_witness', 'gbv_own_behaviour']).find((k) => hit.categories.includes(k)) : undefined;
    v.routeNote = gbvHit ? gbvCard.note : (copyOverrides.overrides.routeNote?.value ?? copyDefaults.routeNote);
    // F164: both help cards go by the app's one word list. The design's own copy of nine phrases showed no card for "kill myself"
    v.distress = hit.categories.length > 0;
    v.dmDistress = presortWith({ categories }, s.dmText ?? '').categories.length > 0;
    // F166: Not now covers only the words on the list when he tapped it, so worse words bring the card back. On this phone, in memory only.
    const heavy = v.distress ? termsIn({ categories }, s.text ?? '') : [];
    if (Array.isArray(s.x_cardOff) && heavy.every((t) => s.x_cardOff.includes(t))) v.distress = false;
    v.cardNotNow = () => logic.setState({ x_cardOff: heavy });

    // A8: operator-approved extra rows, same shape the mock-up gives its own
    if (Array.isArray(v.lines)) {
      // label corrections with provenance (docs/extracted/overrides/) — the in-app screen must
      // never say something the card no longer says
      // L132: and a row withdrawn after a recorded failed check is gone here too
      v.lines = mergeCrisisLines(v.lines, { labelOverrides, extraCrisisLines, withdrawnLines });
      v.homeCard = kind && v.distress ? { lead: helpFirstCard[kind], lines: v.lines, room: copyOverrides.additions.cardRoom.value, openRoom: () => logic.go('room', { roomId: GBV_ROOM }) } : null;
    }
    // U9 (A17): signed in, his saved list is the server's, never the design's; with honest loading, error and empty
    // states. Signed out, the design's rows stay (behind the demo banner) and saving asks him to sign in.
    if (host && host.signedIn() && Array.isArray(v.saved)) {
      const x = s.x_saved ?? { state: 'loading', posts: [] };
      v.savedState = x.state;
      v.retrySaved = () => host.loadSaved();
      v.saved = x.posts.map((/** @type {{ id: string, handle: string, roomName: string, body: string, parent: boolean, mine: boolean }} */ p) => ({
        id: p.id, name: p.mine ? 'You' : p.handle, av: stockAvatar(p.handle), room: p.roomName, kind: p.parent ? 'Reply' : 'Post', text: p.body,
        open: () => host.openPost(p.id), remove: () => host.setSaved(p.id, false)
      }));
    }
    if (host && typeof v.goSaved === 'function') { const baseGo = v.goSaved; v.goSaved = () => { baseGo(); if (host.signedIn()) host.loadSaved(); }; }
    if (Array.isArray(v.saved)) v.saved = dropWithdrawnNumbers(v.saved, withdrawnLines);

    // Better Man Journey: its own threads (never the Fatherhood fallback) + honest empty slot
    if (s.roomId === GBV_ROOM && v.room) {
      // borrow the look of one of the design's own left-aligned bubbles (colours stay the mock-up's)
      const sample = (v.room.msgs ?? []).find((m) => m.align === 'left') ?? v.room.msgs?.[0] ?? {};
      v.room = {
        ...v.room,
        msgs: DEMO_MSGS.map(([w, text]) => {
          const who = PEOPLE[w] ?? PEOPLE.thabo;
          return { ...sample, name: who.name, av: who.av, mood: who.mood, text };
        })
      };
      v.roomResources = [{ kind: 'Pinned', title: 'Nothing pinned yet', by: 'Waiting for an expert to supply and review resources' }];
    }

    // L613 (MJ-04, N11): the Resources tab shows this week's Fireside, the rules (house rules until the moderator writes
    // his own) and the pins, from the server. Read once per room; until then the design's demo list stays (labelled).
    if (host && s.screen === 'room' && host.signedIn()) {
      const rk = s.roomId ?? ROOMS[0].id;
      askOnce('about:' + rk, () => host.loadRoomAbout(rk));
      const ab = own(s.x_roomAbout, rk);
      // L710: a refused About (members-only room, not joined: L626 stores { denied: true }) has no rules or pins; the
      // design's labelled list stays. Reading ab.rules there threw on every render and broke the message box and Send.
      // F10: signed in, the design's sample list never stands in for a real room's
      v.roomResources = [ab?.denied ? { kind: 'Rules', title: 'For the men in this Fireside', by: 'Join to see its rules and pins' } : { kind: 'Rules', title: 'Getting the rules and pins…', by: '' }];
      if (ab && !ab.denied) {
        v.roomLinks = encodeURIComponent(rk);
        const W = { live: 'live now', ended: 'ended for this week', no_moderator: 'waits for its moderator' };
        const held = ab.heldBy ? 'Held by ' + ab.heldBy : 'House rules';
        v.roomResources = [
          ...(ab.weekly ? [{ kind: 'This week', title: 'Weekly Fireside · ' + (W[/** @type {keyof typeof W} */ (ab.weekly.state)] ?? ab.weekly.day + ' ' + ab.weekly.time), by: ab.weekly.day + ' ' + ab.weekly.time + ' · ' + ab.weekly.questions.join(' · ') }] : []),
          ...ab.rules.map((/** @type {string} */ r) => ({ kind: 'Rule', title: r, by: held })),
          ...ab.pins.map((/** @type {{ title: string, byRole: string }} */ pn) => ({ kind: 'Pinned', title: pn.title, by: pn.byRole === 'expert' ? 'Pinned by a verified expert' : 'Pinned by the room moderator' }))
        ];
        // L628 (N11): the weekly Fireside banner for the redesign session's Resources screen; Join opens the room's own feed
        if (ab.weekly) v.weeklyFireside = { state: ab.weekly.state };
        // L628 (MJ-04): the first-join rules sheet (who holds it, the rules, the pins), shown once after a join succeeds; "Got it" closes it
        if (s.x_rulesSheetFor === rk) v.rulesSheet = true;
      }
    }

    // real posts in this room follow the design's thread. No mood ring for other men:
    // mood visibility-to-others is an OPEN operator question (Appendix #3) — ring = bubble colour.
    const roomKey = s.roomId ?? ROOMS[0].id;
    const got = own(s.x_roomPosts, roomKey), realMsgs = Array.isArray(got) ? got : [];
    // F10: signed in, a room holds what men really said there and nobody else; the design's sample men are for a visitor (labelled)
    const mineNow = Boolean(host?.signedIn()), there = ROOMS.some((r) => r.id === roomKey);
    if (v.room && !there) { v.room = { ...v.room, name: 'Fireside', desc: '', avs: [], msgs: [] }; v.roomMembers = []; v.roomClosed = true; } // a link to a room his list doesn't have (yet)
    if (v.room && s.screen === 'room' && (mineNow || !there)) {
      const failed = there ? got === 'failed' : s.x_rooms === 'failed';
      v.roomNote = !there && !mineNow ? 'You need to be signed in to see this Fireside.' : failed ? "Couldn't get this Fireside. Check your signal and try again."
        : there ? (!got ? 'Getting what men said…' : realMsgs.length ? '' : roomKey === GBV_ROOM && !(s.x_myRooms ?? []).includes(roomKey) ? 'Only the men in this Fireside see what is written here. Join to read it.' : 'Nobody has written here yet. Say something first.')
        : s.x_rooms ? 'This Fireside is not here any more.' : 'Getting this Fireside…';
      if (failed) v.roomRetry = () => host?.openRoom(roomKey);
    }
    if (v.room && mineNow) {
      const men = [...new Map([...realMsgs].reverse().map((p) => [p.mine ? 'You' : p.handle, { name: p.mine ? 'You' : p.handle, av: p.mine ? v.heroAv : stockAvatar(p.handle), mood: STYLE.other.bg, role: '' }])).values()];
      v.room = { ...v.room, avs: men.slice(0, 4).map((m) => m.av), msgs: [] };
      v.roomMembers = men;
    }
    // F26: one that did not go: Try again sends the very same one (the server keeps it once)
    const notFailed = (/** @type {any} */ p) => (/** @type {any} */ x) => (x.key === p.key ? { ...x, failed: undefined } : x);
    const again = (/** @type {any} */ p, /** @type {() => void} */ mark, /** @type {object | undefined} */ said = undefined) => p.failed && host ? () => { mark(); host.savePost(p.failed, p.id, said); } : undefined;
    if (v.room && realMsgs.length) {
      v.room = {
        ...v.room,
        msgs: [
          ...v.room.msgs,
          ...realMsgs.map((p) =>
            p.mine
              ? { ...STYLE.mine, name: 'You', av: v.heroAv, mood: v.mood?.color ?? STYLE.other.bg, text: p.body, open: p.id ? () => host?.openPost(p.id) : undefined, again: again(p, () => logic.setState((/** @type {any} */ st) => ({ x_roomPosts: { ...st.x_roomPosts, [roomKey]: st.x_roomPosts[roomKey].map(notFailed(p)) } })), p.key), sending: !p.id && !p.failed, drop: p.failed && (() => logic.setState((/** @type {any} */ st) => ({ x_roomPosts: { ...st.x_roomPosts, [roomKey]: st.x_roomPosts[roomKey].filter((/** @type {any} */ x) => x.key !== p.key) } }))), report: () => p.id && host?.report({ kind: 'post', ref: p.id, roomId: roomKey }) }
              : { ...STYLE.other, name: p.handle, av: stockAvatar(p.handle), mood: STYLE.other.bg, text: p.body, open: () => host?.openPost(p.id), report: () => host?.report({ kind: 'post', ref: p.id, roomId: roomKey }) }
          )
        ]
      };
    }
    if (host && v.room?.msgs) v.room = { ...v.room, msgs: v.room.msgs.map((m) => (m.report ? m : { ...m, report: () => host.reportDemo() })) };
    v.unsent = [s.text, s.comment, s.dmText, ...Object.values(s.x_roomText ?? {}), ...Object.values(s.x_rallyText ?? {})].some((w) => w?.trim()) || [...s.posts, ...Object.values(s.x_roomPosts ?? {}).flat()].some((p) => p?.failed);
    v.roomText = s.x_roomText?.[roomKey] ?? ''; // F26: each room has its own box; private words never sit in another room's

    // membership: the design's A18 button, with its label following his state
    const isMember = (s.x_myRooms ?? []).includes(roomKey);
    v.roomMembershipLabel = isMember ? copyDefaults.roomMembershipLabel : copyOverrides.additions.joinRoomLabel.value;
    v.showJoinPill = Boolean(host) && s.screen === 'room' && !s.overlay && !isMember;
    v.joinPillLabel = copyOverrides.additions.joinPill.value;

    // stickers: a banter sticker must not be able to land on a disclosure
    const forPost = (s.posts ?? []).find((p) => p.id === s.stickerFor);
    if (s.overlay === 'sticker' && forPost?.roomId === GBV_ROOM && Array.isArray(v.stickerTabs)) {
      const allowed = new Set(gbvRoom.allowedStickerCategories);
      const tabs = v.stickerTabs.filter((t) => allowed.has(t.label));
      const current = v.stickerTabs[s.stickerTab];
      v.stickerTabs = tabs;
      if (!current || !allowed.has(current.label)) {
        const first = tabs[0];
        v.stickers = v.stickers.map((st, i) => ({ ...st, label: `${first.label} · ${i + 1}` }));
      }
    }

    // L612 (session C, step 4): the in-phone staff views point at the REAL staff pages, which check the role on the server
    // (UI is never access control). Expert: E4's queue → /expert (the real claim view), E4 "Session" → his next real session
    // thread (a DM the member opened; staff never write first). Moderator/admin: D1–D2 decisions and counts → /moderate,
    // D3 escalation → /review. Anyone else keeps the design's labelled demo of these views.
    if (host && host.signedIn() && s.x_role === 'expert') {
      v.goSession = () => host.openSession();
      if (Array.isArray(v.expertQueue)) v.expertQueue = v.expertQueue.map((/** @type {any} */ q) => ({ ...q, open: () => host.openStaffPage('/expert') }));
    }
    if (host && host.signedIn() && (s.x_role === 'moderator' || s.x_role === 'admin')) {
      const toModerate = () => host.openStaffPage('/moderate');
      if (Array.isArray(v.modStats)) v.modStats = v.modStats.map((/** @type {any} */ m) => ({ ...m, go: toModerate }));
      if (Array.isArray(v.modQueue)) v.modQueue = v.modQueue.map((/** @type {any} */ q) => ({ ...q, open: toModerate }));
      if (Array.isArray(v.rallyRequests)) v.rallyRequests = v.rallyRequests.map((/** @type {any} */ r) => ({ ...r, approve: toModerate, decline: toModerate }));
      v.goEscalation = () => host.openStaffPage('/review');
      if (Array.isArray(v.escalationPaths)) v.escalationPaths = v.escalationPaths.map((/** @type {any} */ e) => ({ ...e, pick: () => host.openStaffPage('/review') }));
    }
    // L706: the in-phone staff shells (E4 expert dashboard, D2 moderator queue) show COUNTS ONLY from /api/staff/summary.
    // Fetched once when the screen opens (never on a timer, §9) and on the shell's Refresh; the component shows a number
    // only when it is a real number (null → nothing, never 0). v.staff = { state, at, mfaEnrolled, expert?, verify?,
    // review?, moderate? }. The counts never change what opens: the queue, every decision and every man's words stay native.
    if (host && host.signedIn() && (s.screen === 'expert' || s.screen === 'mod' || s.screen === 'health') && (s.x_role === 'expert' || s.x_role === 'moderator' || s.x_role === 'admin')) {
      askOnce('staffSummary', () => host.loadStaffSummary());
      v.staff = s.x_staff;
      v.staffRefresh = () => host.refreshStaffSummary();
    }
    // U10: D1 Room health from the server (moderators and admins: the summary's moderate.rooms). Counts per room only.
    // Until it answers, or if it fails, the screen says so; the design's sample rooms are never shown to staff.
    if (host && v.staff && s.screen === 'health') {
      const rooms = v.staff.state === 'ok' ? v.staff.moderate?.rooms : null;
      // review U10: an expert (not a moderator) has no rooms block: say so; a failed room query says so too
      v.healthNote = v.staff.state === 'ok' && !v.staff.moderate ? 'Room health is for moderators.' : v.staff.state === 'ok' && rooms === null ? "Couldn't load room health." : '';
      v.healthRooms = Array.isArray(rooms) ? rooms.map((/** @type {{ name: string, days: number[], thisWeek: number | null, changePct: number | null, openReports: number | null, lastDecisionDays: number | null, state: string, suppressed: boolean }} */ r) => {
        const max = Math.max(1, ...r.days);
        return {
          name: r.name, mods: '', state: r.state,
          a: r.suppressed ? 'Support room: small numbers are not shown' : r.changePct === null ? `${r.thisWeek} posts this week · too few last week to compare` : r.changePct > 0 ? `${r.thisWeek} posts this week · up ${r.changePct}%` : r.changePct < 0 ? `${r.thisWeek} posts this week · down ${-r.changePct}%` : `${r.thisWeek} posts this week · level`,
          b: r.openReports === null ? 'Open reports: a few' : `Open reports ${r.openReports}`,
          c: r.lastDecisionDays === null ? 'No moderator decision yet' : r.lastDecisionDays === 0 ? 'Last moderator decision: today' : r.lastDecisionDays === 1 ? 'Last moderator decision: yesterday' : `Last moderator decision: ${r.lastDecisionDays} days ago`,
          bars: r.days.map((n) => ({ h: n === 0 ? '2px' : Math.round((n / max) * 100) + '%', c: n / max >= 0.7 ? 'var(--t-text)' : n / max >= 0.4 ? 'var(--t-accent)' : 'var(--t-tint)' }))
        };
      }) : [];
    }

    // A6 (L608, W7): a sticker sent on a REAL post is saved (placeholder art, real mechanics). The category is the label's own
    // (in the Better Man Journey room the labels are already the allowed tab's, above). Experts never send stickers (MDR);
    // a demo post keeps the design's local close. "Recently used" is his own once the server answers.
    if (host && s.overlay === 'sticker' && Array.isArray(v.stickers)) {
      if (host.signedIn()) askOnce('stickers', () => host.loadRecentStickers());
      if (host.signedIn() && Array.isArray(s.x_recentStickers)) v.recentStickers = s.x_recentStickers;
      const target = (s.posts ?? []).find((/** @type {any} */ p) => p.id === s.stickerFor);
      v.stickers = v.stickers.map((/** @type {any} */ st) => ({
        ...st,
        send: () => {
          if (!target?.real) return st.send();
          if (!host.signedIn()) { host.needSignIn(); return; }
          if (s.x_role && s.x_role !== 'member' && s.x_role !== 'moderator') { host.info(copyOverrides.additions.stickersStaff.value, 'Stickers'); return; }
          const [category, n] = String(st.label).split(' · ');
          st.send(); // the design's own close
          host.sendSticker(target.id.slice(2), category, Number(n));
        }
      }));
    }

    if (host) {
      // S2 (and A2b once signed in): every movement of a switch is a consent record
      if (Array.isArray(v.consents)) {
        v.consents = v.consents.map((c, i) => ({
          ...c,
          toggle: () => {
            const next = !logic.state.consents[i];
            c.toggle();
            // L165: wait for the session check, or a move before it answers is never sent, and his saved switches are then
            // put back over it. Only his LAST move per switch is sent; it is put back on screen after his saved ones load.
            consentIntent.set(i, next);
            try {
              host.whenSessionKnown(() => {
                if (consentIntent.get(i) !== next) return; // a later move of the same switch supersedes this one
                consentIntent.delete(i);
                // on A2b before he has an account, his switches travel with the sign-up itself: nothing is lost, so no notice
                if (!host.signedIn()) { if (logic.state.screen !== 'consent') host.consentNotSent(); return; }
                if (logic.state.consents[i] !== next) { const cs = [...logic.state.consents]; cs[i] = next; logic.setState({ consents: cs }); }
                host.saveConsent(SWITCH_PURPOSES[i], next);
              });
            } catch { /* the switch still moves */ }
          }
        }));
      }
      // L709 (s11(2)(b)): the privacy centre's feelings special-information consent — its state and the wording VERSION he
      // agreed to (from his own record, not the current copy hash), a withdraw (one honest confirmation) and a give-again
      // (explicit: the A2 sentence itself, a tick, a button). Fetched when S2 opens; help is never gated by it. The host
      // owns the confirmation panels and the offline-aware queue; this only surfaces the state and opens the panels.
      {
        const a = copyOverrides.additions;
        v.feelingsCopy = {
          title: a.feelingsTitle.value, on: a.feelingsOn.value, off: a.feelingsOff.value, versionLabel: a.feelingsVersionLabel.value, withdrawCta: a.feelingsWithdrawCta.value, grantCta: a.feelingsGrantCta.value,
          withdrawTitle: a.feelingsWithdrawTitle.value, withdrawBody: a.feelingsWithdrawBody.value, withdrawConfirm: a.feelingsWithdrawConfirm.value, keep: a.feelingsKeep.value,
          grantTitle: a.feelingsGrantTitle.value, grantLead: a.feelingsGrantLead.value, grantConfirm: a.feelingsGrantConfirm.value, notNow: a.feelingsNotNow.value
        };
        v.feelingsSentence = Array.isArray(v.popiaChecks) && v.popiaChecks[2] ? v.popiaChecks[2].label : '';
        // the A2 "Special personal information" purposes the sentence points at ("...for the purposes above"), so a re-grant
        // names the purposes at the moment he gives it (informed/specific, s26/s27) — the same words as the A2 notice.
        const spi = Array.isArray(v.popiaSections) ? v.popiaSections.find((/** @type {{ title: string }} */ ps) => ps.title === 'Special personal information') : null;
        v.feelingsPurposes = spi ? spi.body : '';
        const x = s.x_feelings;
        v.feelingsConsent = {
          known: !!(host && host.signedIn() && x), granted: x ? !!x.granted : null, version: x?.wordingVersion ?? '', at: x?.at ?? '',
          withdraw: () => host?.askWithdrawFeelings?.(), grant: () => host?.askGrantFeelings?.()
        };
        if (host && host.signedIn() && s.screen === 'privacy') askOnce('feelingsConsent', () => host.loadFeelingsConsent());
      }
      // A9: the tap is saved; the overlay closes exactly as designed, saved or not
      if (Array.isArray(v.moods)) {
        v.moods = v.moods.map((m) => ({
          ...m,
          opensHelp: checkinEscalates.includes(m.id),
          pickAndClose: () => {
            // L159: wait for the session check, or a tap before it answers is silently never sent (and no ticket on a heavy mood)
            // never let the save stop the tap itself (or, on the heaviest face, the numbers) from happening
            try { host.whenSessionKnown(() => { if (host.signedIn()) host.saveCheckin(m.id); else host.checkinNotSent(); }); } catch { /* the tap still closes */ }
            m.pickAndClose();
            logic.setState({ x_mood: checkinEscalates.includes(m.id) ? 'heavy' : 'light', x_heavyTold: false });
            // #30: on the faces the (unsigned) config lists, the help card comes straight away; it waits for nothing above
            if (checkinEscalates.includes(m.id)) { v.goHelp(); logic.setState({ x_heavy: true }); }
          }
        }));
      }
      // A10 message box (INPUT SEAM): appears at once, saves in the background
      v.onRoomText = (e) => logic.setState({ x_roomText: { ...logic.state.x_roomText, [roomKey]: e.target.value } });
      v.sendRoomMsg = () => {
        const st = logic.state;
        const key = st.roomId ?? ROOMS[0].id;
        const body = (st.x_roomText?.[key] ?? '').trim();
        if (!body) return;
        if (!host.signedIn()) { host.needSignIn(); return; }
        const all = st.x_roomPosts ?? {};
        const said = {}; // this very line, until the server gives it an id
        logic.setState({
          x_roomText: { ...st.x_roomText, [key]: '' },
          x_roomPosts: { ...all, [key]: [...(Array.isArray(all[key]) ? all[key] : []), { body, mine: true, key: said }] },
        });
        host.savePost({ roomId: key, body }, undefined, said);
      };
      v.toggleRoomMembership = () => { host.whenSessionKnown(() => {
        if (!host.signedIn()) { host.needSignIn(); return; }
        const key = logic.state.roomId ?? ROOMS[0].id;
        host.setMembership(key, !(logic.state.x_myRooms ?? []).includes(key)); });
      };
      v.joinRoom = () => {
        const id = logic.state.roomId ?? ROOMS[0].id; // F25: a tap before the server has said who he is waits for that answer
        host.whenSessionKnown(() => { if (host.signedIn()) host.setMembership(id, true); else host.needSignIn(); });
      };
      // Respect / Solidarity on REAL posts: the design's own toggle runs, then it is saved.
      // (Seeded demo posts keep the mock-up's local behaviour — there is nothing to save to.)
      // F25: a signed-in man's Home holds only what men wrote (and his own post while it saves), never the design's sample
      // men; `feed` says what is still missing. The faces on a room are men whose posts he can already read there.
      v.his = Boolean(host.signedIn()); // F31: the Today card is his own
      const day = new Date(Date.now() + 7_200_000).toISOString().slice(0, 10); // South Africa is UTC+2 all year
      logic.x_day = s.checkedIn ? logic.x_day || day : '';
      v.after = v.his && s.checkedIn && logic.x_day === day; // F40: "Want to talk about it?"
      if (s.checkedIn && !v.after && v.his) queueMicrotask(() => v.newDay()); // left open overnight: yesterday's is not today's
      v.fresh = s.x_mood === 'light';
      v.newDay = () => logic.setState({ checkedIn: false, x_mood: false });
      v.feed = his ? (s.x_feed ?? 'waiting') : '';
      v.keptWhen = s.x_keptAt ? shortAgo(new Date(s.x_keptAt).toISOString()) : '';
      v.loadFeed = () => host.loadFeed();
      v.older = s.x_next ? s.x_older || 'more' : ''; // F28
      v.loadOlder = () => host.loadOlder();
      v.findRooms = () => logic.go('rooms');
      if (his) for (const list of [v.roomTiles, v.roomPicks]) list?.forEach((/** @type {any} */ r) => { r.avs = facesIn(r.id); });
      if (Array.isArray(v.posts)) {
        if (his) {
          const mine = (/** @type {string[]} */ l) => l.map((x) => (x === face ? v.heroAv : x));
          v.posts = v.posts.filter((/** @type {any} */ po) => po.real || po.pending).map((/** @type {any} */ po) => ({
            ...po, respectAvs: mine(po.respectAvs), solAvs: mine(po.solAvs), rallyAvs: mine(po.rallyAvs),
            ...(po.who === 'me' ? { name: 'You', av: v.heroAv, mood: v.mood.color } : {}), ...(po.pending ? { rally: false, canRequest: false, showReq: false, takeBack: po.waits ? () => host.takeBack(po.waits, po.id) : undefined, drop: () => logic.setState((/** @type {any} */ st) => ({ posts: st.posts.filter((/** @type {any} */ x) => x.id !== po.id) })), again: again(po, () => logic.setState((/** @type {any} */ st) => ({ posts: st.posts.map((/** @type {any} */ x) => (x.id === po.id ? { ...x, failed: undefined } : x)) }))) } : {})
          }));
        }
        v.posts = v.posts.map((po) => {
          if (!po.real) return { ...po, report: () => host.reportDemo() };
          const mine = logic.state.reacted[po.id] ?? {};
          return {
            ...po,
            ...(po.countsHidden ? { respectN: null, solN: null, respectAvs: [], solAvs: [], rallyAvs: [], rallyLabel: 'Majita have his back' } : {}),
            open: po.rally ? po.open : () => host.openPost(po.id.slice(2)), // F1 (N8): a post opens as a post, with its replies
            respect: () => { po.respect(); host.react(po.id.slice(2), 'respect', !mine.respect); },
            solidarity: () => { po.solidarity(); host.react(po.id.slice(2), 'solidarity', !mine.sol); },
            // U9: keep it to read again (A17). Saved only once the server says so; private to him.
            saved: !!(logic.state.savedIds ?? {})[po.id],
            save: () => host.setSaved(po.id.slice(2), !(logic.state.savedIds ?? {})[po.id]),
            report: () => host.report({ kind: 'post', ref: po.id.slice(2), roomId: po.roomId ?? null }),
            // M5.3: asking for a rally for him is real (a toggle; a moderator decides)
            // F131: what is sent is worked out BEFORE the label flips (it used to send the opposite), and a no puts the label back
            requestRally: () => { const on = !(logic.state.rallyReqs[po.id]?.mine); po.requestRally(); host.requestRally(po.id.slice(2), on, () => logic.setState((/** @type {any} */ st) => ({ rallyReqs: { ...st.rallyReqs, [po.id]: { ...(st.rallyReqs[po.id] || { n: 0 }), mine: !on } } }))); }
          };
        });
      }
      // A14 (L601, W2): "Your rooms" are the rooms he joined, never the design's first three. A private Fireside is never
      // listed on his profile (Fireside privacy rule); the counts are his own (x_stats from /api/me), not 24 / 128 / 3.
      if (his && !s.x_learn && v.learnNext) v.learnNext = { ...v.learnNext, marks: [] };
      if (host.signedIn() && !s.x_learn) v.learnSummary = ''; // F23: never the design's sample progress as his
      if (host.signedIn() && Array.isArray(s.x_myRooms) && Array.isArray(v.myRooms)) {
        // review (L606): the sensitive room is never listed on his profile either, and the count is the rows shown
        const open = s.x_myRooms.filter((/** @type {string} */ id) => !SEARCH_HIDDEN_ROOMS(id));
        const rows = open.map((/** @type {string} */ id) => ROOMS.find((r) => r.id === id)).filter(Boolean).map((/** @type {any} */ r) => ({ name: r.name, avs: facesIn(r.id).slice(0, 3), open: () => logic.go('room', { roomId: r.id }) }));
        v.myRooms = rows.length ? rows : [{ name: copyOverrides.additions.profileNoRooms?.value ?? 'No rooms yet. Find one', avs: [], open: () => logic.go('rooms') }];
        if (Array.isArray(v.stats)) {
          // never the design's invented 24 / 128: his counts, or a dash while they are not known
          const n = [s.x_stats?.posts, s.x_stats?.respectGiven, rows.length].map((x) => (typeof x === 'number' ? String(x) : '—'));
          v.stats = v.stats.map((/** @type {any} */ st, /** @type {number} */ i) => ({ ...st, n: n[i] ?? st.n }));
        }
      }
      // L620: A14's header and A18's "Held by" (generator copy seams requested from session B: profileName, profileMeta,
      // roomHolderName). Signed in: his handle and the month he joined (no province: none is collected); the room's real
      // holder or plainly none. Until the seams land the design's words still show; these values are ready for them.
      if (host.signedIn() && s.x_me?.handle) {
        v.profileName = s.x_me.handle;
        v.scene = s.x_me.scene;
        const since = s.x_me.joinedAt ? new Date(s.x_me.joinedAt).toLocaleDateString('en-ZA', { month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg' }) : '';
        v.profileMeta = '@' + s.x_me.handle + (since ? ' · here since ' + since : '');
      }
      if (s.screen === 'roomSettings' && host.signedIn()) {
        const rk = s.roomId ?? ROOMS[0].id;
        askOnce('about:' + rk, () => host.loadRoomAbout(rk));
        const ab = own(s.x_roomAbout, rk);
        if (ab?.denied) {
          // L626: a sensitive room he is not in: the server does not say who holds it, so neither does the screen (never the design's James)
          v.roomHolderName = ''; v.roomHolderAvatar = ''; v.moderatorTag = /** @type {Record<string, { value: string }>} */ (copyOverrides.additions).roomHolderMembersOnly.value;
        } else if (ab) {
          const add = /** @type {Record<string, { value: string }>} */ (copyOverrides.additions);
          v.roomHolderName = ab.heldBy || add.roomNoHolder.value;
          // L428 seam contract (session B): '' drops the picture; never null (null shows the design's James)
          v.roomHolderAvatar = ab.heldBy ? stockAvatar(ab.heldBy) : '';
          if (!ab.heldBy) v.moderatorTag = add.roomNoHolderTag.value;
        }
      }
      // A15 (L602, W3): a REAL member (memberId 'u:<handle>', from a real post or a search result) shows only what the phone
      // holds about him: his handle, his open-room posts already loaded, the rooms they sit in. No invented words.
      const realMember = typeof s.memberId === 'string' && s.memberId.startsWith('u:') ? s.memberId.slice(2) : null;
      if (realMember && v.member) {
        const his = (s.posts ?? []).filter((/** @type {any} */ p) => p.real && !p.kept && p.who === s.memberId && !SEARCH_HIDDEN_ROOMS(p.roomId ?? '') && !roomsNeverNamed.includes(p.roomId)); // F3: the same rooms his own preview leaves out
        v.member = {
          ...v.member, name: realMember, av: own(PEOPLE_BY, s.memberId)?.av ?? stockAvatar(realMember), mood: STYLE.other.bg, meta: '', bio: '',
          // L607: the rooms he chose to show, from the server (never a sensitive room or a Fireside); none until it answers
          rooms: (own(s.x_memberRooms, realMember) ?? []).map((/** @type {string} */ id) => ROOMS.find((r) => r.id === id)?.name).filter(Boolean),
          posts: his.slice(0, 10).map((/** @type {any} */ p) => ({ room: p.room, time: p.time, text: p.text })),
          message: () => host.openDm(realMember)
        };
        // U11 (A15): Block is his real block (the same one A20 uses), its label from the server's answer; the rooms say
        // when they are loading, failed or empty; Give Respect says where respect lives (on a post) instead of doing nothing
        const add = /** @type {Record<string, { value: string }>} */ (copyOverrides.additions);
        const m = /** @type {{ state?: string, blocked?: boolean, said?: string, busy?: boolean, about?: string, scene?: string | null, shoutouts?: { id: string, from: string, line: string, reason: string | null }[] } | undefined} */ (own(s.x_member, realMember));
        const signed = host.signedIn();
        v.member.blockLabel = m?.blocked ? add.dmUnblock.value : add.dmBlock.value;
        v.member.block = () => { if (!host.signedIn()) { host.needSignIn(); return; } if (m?.state !== 'ok' || m.busy) return; host.blockDm(realMember, !m.blocked); };
        v.member.blockReady = !signed || (m?.state === 'ok' && !m.busy);
        v.member.scene = signed ? m?.scene : null;
        v.member.meta = signed && m?.state === 'ok' ? m.about ?? '' : ''; // F23, N14: the province and languages he chose to show
        v.member.said = m?.said ?? '';
        v.member.muteHref = signed && m?.state === 'ok' && !m.blocked ? '/safety/mute?handle=' + encodeURIComponent(realMember) : ''; // F19, MS-12
        v.member.roomsState = !signed ? 'signin' : m?.state ?? 'loading';
        v.member.roomsNote = !signed ? add.memberSignIn.value : m?.state === 'error' ? add.memberRoomsError.value : m?.state === 'gone' ? add.memberGone.value
          : m?.state === 'ok' ? (v.member.rooms.length ? '' : add.memberNoRooms.value) : add.memberRoomsLoading.value;
        v.member.retry = m?.state === 'error' ? () => host.loadMember(realMember) : null;
        v.member.shoutouts = signed && m?.state === 'ok' ? m.shoutouts?.map((x) => ({ ...x, report: () => host.report({ kind: 'shoutout', ref: x.id, roomId: null }) })) : []; // F2: the ones he chose to show here (N103)
        v.member.retryLabel = add.memberRoomsRetry.value;
        v.member.postsNote = v.member.posts.length ? '' : add.memberNoPosts.value;
        v.member.respect = () => host.info(add.memberRespect.value, 'Give Respect');
        if (signed) askOnce('member:' + realMember, () => host.loadMember(realMember));
      } else if (v.member) {
        // a demo person: Block blocks no one and says so; Give Respect still says where respect lives
        const add = /** @type {Record<string, { value: string }>} */ (copyOverrides.additions);
        v.member.blockLabel = add.dmBlock.value;
        v.member.block = () => host.info(add.memberBlockDemo.value, 'Block');
        v.member.blockReady = true;
        v.member.respect = () => host.info(add.memberRespect.value, 'Give Respect');
      }
      // A18 (L607, W6): his switches for this room, saved per room. 0 Notify me, 1 colour (off by default: operator 10 Nov),
      // 2 "Let members message me" (not a setting: DMs follow their own safety design), 3 Show this room on my profile
      // (never for a sensitive room or a private Fireside).
      if (s.screen === 'roomSettings' && Array.isArray(v.roomSettings)) {
        const roomId = s.roomId ?? ROOMS[0].id;
        const KEYS = /** @type {const} */ (['notify', 'moodRing', null, 'showOnProfile']);
        const p = own(s.x_roomPrefs, roomId);
        const hidden = SEARCH_HIDDEN_ROOMS(roomId);
        const add = /** @type {Record<string, { value: string }>} */ (copyOverrides.additions);
        if (host.signedIn()) askOnce('prefs:' + roomId, () => host.loadRoomPrefs(roomId));
        v.roomSettings = v.roomSettings.map((/** @type {any} */ r, /** @type {number} */ i) => {
          const key = KEYS[i];
          // the DM switch keeps the design's own state (its line is true: only men he has talked with can message him)
          const on = key === null ? r.knobLeft === '23px' : key === 'showOnProfile' && hidden ? false : p ? p[key] : i === 1 ? false : r.knobLeft === '23px';
          const look = { trackBg: on ? 'var(--t-text)' : 'var(--t-wash)', knobLeft: on ? '23px' : '3px' }; // the design's INK / WASH tokens
          const toggle = () => {
            if (!host.signedIn()) { host.needSignIn(); return; }
            if (key === null) { host.info(add.roomDmSwitch.value); return; }
            if (key === 'showOnProfile' && hidden) { host.info(add.roomNeverOnProfile.value); return; }
            if (!p) return; // his switches have not loaded yet: nothing is guessed
            host.saveRoomPref(roomId, key, !p[key]);
          };
          return { ...r, ...look, toggle };
        });
      }
      // the design's own Report buttons (A15, A20): a real member is reported by his HANDLE; a demo person files nothing
      v.reportMember = () => (realMember ? host.report({ kind: 'member', ref: realMember, roomId: null }) : host.reportDemo());
      v.reportDm = () => host.report({ kind: 'dm', ref: String(s.dmId ?? ''), roomId: null });
      // A7 "I'm not safe right now" (operator, 23 Sep): the numbers show at once, exactly as the design
      // routes them; a signed-in man whose Crisis-features switch (consents[1]) is on ALSO raises a
      // Tier-1 ticket to the on-call experts, fire-and-forget.
      // L67: the numbers never wait; the TICKET decision waits for the one start-up question it needs
      // ("is he signed in, and what are his real switches?"), then reads the switches as they are then.
      // L133 (N2; operator 24 Oct): signed in WITHOUT the switch, he is asked in the moment, under the numbers; a Yes
      // sends this one request as his (the server records a single-use consent with the words shown). The numbers are first in every case.
      // Nobody signed in (operator, 23 Dec: "the request goes at once ... never refused"): it goes without a name, and nothing is asked.
      // N20: whose name the request on this page carries. A second press while one is still going is the same request
      // (help-request.js), so what he already said about the name stands.
      const since = (/** @type {number | undefined} */ at) => (at === undefined ? {} : { at }); // when he pressed, where that had to wait
      const raise = (/** @type {{ askedNow?: true, notHim?: true, at?: number } | undefined} */ opts, /** @type {boolean} */ unasked) => {
        if (!host.requestOpen?.() || opts?.notHim) logic.setState({ x_off: Boolean(opts?.notHim), x_unasked: unasked });
        if (opts) host.raiseTicket('not_safe', opts); else host.raiseTicket('not_safe');
      };
      // Nobody is signed in: every press goes at once, without a name, and is never met with a line about an earlier one. One of this page that has no answer yet is
      // the same request. A question is left only where the press came before the answer (x_askNow 'gone', MockupApp.svelte)
      const nameless = (/** @type {number | undefined} */ at) => { logic.setState({ x_askNow: '' }); if (!host.tryAgain?.(Boolean(host.noAnswer?.()), at)) raise({ notHim: true, ...since(at) }, false); };
      // the question takes the place of "we can't check who is here": his answer to it counts, and nothing else sends that press
      const ask = (/** @type {string} */ q) => logic.setState({ x_askNow: q, ...(logic.state.x_ticket === 'notTried' ? { x_ticket: '' } : {}) });
      v.crisisNotSafe = () => press(tapNow(host.named?.() ?? ''));
      /** @param {import('../press-answer.js').Tap} tap the time of the press itself, however long it then waits, and whom this phone named then */
      const press = (tap) => {
        host.pressed?.(); // whatever question about an older request is open, this is a new one
        if (logic.state.screen !== 'help') v.goHelp(); // L305: from HELP itself, no second "help" in the history (Back works once)
        // where that takes more than a moment he reads that nothing has gone yet
        const here = /** @type {{ outElsewhere?: () => boolean, pressedNow?: (tap: import('../press-answer.js').Tap) => void }} */ (host);
        const look = () => { const t = setTimeout(() => logic.setState({ x_looking: true }), 300); return () => { clearTimeout(t); if (logic.state.x_looking) logic.setState({ x_looking: false }); }; };
        const known = look();
        host.whenSessionKnown(() => {
          known();
          const at = waitedSince(tap);
          // L309 (operator, 10 Nov): no signal at start-up, but the phone's hint says he was signed in here. His switch is
          // unknown offline, so he is asked in the moment (L133) before anything is kept as his; the server decides on arrival.
          if (!host.signedIn()) {
            if (here.outElsewhere?.()) nameless(at); // logged out in another tab: what this phone remembers is over
            else if (host.hintedOffline?.()) { ask('asking'); here.pressedNow?.(tap); }
            // MCSA has never said who is here, and the phone knows nobody: "try again", never "signed out" (operator, 23 Dec). He is told that nothing went, and we look again now
            else if (host.noAnswer?.() && !host.knownOut?.()) { if (!host.tryAgain?.(false, at)) logic.setState({ x_ticket: 'notTried' }); host.checkAgain?.(tap); }
            else if (host.stillOut) { const seen = look(); host.stillOut(() => { seen(); if (host.signedIn() || host.hintedOffline?.() || (host.noAnswer?.() && !host.knownOut?.())) press(tap); else nameless(waitedSince(tap)); }); } // somebody may have signed in on this phone since MCSA said that
            else nameless(at);
            return;
          }
          const c = logic.state.consents;
          if (Array.isArray(c) && c[1]) { logic.setState({ x_askNow: '' }); raise(at === undefined ? undefined : { at }, true); } // an older one's question is not about this press
          else if (here.outElsewhere?.()) nameless(at); // logged out in another tab: nobody is signed in here
          else { ask('asking'); here.pressedNow?.(tap); }
        });
      };
      // L305 (operator, 10 Nov): the same "I'm not safe right now" under the numbers on HELP, so a man who reached help from
      // Home can ask for a person too. Shown only to a signed-in man (signed out it could tell nobody), and not while a
      // request is already in flight or the question is being asked. The tap is A7's own; the numbers are already up.
      // hidden only while a request is sending or kept on the phone; after "sent" or "not sent" he can ask again, as on A7
      // never stale: only on the help screen, only while he is signed in and the switch is off
      // L309: known only by the hint (no signal at start-up), his switch is unknown, so the question stands
      // F63: pressed before the app was running, or kept from before, or while we couldn't check who is here: he is asked whatever his switch says.
      // 'asked': MCSA wants his yes for the request he made on this page, so the question stands whatever his switch says.
      // 'gone': the server has said nobody is signed in while he was being asked; a Yes goes without a name
      const why = { early: 'askNowEarly', kept: 'askNowKept', again: 'askNowAgain', gone: 'askNowGone', asked: '', still: '', asking: '' }[/** @type {'early' | 'kept' | 'again' | 'gone' | 'asked' | 'still' | 'asking'} */ (s.x_askNow)], gone = s.x_askNow === 'gone';
      // 'still': he was asked that while nobody was signed in, and now somebody is.
      // Whatever it is, it goes when he answers, or when the request itself goes: never by itself, or he would think that somebody was told
      v.askNow = why !== undefined && s.screen === 'help' && (host.signedIn() || gone || Boolean(host.hintedOffline?.()));
      // L309 review: hidden while the question is SHOWN (not merely pending), so HELP is never left with neither
      v.helpNotSafe = s.screen === 'help' && (host.signedIn() || Boolean(host.hintedOffline?.())) && !WAITING.includes(s.x_ticket) && (!v.askNow || s.x_askNow === 'kept'); // asked about an older one, he can still press for now
      v.helpNotSafeTap = () => v.crisisNotSafe();
      const askCopy = /** @type {Record<string, { value: string }>} */ (copyOverrides.additions);
      v.askNowQuestion = askCopy[gone ? 'askNowNoName' : 'askNowQuestion'].value;
      v.askNowEarly = why ? askCopy[why].value : '';
      v.askNowWhy = why ? 'ask-now-why' : undefined; // read out with the question: which press it is about
      v.askNowYesLabel = askCopy.askNowYes.value;
      v.askNowNoLabel = askCopy[s.x_askNow === 'kept' ? 'askNowNoKept' : 'askNowNo'].value; // about an older one, No takes it off his phone
      v.askNowYes = () => {
        const on = host.signedIn() && Array.isArray(s.consents) && s.consents[1]; // his standing consent: no one-time one is recorded
        logic.setState({ x_askNow: '' });
        raise(gone ? { notHim: true } : on ? undefined : { askedNow: true }, false);
      };
      // N20: whose phone is this? With the question on screen it is one more answer; with his switch on the request has
      // already gone (nothing is asked before help), so the same answer sits under the line and takes the name off.
      const me = (s.screen === 'help' && host.handle?.()) || '';
      const named = (/** @type {string} */ t) => t.replace('{handle}', me);
      v.askNowWho = me && !gone ? named(askCopy.askNowWho.value) : '';
      v.askNowNotHimLabel = gone ? '' : me ? named(askCopy.askNowNotHim.value) : askCopy.askNowNotHimUnknown.value;
      v.askNowNotHim = () => { logic.setState({ x_askNow: '' }); raise({ notHim: true }, false); };
      v.askNowNo = () => { host.askedNo?.(); ask(''); };
      // L93 (F-009): one plain line under the numbers on A8 says where his request is. "Sent to the on-call team"
      // only after the server confirms (canonical 7 Nov). The host writes x_ticket; nothing here sends anything.
      const TICKET_LINES = { sending: 'ticketSending', sent: 'ticketSent', sentNoName: 'ticketSentNoName', sentNoReply: 'ticketSentNoReply', sentOnly: 'ticketSent', queued: 'ticketQueued', queuedOurs: 'ticketQueuedOurs', queuedOther: 'ticketQueuedOther', sentNamed: 'ticketSentNamed', queuedNotSure: 'ticketQueuedNotSure', nameStays: 'ticketNameStays', notTried: 'ticketNotTried', notTaken: 'ticketNotTaken', notSure: 'ticketNotSure', notYet: 'ticketNotYet', notYetOther: 'ticketNotYetOther', notSaved: 'ticketNotSaved', refused: 'ticketRefused', signedOut: 'ticketSignedOut' };
      const key = TICKET_LINES[/** @type {keyof typeof TICKET_LINES} */ (s.x_ticket)];
      // N21: once it is sent as his, the line follows what the server says about it, and nothing else
      const WHERE = { alerted: 'ticketAlerted', taken: 'ticketTaken', nobody_yet: 'ticketNobodyYet', closed: 'ticketClosed' };
      const where = s.x_ticket === 'sent' ? s.x_where : null;
      const kept = s.x_ticket === 'sentOnly' && s.x_off ? 'ticketStillNamed' : '';
      const line = kept || WHERE[/** @type {keyof typeof WHERE} */ (where?.state)] || key;
      // while we look: "nothing has been sent" only where that is certain. Else the line about his request stays, and this is about the new press
      const nothing = ['', undefined, 'notTried', 'notSaved', 'notTaken', 'signedOut', 'queued', 'queuedOurs', 'queuedOther'].includes(s.x_ticket);
      v.ticketLine = s.x_looking && nothing ? askCopy.askNowLooking.value : line ? `${askCopy[line].value}${s.x_looking ? ` ${askCopy.askNowLookingToo.value}` : ''}` : '';
      v.gap = ' '; // written out: the compiler drops a space at the edge of a block, and two sentences ran together
      // one that waited for his yes: on its way, or what it was and how old, in the server's words. On its own: it is not about a press made now
      v.olderLine = s.screen !== 'help' ? '' : s.x_trying ? askCopy.helpTrying.value : s.x_kept ?? '';
      v.ticketDemo = s.x_demo && (v.olderLine || (key && s.x_ticket !== 'signedOut')) ? askCopy.ticketDemo.value : ''; // X-29
      v.ticketLink = s.x_ticket !== 'sent' || where?.state === 'closed' ? '' : askCopy[where?.state === 'taken' ? 'ticketLinkTaken' : 'ticketLink'].value; // M21: his thread is open once the server has his request
      v.helpMore = s.screen === 'help' ? {
        // also where this phone could not keep it: it is still being tried under that name, or may have arrived under it
        sentAs: s.x_unasked && me && s.x_ticket !== 'nameStays' && ([...WAITING, 'sent'].includes(s.x_ticket) || (['notSure', 'notSaved', 'notTaken'].includes(s.x_ticket) && Boolean(host.unanswered?.()))) ? { line: named(askCopy.sentAs.value), label: named(askCopy.sentAsNot.value) } : null,
        again: s.x_ticket === 'sent' ? askCopy.lookAgain.value : '',
        looked: where ? askCopy.lookedAt.value.replace('{time}', new Date(where.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })) : '',
        write: askCopy.writeInstead.value,
        heavy: s.x_heavy ? { told: s.x_heavyTold ? askCopy.heavyTold.value : '', breathe: askCopy.heavyBreathe.value, talk: askCopy.heavyTalk.value, notNow: askCopy.heavyNotNow.value } : null
      } : null;
      v.notHim = () => { logic.setState({ x_unasked: false, x_off: true }); host.notHim(); };
      v.lookAgain = () => host.lookAgain();
      v.heavyTalk = () => v.goCrisis();
      v.heavyNotNow = () => v.back();
      // the browser's own form would take the tap to /help before the app runs; now it opens the page itself
      v.writeInstead = (/** @type {Event} */ e) => { e.preventDefault(); location.assign('/help/write'); };
      v.downloadData = host.downloadData;
      v.deleteData = host.requestDelete;
      v.leaving = host.signedIn() && !!s.x_me?.leaving; // F34
      v.logOut = host.logOut;
      // J1: the pages this account can open, exactly as /api/me listed them; none when signed out
      v.doors = host.signedIn() && Array.isArray(s.x_doors) ? s.x_doors : [];
    }

    // F1: he may post without replies. Any man can choose it, so replies being off never says a post was flagged.
    v.noReplies = !!s.x_noReplies;
    v.toggleNoReplies = () => logic.setState({ x_noReplies: !s.x_noReplies });
    if (host && typeof v.share === 'function') {
      const baseShare = v.share;
      v.share = () => {
        const body = (s.text ?? '').trim();
        const roomId = s.roomPick;
        // L609 (A5): his visibility pick goes with it (default: the wall, L619); the server decides who sees it
        const visibility = ({ Room: 'room', Public: 'public', Trusted: 'trusted' })[/** @type {'Room' | 'Public' | 'Trusted'} */ (s.visibility ?? 'Public')] ?? 'public';
        const post = { roomId, body, rally: !!s.reqRally, visibility, ...(s.x_noReplies ? { repliesClosed: true } : {}) };
        const out = baseShare();
        logic.setState({ x_cardOff: '' });
        if (body && roomId) {
          // F25: "sending" until the server says it has it; one that could not be sent leaves Home and his words go back in the box
          const id = logic.state.posts[0]?.id;
          const set = (/** @type {boolean} */ on) => logic.setState((/** @type {any} */ st) => ({ posts: st.posts.map((/** @type {any} */ p) => (p.id === id ? { ...p, pending: on } : p)) }));
          set(true);
          // L302: wait for the session check, or a post shared before it answers is silently never saved
          try {
            host.whenSessionKnown(() => {
              if (host.signedIn() || host.hintedOffline?.()) { host.savePost(post, id); return; }
              host.choiceNotSent();
              set(false); // a visitor trying the sample
            });
          } catch { /* the composer still closes */ }
        }
        logic.setState({ visibility: 'Public', x_noReplies: false }); // L619: the design resets to Room after Share; his next post starts on the wall again
        return out;
      };
    }
    return v;
  };

  if (host) {
    const baseGo = logic.go;
    logic.go = (/** @type {string} */ screen, /** @type {Record<string, unknown>} */ extra = {}) => {
      if ((screen === 'dms' || screen === 'dm') && host.signedIn()) { host.openInbox(); return; } // F17
      const from = logic.state.screen;
      if (screen === 'search' && from !== 'search') extra = { ...extra, x_searchQ: '' }; // L600: a fresh search starts empty
      if (from === 'consent' && screen === 'avatar' && !host.signedIn()) {
        host.requestJoin(
          { role: 'member', acks: [...logic.state.popia], consents: [...logic.state.consents] },
          () => baseGo(screen, extra)
        );
        return;
      }
      if (from === 'avatar' && screen === 'home') {
        // L302: the same wait (reached after sign-up, when the session is already known; guarded the same way regardless)
        const recipe = { ...logic.state.avSel };
        try { host.whenSessionKnown(() => { if (host.signedIn()) host.saveAvatar(recipe); else host.choiceNotSent(); }); } catch { /* the screen still moves on */ }
      }
      // the PROFESSIONAL path (E1 → E2): the account is created here, as an expert, with the notice
      // acknowledgements from A2; the four A2b switches are not shown to a professional and stay off
      if (from === 'pro1' && screen === 'pro2') {
        const p = logic.state.pro ?? {};
        const profile = { profession: p.profession ?? '', years: p.years ?? '', registration: p.reg ?? '', languages: [...(p.langs ?? [])] };
        if (!profile.profession || !profile.years) return baseGo(screen, extra); // the design lets him continue; the wall will say the file is incomplete
        const go = () => { host.saveExpertProfile(profile); baseGo(screen, extra); };
        if (!host.signedIn()) { host.requestJoin({ role: 'expert', acks: [...logic.state.popia], consents: [false, false, false, false] }, go); return; }
        go();
        return;
      }
      // opening a room loads its real posts; it does NOT join it (membership is explicit now)
      if (screen === 'room' && host.signedIn()) host.openRoom(extra.roomId ?? logic.state.roomId ?? ROOMS[0].id);
      return baseGo(screen, extra);
    };
  }
  return logic;
}

/**
 * L613 (N7): rooms opened from approved Fireside requests join the design's own ROOMS list (as the Better Man Journey room
 * does), so A11, A10, A18, search and the composer's room picker show them with no new screen. Only community ids (c-…);
 * never a Fireside id and never a clash with a design room. Names and descriptions only: never a member count.
 * @param {{ id: string, name: string, desc: string }[]} list
 */
export function addCommunityRooms(list) {
  for (const r of list ?? []) {
    if (!/^c-[0-9a-f]{10}$/.test(String(r.id)) || ROOMS.some((x) => x.id === r.id)) continue;
    ROOMS.push({ id: r.id, name: String(r.name), desc: String(r.desc ?? ''), avs: [] });
  }
}

/**
 * F26: his post did not go. His words go back in the composer exactly as he set them: a post for trusted men must never come
 * back as a public one. If he is writing the next one, it stays on Home as "Not posted" with Try again.
 * @param {any} logic
 * @param {{ roomId: string, body: string, rally?: boolean, visibility?: string, repliesClosed?: boolean }} post
 * @param {number | string | undefined} id
 */
export function putBack(logic, post, id) {
  logic.setState((/** @type {any} */ st) => {
    const busy = !!st.text?.trim();
    return {
      posts: st.posts.flatMap((/** @type {any} */ p) => (p.id !== id ? p : busy ? { ...p, failed: post } : [])),
      ...(busy ? {} : { text: post.body, roomPick: post.roomId, visibility: post.visibility === 'room' ? 'Room' : post.visibility === 'trusted' ? 'Trusted' : 'Public', x_noReplies: !!post.repliesClosed, reqRally: !!post.rally })
    };
  });
}

/**
 * Server feed -> the mock-up's own post shape, placed ABOVE the design's seeded (demo) posts.
 * Browser-only: it registers other men's handles in the design's PEOPLE table, which is
 * per-tab in the browser but shared across requests on the server.
 * @param {any} logic
 * @param {any[]} posts  FeedPost[] from /api/feed
 * @param {string} myHandle
 * @param {string | null} [next] F28: where the next page starts
 * @param {boolean} [older] these go below the ones he has
 * @param {number} [keptAt] F31: these are the ones his phone kept, from then
 */
export function applyFeed(logic, posts, myHandle, next = null, older = false, keptAt = 0) {
  if (typeof window === 'undefined') return;
  const noRing = bubbleStyles(logic).other.bg;
  const real = posts.map((p) => {
    const who = p.mine ? 'me' : 'u:' + p.handle;
    if (!p.mine) PEOPLE[who] = { name: p.handle, av: stockAvatar(p.handle), mood: noRing };
    const faces = (handles) => handles.filter((h) => h !== myHandle).map(stockAvatar);
    return {
      id: 'r:' + p.id, real: true, kept: !!keptAt, who, room: p.roomName, roomId: p.roomId, time: shortAgo(p.createdAt), text: p.body,
      // F4: null from the server means the author has not shown his counts to this reader
      countsHidden: p.respectN === null, respectN: (p.respectN ?? 0) - (p.myRespect ? 1 : 0), solN: (p.solidarityN ?? 0) - (p.mySolidarity ? 1 : 0),
      respectAvs: faces(p.respectBy ?? []), solAvs: faces(p.solidarityBy ?? []),
      // M5.3: the design's rally fields from the server's state
      // L625: sticker counts per category (label, n) for the redesign session's A4 card; never who sent them
      stickers: Array.isArray(p.stickers) ? p.stickers.map((/** @type {{ label: string, n: number }} */ x) => ({ label: String(x.label), n: x.n === null ? null : Number(x.n) })) : [],
      rally: !!p.rallyOpenedAt, rallyRequested: p.mine && p.myRallyRequest && !p.rallyOpenedAt,
      requestedBy: p.rallyOpenedAt ? (p.myRallyRequest && p.mine ? 'You asked for this rally' : p.rallyAsked ? `${p.rallyAsked} majita asked for this rally` : 'Opened by a moderator') : ''
    };
  });
  const reacted = { ...logic.state.reacted };
  const rallyReqs = { ...logic.state.rallyReqs };
  const savedIds = { ...(logic.state.savedIds ?? {}) };
  for (const p of posts) {
    reacted['r:' + p.id] = { respect: p.myRespect, sol: p.mySolidarity };
    rallyReqs['r:' + p.id] = { n: p.rallyAsked - (p.myRallyRequest ? 1 : 0), mine: p.myRallyRequest };
    savedIds['r:' + p.id] = !!p.mySaved;
  }
  // F25: his own just-shared post gives way to the saved one, so Respect, Save and replies on it are real
  const saved = (/** @type {any} */ x) => real.some((r) => r.id === x.savedAs);
  const old = older ? logic.state.posts.filter((/** @type {any} */ x) => x.real && !saved({ savedAs: x.id })) : []; // F28: older ones go below what he has
  const own = logic.state.posts.filter((/** @type {any} */ x) => !x.real && !saved(x)); // still sending, or not posted: his own stay on top
  logic.setState({ posts: [...own.filter((/** @type {any} */ x) => x.pending), ...old, ...real, ...own.filter((/** @type {any} */ x) => !x.pending)], reacted, rallyReqs, savedIds, x_feed: keptAt ? 'kept' : 'ready', x_keptAt: keptAt, x_next: next, ...(older ? {} : { x_older: '' }) });
}
