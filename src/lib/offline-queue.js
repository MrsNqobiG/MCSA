/**
 * The on-device queue the approved device-storage policy promised (Gate 0.5,
 * docs/gate0/05-device-storage-policy.md): consent changes and daily check-ins that could not
 * reach the server are kept ENCRYPTED in IndexedDB (AES-GCM via WebCrypto, a NON-EXTRACTABLE
 * key stored alongside) and sent the next time the app opens with signal. Each item is deleted
 * the moment the server has answered it, but for one: a help request it refused for want of his yes stays until he has answered (kept-ask.js). G1 (gap report, 30 Sep): before this, a failed write
 * was dropped silently.
 *
 * L93 (F-009 B; operator approved 17 Oct, ledger L88 — this changes the Gate 0.5 storage policy as recorded there):
 * his "I'm not safe" request to the on-call team is queued too, encrypted like the rest, and sent FIRST (L92 order).
 * It is still never shown as sent until the server says so (benchmark register §10; canonical 7 Nov).
 *
 * What it is NOT:
 *  - never the help card or the numbers: those need nothing from this queue. Only the paths in QUEUEABLE may be queued.
 *  - never reliant on Background Sync (Safari and Firefox lack it): it flushes on app open and
 *    on the browser's own `online` event, no polling.
 *  - never sent under another man's name (L94; pre-mortem B3): each item records who made it (his handle, inside the
 *    encryption), and the flush drops — never sends — anything that is not the signed-in man's. If someone else signs
 *    in on this phone before signal returns, what the first man left unsent is deleted, not delivered as the second.
 *  - not protection from someone holding the unlocked phone: any script on this origin can use
 *    the key. It keeps the values unreadable in the browser's files, backups and dev tools'
 *    storage view. That is the whole claim.
 */
import { QUEUE as DB, SPARE, cookieMan, makeMark, markNow, openedAt, opening, settled, tagOf as manTag, unchanged, whose, wipeDb } from './private-wipe.js';

const ITEMS = 'items';
const KEYS = 'keys';
export const QUEUEABLE = Object.freeze(['/api/crisis/tickets', '/api/consent', '/api/checkin']);

/**
 * L92 — Step-up item 2 (operator 29 Oct; canonical 7 Nov "the queue order (crisis → consent → check-in)"): when
 * signal returns, a help request goes first, then consent changes (a check-in is refused without the consent he gave
 * offline), then check-ins; within one kind, oldest first. The crisis rank is here before the crisis path is
 * queueable (F-009, the next Step-up item), so that the order is fixed before that path can join the queue.
 */
export const PRIORITY = Object.freeze({ '/api/crisis/tickets': 0, '/api/consent': 1, '/api/checkin': 2 });
const rank = (path) => (Object.prototype.hasOwnProperty.call(PRIORITY, path) ? PRIORITY[path] : Number.MAX_SAFE_INTEGER);

/**
 * The flush order: by kind (PRIORITY), then oldest first. Returns a new array.
 * @template {{ id: number, path: string }} T @param {T[]} items @returns {T[]}
 */
export function orderForFlush(items) {
  return [...items].sort((a, b) => rank(a.path) - rank(b.path) || a.id - b.id);
}

const STORE_MS = 5000, STEP_MS = 250;
/**
 * The phone's store has this long to answer one step; one that never does would hold whoever asked, and his request with them. Every step of this file goes
 * through here. Counted in small steps, so that a phone that slept meanwhile has not used the time up at one stroke when it wakes.
 * @template T @param {Promise<T>} asked @param {() => void} [late] what is undone then, so that nothing lands after it was given up @param {number} [ms] @returns {Promise<T>}
 */
export function inTime(asked, late = () => {}, ms = STORE_MS) {
  let t = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);
  return Promise.race([asked, new Promise((/** @type {(v: T) => void} */ _, no) => {
    const wait = (/** @type {number} */ left) => { t = setTimeout(() => { if (left > STEP_MS) wait(left - STEP_MS); else { try { late(); } catch { /* it is over already */ } no(new Error('the store did not answer')); } }, STEP_MS); };
    wait(ms);
  })]).finally(() => clearTimeout(t));
}

const NONE = 'no queue on this phone';
const MEND_MS = 1000;
/** L795: what a log-out left here goes before anything is read or kept. Not for long: his request is sent without a kept copy sooner than held up. */
const cleanSlate = async () => { if (!(await settled(DB, MEND_MS))) throw new Error('could not clear the old queue'); };
/** @param {IDBDatabase} db */
const whole = (db) => db.objectStoreNames.contains(ITEMS) && db.objectStoreNames.contains(KEYS);

/**
 * F163: a queue with no tables (F133 found such stores) could keep nothing, his request for help included. The next version adds what
 * is missing, in one step. Never by deleting, as F133 does: a delete could take what another tab has just kept in a mended queue.
 * That is why nothing here names a version: a mended queue has a higher one.
 * @param {number} [version] only to mend @returns {Promise<IDBDatabase>}
 */
async function open(version) {
  if (!version) await cleanSlate();
  // another tab is holding the store, or it never answers: nothing waits for it longer than this, and one that opens late is closed again
  let late = false;
  return inTime(new Promise((resolve, reject) => {
    const req = opening(DB, version ? indexedDB.open(DB, version) : indexedDB.open(DB));
    req.onupgradeneeded = () => {
      const has = req.result.objectStoreNames;
      if (!has.contains(ITEMS)) req.result.createObjectStore(ITEMS, { keyPath: 'id', autoIncrement: true });
      if (!has.contains(KEYS)) req.result.createObjectStore(KEYS);
    };
    req.onsuccess = () => {
      const db = req.result;
      if (!late && whole(db)) { resolve(db); return; }
      db.close();
      if (!late && !version) resolve(open(db.version + 1));
      else reject(new Error('could not mend the queue'));
    };
    req.onerror = () => reject(req.error);
  }), () => { late = true; }, version ? MEND_MS : STORE_MS);
}

/** The names of the stores on this phone; null where the browser can't list them. @returns {Promise<(string | undefined)[] | null>} */
const listed = async () => (indexedDB.databases ? (await inTime(indexedDB.databases())).map((d) => d.name) : null);

/** L309: open the queue only if it already exists — reading or forgetting the hint never creates it (after log-out it
 * must stay gone). A new database would need an upgrade, which is aborted, so the open fails and nothing is made.
 * F163: one with no tables holds nothing, so it is the same as none; the next write mends it.
 * @returns {Promise<IDBDatabase>} */
async function openExisting() {
  await cleanSlate();
  // where the browser can list its databases, never even touch one that is not there (test review, L309)
  const list = await listed().catch(() => null);
  if (list && !list.includes(DB)) throw new Error(NONE);
  let late = false;
  return inTime(new Promise((resolve, reject) => {
    const req = opening(DB, indexedDB.open(DB));
    req.onupgradeneeded = () => { req.transaction?.abort(); };
    req.onsuccess = () => { if (!late && whole(req.result)) { resolve(req.result); return; } req.result.close(); reject(new Error(NONE)); };
    req.onerror = () => reject(req.error);
  }), () => { late = true; });
}

/** One step of the store. Given up: its transaction is undone, so nothing is written after whoever asked was told that it was not.
 *  @template T @param {IDBRequest<T>} req @returns {Promise<T>} */
const done = (req) => inTime(new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }), () => req.transaction?.abort());
/** One write. Settles only once the change is really on the phone: a full phone can accept the request and still fail to keep it. Listened for in the turn the request is
 *  made, while its transaction is still open. @template T @param {IDBRequest<T>} req @returns {Promise<T>} */
const written = (req) => { const tx = /** @type {IDBTransaction} */ (req.transaction); return inTime(new Promise((resolve, reject) => { tx.oncomplete = () => resolve(req.result); req.onerror = () => reject(req.error); tx.onabort = () => reject(tx.error ?? new Error('not kept')); }), () => tx.abort()); };
/** @param {IDBDatabase} db */
const openedNow = (db) => inTime(openedAt(db));
/** @param {IDBTransaction} tx @param {unknown} was */
const still = (tx, was) => inTime(unchanged(tx, was), () => tx.abort());

/**
 * L309 review: the first key made wins. Two callers racing on a phone with no key yet each make one; with put() the
 * second overwrote the first, so what was sealed (or tagged) under the first could no longer be opened (or matched) and
 * was deleted as garbage. add() refuses the second; that caller reads back the winner.
 * @param {IDBDatabase} db @param {string} name @param {() => Promise<CryptoKey>} make @returns {Promise<CryptoKey>}
 */
async function keyNamed(db, name, make) {
  const was = await openedNow(db), existing = await done(db.transaction(KEYS).objectStore(KEYS).get(name));
  if (existing) return existing;
  const k = await make(), tx = db.transaction(KEYS, 'readwrite');
  try { await still(tx, was); await written(tx.objectStore(KEYS).add(k, name)); return k; } // F276: none is put in a store that was emptied meanwhile
  catch (e) { const theirs = await done(db.transaction(KEYS).objectStore(KEYS).get(name)); if (theirs) return theirs; throw e; } // none there: the phone would not keep ours
}

/** @param {IDBDatabase} db @returns {Promise<CryptoKey>} */
const key = (db) => keyNamed(db, 'k', () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));

/**
 * F276: what is waiting and the key it was sealed with, read in ONE step, so nothing is ever seen without its key and taken for unreadable
 * (flush deletes that): he may press "I'm not safe" in another tab at this moment. No key: nothing is here. Whoever only reads makes no
 * key, so an emptied queue stays empty.
 * @param {IDBDatabase} db @returns {Promise<{ k: CryptoKey, items: { id: number, iv: Uint8Array, ct: Uint8Array }[] }>}
 */
async function sealed(db) {
  const tx = db.transaction([ITEMS, KEYS]);
  const [k, items] = await Promise.all([done(tx.objectStore(KEYS).get('k')), done(tx.objectStore(ITEMS).getAll())]);
  return { k, items };
}

/** who an item belongs to: his handle, case-folded (handles are unique without regard to case) */
const ownerOf = (handle) => String(handle ?? '').trim().toLowerCase();

/**
 * L309 — the offline session hint (operator, 10 Nov: "Yes, build it"). With no signal at start-up the session check
 * fails, so the phone cannot know who is signed in; the hint says "someone was signed in on this phone". It holds:
 *  - no secret: never the session token (that stays in the httpOnly cookie, which no script can read);
 *  - no handle: only an HMAC tag of it, under a NON-EXTRACTABLE key kept in this same database. The tag lets the flush
 *    match a request kept offline to the man who signs in later (L94: never sent under another man's name), and is
 *    meaningless off this phone.
 * It lives in this database, so log-out, deletion and wipe() clear it with the queue. The server still decides
 * everything on arrival: the session cookie, queuedBy and consent checks are unchanged.
 */
const HINT = 'hint';
/** F310: the short hash of the man who has just come in, from the server's own sign-in answer (server/named.ts), until this phone has written its hint for
 *  him. Closed before that and opened with no signal, this is all the phone knows, and it is newer than any hint. */
const justIn = () => { try { return /(?:^|; )mcsa_here=([0-9a-f]{16})(?:;|$)/.exec(document.cookie)?.[1] ?? ''; } catch { return ''; } };
const hereNoMore = () => { try { document.cookie = 'mcsa_here=; path=/; max-age=0; secure; samesite=strict'; } catch { /* no cookies here */ } };
const EARLY = 'n'; // F63: the encrypted note static/early-help.js leaves
const TAG_KEY = 'h';
/** @param {IDBDatabase} db @returns {Promise<CryptoKey>} */
function tagKey(db) {
  return keyNamed(db, TAG_KEY, () => crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']));
}
/** @param {IDBDatabase} db @param {string} handle @returns {Promise<string>} */
async function tagOf(db, handle) {
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', await tagKey(db), new TextEncoder().encode(ownerOf(handle))));
  return Array.from(mac, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * The session check said he is signed in: remember that on this phone (as a tag, never his handle).
 * F287: the phone can be slow to open the queue. If he logs out in another tab meanwhile, a hint written now would stay, and the next person's
 * "I'm not safe" with no signal would be kept as his. So the phone's marker, which every log-out takes away, is asked again after the queue's
 * own mark is read. The first Home after a sign-in finds none, so one is made first: he is signed in, the server just said so. @param {string} handle
 */
export async function rememberSignedIn(handle) {
  if (!ownerOf(handle)) return;
  const life = makeMark(); pageOf = { man: ownerOf(handle), life };
  const db = await open();
  try {
    const was = await openedNow(db);
    if (markNow() !== life) throw new Error('logged out meanwhile'); // before the tag: its key would be written too
    const tag = await tagOf(db, handle);
    await key(db); // F276: made here on purpose: static/early-help.js can keep "I'm not safe", pressed before the app runs, only with a key that is there
    const tx = db.transaction(KEYS, 'readwrite'); // the tag first: a transaction opened before an await has closed by the time it is used
    await still(tx, was);
    await written(tx.objectStore(KEYS).put({ tag }, HINT));
    if (justIn() && justIn() === await manTag(ownerOf(handle))) hereNoMore(); // the hint says it from now on; another man's, just come in, stays
  } finally { db.close(); }
}

/** The session check said nobody is signed in (a real answer, not a failure): forget the hint. */
export async function forgetSignedIn() {
  hereNoMore();
  let db;
  try { db = await openExisting(); } catch { return; } // no queue on this phone: no hint to forget
  try { await written(db.transaction(KEYS, 'readwrite').objectStore(KEYS).delete(HINT)); } finally { db.close(); }
}

/** Was someone signed in on this phone when the session check last answered? false if storage is unavailable. */
export async function signedInHint() {
  if (justIn()) return true;
  try {
    const db = await openExisting();
    try { const h = await done(db.transaction(KEYS).objectStore(KEYS).get(HINT)); return typeof h?.tag === 'string' && h.tag.length > 0; } finally { db.close(); }
  } catch { return false; }
}

/** the man this page last heard is signed in, and the phone's marker then. @type {{ man: string, life: string | null }} */
let pageOf = { man: '', life: null };
/** He has logged out in another tab since the marker was `life`. Gone: yes. Another one: two tabs of his may each have made the first, or he is back
 *  himself; refusing his own copy is the worse fault, so then it counts who is here now. @param {string | null} life @param {string} man */
async function loggedOut(life, man) {
  const now = markNow();
  if (!life || now === life) return false;
  if (!now || !man) return true;
  const w = whose(); return (cookieMan() ?? w.men[w.now]) !== await manTag(man);
}

/** F304: MCSA says nobody is signed in. Did he log out on this phone (then nothing with his name stays on it), or did his session merely end
 *  (then his kept request stays his, F300)? The marker says so; where the phone could keep none, its list of who is here does,
 *  which every log-out takes him off. Limit: a phone that keeps neither can't tell, and then the copy goes. @param {string} handle */
export async function loggedOutHere(handle) {
  const man = ownerOf(handle);
  if (await loggedOut(man && man === pageOf.man ? pageOf.life : null, man)) return true;
  if (markNow()) return false;
  const w = whose(); return (cookieMan() ?? w.men[w.now]) !== await manTag(man);
}

/**
 * Keep one write on the phone, encrypted. Refuses any path not in QUEUEABLE, and any write with no owner.
 * L309: with no owner known (no signal at start-up), ONLY his help request may be kept, and only under the hint's tag;
 * with no hint it is refused as before.
 * @param {string} path @param {unknown} body @param {string} owner the signed-in man's handle
 * @param {{ hinted?: boolean }} [opts]
 */
export async function enqueue(path, body, owner, opts = {}) {
  if (!QUEUEABLE.includes(path)) throw new Error('not queueable: ' + path);
  const byHint = !ownerOf(owner) && opts.hinted === true && path === '/api/crisis/tickets';
  if (!ownerOf(owner) && !byHint) throw new Error('not queueable without an owner');
  // he logged out in another tab: the phone was told to be cleared, and nothing of his is kept on it. The marker goes at every log-out before any store
  // does. None seen before proves nothing, so then only a man this page knows can be checked (pageOf)
  const life = markNow(), man = ownerOf(owner);
  if (await loggedOut(man && man === pageOf.man ? pageOf.life : null, man)) throw new Error('logged out meanwhile');
  const db = await open();
  try {
    const was = await openedNow(db);
    if (await loggedOut(life, man)) throw new Error('logged out meanwhile');
    /** @type {{ owner?: string, ownerTag?: string, ownerMan?: string }} */
    let who = { owner: ownerOf(owner) };
    const newest = byHint ? justIn() : '';
    if (newest) who = { ownerMan: newest }; // F310: never the hint then, it may be the last man's
    else if (byHint) {
      const h = await done(db.transaction(KEYS).objectStore(KEYS).get(HINT));
      if (typeof h?.tag !== 'string' || !h.tag) throw new Error('not queueable without an owner');
      who = { ownerTag: h.tag };
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify({ path, body, ...who, queuedAt: Date.now() }));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(db), plain));
    if (await loggedOut(life, man)) throw new Error('logged out meanwhile'); // asked last thing before the write
    const tx = db.transaction([ITEMS, KEYS], 'readwrite');
    await still(tx, was); // he logged out in another tab: this one's words are not kept after it
    const id = await written(tx.objectStore(ITEMS).add({ iv, ct }));
    if (await loggedOut(life, man)) { // it came as this was written: the copy is taken out again, and never called "saved"
      await written(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(id));
      throw new Error('logged out meanwhile');
    }
  } finally {
    db.close();
  }
}

/** How many writes are waiting on this phone (0 if storage is unavailable). */
async function pending() {
  try {
    const db = await open();
    try { return await done(db.transaction(ITEMS).objectStore(ITEMS).count()); } finally { db.close(); }
  } catch { return 0; }
}

/**
 * His answer about a help request kept on this phone, written into the kept copy itself (same place, same reference), so closing the
 * app now does not lose it. @param {unknown} ref @param {Record<string, unknown>} marks
 * @returns {Promise<boolean>} false: it is not there any more
 */
export async function markKept(ref, marks) {
  const db = await openExisting();
  try {
    const { k, items } = await sealed(db);
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, k, it.ct))); } catch { continue; }
      if (msg.path !== '/api/crisis/tickets' || msg.body?.clientRef !== ref) continue;
      msg.body = { ...msg.body, ...marks };
      const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(msg))));
      const store = db.transaction(ITEMS, 'readwrite').objectStore(ITEMS);
      if (!(await done(store.get(it.id)))) return false; // answered or cleared meanwhile: never put back
      await written(store.put({ ...it, iv, ct }));
      return true;
    }
    return false;
  } finally { db.close(); }
}

/**
 * How long ago a moment on this phone's clock was, in whole seconds, rounded down. Undefined when it lies ahead of the clock by
 * more than a minute, or is no time at all: the clock was changed meanwhile, so nobody can say how old it is. Never 0 then: 0
 * would tell the on-call team he pressed just now.
 * @param {unknown} at @returns {number | undefined}
 */
export function secondsSince(at) {
  const s = Math.floor((Date.now() - Number(at)) / 1000);
  return Number(at) > 0 && s >= -60 ? Math.max(0, s) : undefined;
}

/** When he said yes to a request he had pressed earlier: that yes has its own age. -1: nobody can say (the clock was changed). @param {unknown} yesAt */
export const saidAt = (yesAt) => yesAt === undefined ? {} : { yesSeconds: secondsSince(yesAt) ?? -1 };
/** When he pressed again, or somebody at his phone did, for a request that had no answer yet. Never a yes, so nothing about his consent is read from it. -1 as above. @param {unknown} pressedAt */
export const pressedAgo = (pressedAt) => pressedAt === undefined ? {} : { pressedSeconds: secondsSince(pressedAt) ?? -1 };
/** When somebody answered "I'm not him" about a request pressed earlier: never a yes of his, but there was a man at the phone then. -1 as above. @param {unknown} answeredAt */
export const answeredFor = (answeredAt) => answeredAt === undefined ? {} : { answeredSeconds: secondsSince(answeredAt) ?? -1 };

/**
 * What a kept item says when it is sent at last. A check-in (G1) and a consent answer (SG2) say how long they waited; a help
 * request says how long since he tapped (L93), without its raw time. L94: each says whose it was; the server refuses one that is
 * not the session's (409). Rounded DOWN (SG2): rounding up could date a "yes" just before the "no" it followed.
 * @param {{ path: string, queuedAt: number, owner: string, body?: Record<string, unknown> }} msg @returns {Record<string, unknown>}
 */
export function bodyToSend(msg) {
  const { tappedAt, yesAt, answeredAt, pressedAt, ...rest } = msg.body ?? {}, mine = { ...rest, queuedBy: msg.owner };
  if (msg.path !== '/api/crisis/tickets') {
    const waited = secondsSince(tappedAt || msg.queuedAt); // a switch says when he moved it: a line that hangs can hold that back for 12 seconds
    return { ...mine, ...(waited === undefined ? { ageUnknown: true } : { queuedSeconds: waited }) };
  }
  const since = secondsSince(tappedAt || msg.queuedAt);
  return { ...mine, ...saidAt(yesAt), ...answeredFor(answeredAt), ...pressedAgo(pressedAt), ...(since === undefined ? { ageUnknown: true } : { attemptedSeconds: since }) };
}

/**
 * Send what is waiting, in orderForFlush order (L92: crisis, consent, check-in; oldest first within each). `send(path, body)` returns 'sent' (the server answered —
 * accepted or definitively refused, e.g. consent withdrawn since) or 'retry' (no signal, timeout,
 * server error, signed out). The first 'retry' stops the flush and keeps the rest, in order.
 * L94: only items made by `owner` (the signed-in man) are sent; anyone else's are deleted unsent.
 * L315: 'after_consent' (his help request refused only because the server lacks a consent that is later in this queue)
 * keeps the item and asks once more, `last` = true, after the rest; the second answer is final.
 * 'ask' (it still lacks one): the item stays, the rest goes on, and he is asked (kept-ask.js). 'drop': he said no to it: it goes off the phone, unsent.
 * @param {(path: string, body: any, last: boolean) => Promise<'sent' | 'retry' | 'after_consent' | 'ask' | 'drop'>} send
 * @param {string} owner
 * @returns {Promise<{ sent: number, left: number, asked?: number, dropped?: number, broken?: true }>} asked: how many of those left wait only for his answer. broken: the
 *  store did not open, or failed or did not answer at some step, so nobody can say what is left: the page sends what it knows of itself (kept-send.js)
 */
export async function flush(send, owner) {
  const me = ownerOf(owner);
  if (!me) return { sent: 0, left: await pending() }; // nobody signed in: send nothing, keep everything
  let db;
  try { db = await open(); } catch { return { sent: 0, left: 0, broken: true }; }
  let sent = 0, asked = 0, dropped = 0, stuck = false;
  /** the ones that are still to go, as far as this round could read. Not one that is over and that the phone can't delete @type {Set<number>} */
  const toGo = new Set();
  /** One that the phone can't delete never holds back what waits behind it: his request for a person may be there. After the first such, no delete is waited for. @param {number} id */
  const gone = async (id) => {
    toGo.delete(id);
    const going = (async () => written(/** @type {IDBDatabase} */ (db).transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(id)))().catch(() => { stuck = true; });
    if (!stuck) await going;
  };
  try {
    const { k, items } = await sealed(db);
    /** @type {string | null} L309: the signed-in man's tag, to match a request kept under the hint */
    let myTag = null;
    // decrypt everything first, so the order is decided on what each item IS (its path), not when it was queued
    /** @type {{ id: number, path: string, msg: any }[]} */
    const readable = [];
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, k, it.ct))); }
      catch { await gone(it.id); continue; } // unreadable: never resend garbage
      if (!QUEUEABLE.includes(msg.path)) { await gone(it.id); continue; }
      // not his (or made before items had owners): never sent under the signed-in man's name
      // L309: kept under the hint (no owner known then) — his only if the tag of the signed-in man's handle matches
      if (msg.owner === undefined && typeof msg.ownerTag === 'string' && msg.path === '/api/crisis/tickets') {
        if (myTag === null) myTag = await tagOf(db, me);
        if (msg.ownerTag === myTag) msg.owner = me;
      }
      if (msg.owner === undefined && typeof msg.ownerMan === 'string' && msg.path === '/api/crisis/tickets' && msg.ownerMan === await manTag(me)) msg.owner = me; // F310
      if (msg.owner !== me) { await gone(it.id); continue; }
      readable.push({ id: it.id, path: msg.path, msg }); toGo.add(it.id);
    }
    /** He has turned Crisis features off, before he pressed or after, and that has not gone yet. The request goes first and the server still holds his older yes, so
     *  the request says it: he is asked, as with signal. A yes he gave to it after that no counts; where the clock can't say which came first, the yes does, since he
     *  was asked for it. @param {number} id @param {any} msg */
    const saidNo = (id, msg) => !msg.body?.notHim && readable.some((n) => isNo(n.path, n.msg.body) && !yesAfter(n.id < id, msg.body ?? {}, n.msg.body.tappedAt ?? n.msg.queuedAt));
    /** @type {{ id: number, path: string, body: Record<string, unknown> }[]} L315: help requests to ask again after the rest */
    const later = [];
    let stopped = false;
    // L315 review: ask the help requests again as soon as the consent moves are sent — before any check-in, so a failing
    // check-in can never hold a help request back — and only if the kept copy is still here (the in-app attempt may have
    // settled it meanwhile: never a second ticket). The second answer is final, as before L315.
    const reask = async () => {
      while (later.length) {
        const l = /** @type {{ id: number, path: string, body: Record<string, unknown> }} */ (later.shift());
        const still = await done(db.transaction(ITEMS).objectStore(ITEMS).get(l.id));
        if (!still) continue;
        const answer = await send(l.path, l.body, true);
        if (answer === 'retry') { later.length = 0; return false; }
        if (answer === 'ask') { asked++; continue; }
        if (answer === 'drop') dropped++; else sent++; // counted before the copy goes: it was sent, also where the store fails now
        await gone(l.id);
      }
      return true;
    };
    for (const { id, msg } of orderForFlush(readable)) {
      if (later.length && msg.path !== '/api/crisis/tickets' && msg.path !== '/api/consent' && !(await reask())) { stopped = true; break; }
      const it = { id };
      const body = { ...bodyToSend(msg), ...(msg.path === '/api/crisis/tickets' && saidNo(id, msg) ? { saidNo: true } : {}) };
      const answer = await send(msg.path, body, false);
      if (answer === 'retry') { stopped = true; break; }
      if (answer === 'ask') { asked++; continue; }
      // L315: his help request went first (the canonical order), but the server does not have the consent he gave on
      // this phone yet — it is later in this same queue. Keep it, and ask once more after the rest has been sent.
      if (answer === 'after_consent') { later.push({ id: it.id, path: msg.path, body }); continue; }
      if (answer === 'drop') dropped++; else sent++;
      await gone(it.id);
    }
    if (!stopped) await reask(); // nothing came after the consent moves (or there were none)
    if (stuck) return { sent, asked, left: toGo.size, broken: true };
    return { sent, asked, ...(dropped ? { dropped } : {}), left: await done(db.transaction(ITEMS).objectStore(ITEMS).count()) };
  } catch {
    return { sent, asked, left: toGo.size, broken: true };
  } finally {
    db.close();
  }
}

/** he turned Crisis features off @param {string} path @param {any} body */
const isNo = (path, body) => path === '/api/consent' && body?.purpose === 'crisis_features' && body.granted === false;
/** Did he say yes to this request after he turned Crisis features off? One asked in the moment and answered at once has the press itself for its time.
 *  @param {boolean} earlier the no was kept before the request @param {{ yesAt?: number, askedNow?: boolean, tappedAt?: number }} body @param {number} noAt */
function yesAfter(earlier, { yesAt, askedNow, tappedAt }, noAt) {
  const yes = yesAt ?? (askedNow ? tappedAt : undefined);
  return yes !== undefined && (earlier || secondsSince(noAt) === undefined || yes >= noAt);
}
/** The same, for what this page knows: does that no come after his newest word about this request? Where the clock can't say which came first, a yes he was asked for counts.
 *  @param {{ at: number, ahead: boolean }} no at 0: none @param {number | undefined} at @param {boolean} yes */
export const noStands = (no, at, yes) => no.at > 0 && !(at !== undefined && at >= no.at) && !(yes && (no.ahead || secondsSince(no.at) === undefined));
/** A switch-off of Crisis features that MCSA has not heard yet, for the page that opens now: whose, its reference and when. Null: none, or the phone can't be read.
 *  @returns {Promise<{ owner: string, ref: unknown, at: number, ahead: boolean } | null>} ahead: that time is later than the phone's clock says now, so the clock was put back since */
export async function keptNo() {
  let db;
  try { db = await openExisting(); } catch { return null; }
  try {
    const { k, items } = await sealed(db);
    let no = null;
    for (const { iv, ct } of items) try {
      const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, ct)));
      if (msg.path !== '/api/consent' || msg.body?.purpose !== 'crisis_features') continue;
      no = !isNo(msg.path, msg.body) ? null : // turned on again after it
        { owner: String(msg.owner ?? ''), ref: msg.body.clientRef, at: Math.min(Date.now(), Number(msg.body.tappedAt ?? msg.queuedAt)), ahead: secondsSince(msg.body.tappedAt ?? msg.queuedAt) === undefined }; // from ahead of the clock: now, or no yes could ever come after it
    } catch { /* unreadable */ }
    return no;
  } catch { return null; } finally { db.close(); }
}

/**
 * O4 loop 2: how many writes of each kind are still kept on this phone (read only; unreadable items are not counted).
 * @returns {Promise<Record<string, number>>}
 */
export async function keptByPath() {
  /** @type {Record<string, number>} */
  const out = {};
  // review: no database means nothing kept ONLY if none was ever made; any other failure throws, so "Sent." can never
  // stand on a queue that could not be read (the caller treats a throw as "try again")
  const list = await listed();
  if (list && !list.includes(DB)) return out;
  let db;
  try { db = await openExisting(); } catch (e) { if (list && e instanceof Error && e.message === NONE) return out; throw e; }
  try {
    const { k, items } = await sealed(db);
    for (const it of items) {
      try {
        const iv = /** @type {BufferSource} */ (/** @type {unknown} */ (it.iv)), ct = /** @type {BufferSource} */ (/** @type {unknown} */ (it.ct));
        const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, ct)));
        if (msg.body?.went) continue; // F336: the team has this one: only his name is still to come
        out[msg.path] = (out[msg.path] ?? 0) + 1;
      } catch { out['?'] = (out['?'] ?? 0) + 1; /* unreadable: counted, never taken as sent */ }
    }
    return out;
  } finally {
    db.close();
  }
}

/**
 * O6: which kept items count as a help request stuck on the phone, and how long each has waited since his first
 * tap.
 * Pure. @param {{ id: number, msg: { path?: string, queuedAt?: number, body?: { tappedAt?: number, clientRef?: string, went?: boolean } } }[]} items
 * @param {number} now @returns {{ ref: string, ageSeconds: number | null }[]}
 */
export function helpAgesOf(items, now) {
  /** @type {{ ref: string, ageSeconds: number | null }[]} */
  const out = [];
  for (const { id, msg } of items) {
    if (msg?.path !== '/api/crisis/tickets' || msg.body?.went) continue; // F336: the team has that one, and only his name is still to come
    const at = Number(msg.body?.tappedAt || msg.queuedAt);
    const age = Math.round((now - at) / 1000);
    // ahead of the clock by more than the first step: the clock was changed, and the age is not known (help-stuck.js counts from there)
    if ((at > 0 && Number.isFinite(at)) || at === -1) out.push({ ref: String(msg.body?.clientRef ?? id), ageSeconds: at < 0 || age < -300 ? null : Math.max(0, age) }); // -1: the time of the press is not known
  }
  return out;
}

/**
 * O6: how long each help request kept on this phone has waited (read only; unreadable items are skipped). The page
 * turns an age into a coarse bucket for a content-free beacon; neither the id nor the time ever leaves the phone.
 * @returns {Promise<{ ref: string, ageSeconds: number | null }[]>}
 */
export async function keptHelpAges() {
  const list = await listed();
  if (list && !list.includes(DB)) return [];
  let db;
  try { db = await openExisting(); } catch (e) { if (list && e instanceof Error && e.message === NONE) return []; throw e; }
  try {
    const { k, items } = await sealed(db); // F276: whoever only looks makes no key
    /** @type {{ ref: string, ageSeconds: number | null }[]} */
    const out = [];
    for (const it of items) {
      try {
        const iv = /** @type {BufferSource} */ (/** @type {unknown} */ (it.iv)), ct = /** @type {BufferSource} */ (/** @type {unknown} */ (it.ct));
        const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, ct)));
        out.push(...helpAgesOf([{ id: it.id, msg }], Date.now()));
      } catch { /* unreadable: not counted */ }
    }
    return out;
  } finally {
    db.close();
  }
}

/**
 * L93: drop the kept copies that match (e.g. the help request the in-app attempts already delivered, by its ref).
 * @param {(path: string, body: any) => boolean} pred
 * @returns {Promise<number>} how many went. -1: the store did not open, so they may still be here. It throws where the store fails after that
 */
export async function removeWhere(pred) {
  let db, went = 0;
  try { db = await open(); } catch { return -1; }
  try {
    const { k, items } = await sealed(db);
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, k, it.ct))); } catch { continue; }
      if (pred(msg.path, msg.body)) { await written(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); went++; }
    }
    return went;
  } finally {
    db.close();
  }
}

/**
 * F63: was "I'm not safe" pressed on this phone before the app was running (static/early-help.js), by the man who is here
 * now, in the last few minutes? The note is deleted on reading, so he is asked once. Too old, unreadable or another man's:
 * deleted, and false. While nobody is known it stays until its time is up, and nothing is said.
 * @param {string} owner the signed-in man's handle, or '' @param {boolean} hinted no signal, but the hint says who was here
 * @param {number} minutes @param {boolean} [out] MCSA has said that nobody is signed in: whoever is here is asked, without a name, whoever pressed
 * @returns {Promise<false | { at: number | undefined }>} when he pressed; undefined: this phone's clock has been put back since
 */
export async function takeEarlyTap(owner, hinted, minutes, out = false) {
  const his = await takeSpareTap(owner, minutes, out), kept = takeKeptTap(owner, hinted, minutes, out);
  return his || kept; // he is asked at once: the queue can still be waiting for its old one to go
}

/**
 * May he still be asked about it? L948: his phone's clock may have been set right since he pressed. Put back, the time can't be used: then he is
 * asked if it is known who is here, and otherwise it goes, or a time far ahead would keep the note for as long. Limit: a clock put
 * forward past the minutes looks exactly like a note that is old, so then he is not asked.
 * @param {any} msg @param {number} minutes @param {boolean} known */
export const freshTap = (msg, minutes, known) => {
  if (!msg) return false;
  const s = secondsSince(msg.at);
  return s === undefined ? known : s <= minutes * 60;
};

/**
 * L826: the note kept beside the queue, because the last man's queue was still being deleted when he pressed. It is only for the man
 * whose short hash is in it, once the server has said it is him; until then it stays, and once its time is up it goes.
 * @param {string} owner @param {number} minutes @param {boolean} out @returns {Promise<false | { at: number | undefined }>}
 */
async function takeSpareTap(owner, minutes, out) {
  try {
    if (!(await settled(SPARE, MEND_MS))) return false;
    const list = await listed().catch(() => null);
    if (list && !list.includes(SPARE)) return false;
    let late = false;
    /** @type {IDBDatabase} */
    const db = await inTime(new Promise((ok, no) => {
      const req = opening(SPARE, indexedDB.open(SPARE));
      req.onupgradeneeded = () => { req.transaction?.abort(); }; // none here, and none is made
      req.onsuccess = () => { if (late) req.result.close(); else ok(req.result); }; req.onerror = () => no(req.error);
    }), () => { late = true; });
    let mine = /** @type {false | { at: number | undefined }} */ (false);
    try {
      const [k, note] = await Promise.all(['k', EARLY].map((n) => done(db.transaction(KEYS).objectStore(KEYS).get(n))));
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: note.iv }, k, note.ct))); } catch { /* none, or unreadable: it goes, below */ }
      const fresh = freshTap(msg, minutes, Boolean(ownerOf(owner)));
      if (fresh && !ownerOf(owner) && !out) return false;
      const tag = ownerOf(owner) ? await manTag(ownerOf(owner)) : '';
      const box = db.transaction(KEYS, 'readwrite').objectStore(KEYS);
      const still = await done(box.get(EARLY)); // two open pages: only one of them asks
      await done(box.delete(EARLY));
      mine = pressOf(msg, Boolean(still) && fresh && (out || msg.who === tag));
    } finally { db.close(); }
    void wipeDb(SPARE);
    return mine;
  } catch { return false; }
}

/** @param {any} msg @param {boolean} his @returns {false | { at: number | undefined }} */
const pressOf = (msg, his) => his && { at: secondsSince(msg.at) === undefined ? undefined : msg.at };

/** The note kept in the queue itself. @param {string} owner @param {boolean} hinted @param {number} minutes @param {boolean} out @returns {Promise<false | { at: number | undefined }>} */
async function takeKeptTap(owner, hinted, minutes, out) {
  let db;
  try { db = await openExisting(); } catch { return false; } // no queue on this phone: no note
  try {
    const keys = db.transaction(KEYS).objectStore(KEYS), [note, k] = await Promise.all([done(keys.get(EARLY)), done(keys.get('k'))]);
    if (!note) return false;
    let msg;
    try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: note.iv }, k, note.ct))); } catch { /* unreadable: deleted below */ }
    const fresh = freshTap(msg, minutes, Boolean(ownerOf(owner)) || hinted);
    if (fresh && !ownerOf(owner) && !out && (!hinted || justIn())) return false; // F310: the note names the hint's man, who may not be the one who has just come in: it waits
    const mine = ownerOf(owner) ? await tagOf(db, owner) : (await done(db.transaction(KEYS).objectStore(KEYS).get(HINT)))?.tag;
    const box = db.transaction(KEYS, 'readwrite').objectStore(KEYS);
    const still = await done(box.get(EARLY)); // two open pages: only one of them asks
    await done(box.delete(EARLY));
    return pressOf(msg, Boolean(still) && fresh && (out || (typeof mine === 'string' && msg.tag === mine)));
  } catch { return false; } finally { db.close(); }
}
