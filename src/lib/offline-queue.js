/**
 * The on-device queue the approved device-storage policy promised (Gate 0.5,
 * docs/gate0/05-device-storage-policy.md): consent changes and daily check-ins that could not
 * reach the server are kept ENCRYPTED in IndexedDB (AES-GCM via WebCrypto, a NON-EXTRACTABLE
 * key stored alongside) and sent the next time the app opens with signal. Each item is deleted
 * the moment the server has answered it. G1 (gap report, 30 Sep): before this, a failed write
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
import { QUEUE as DB, SPARE, makeMark, markNow, openedAt, opening, settled, tagOf as manTag, unchanged, wipeDb } from './private-wipe.js';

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
  return new Promise((resolve, reject) => {
    const req = opening(DB, version ? indexedDB.open(DB, version) : indexedDB.open(DB));
    // another tab is holding the store: his request must not wait for it (help-request.js sends only after this)
    let late = false;
    const timer = version ? setTimeout(() => { late = true; reject(new Error('could not mend the queue')); }, MEND_MS) : undefined;
    req.onupgradeneeded = () => {
      const has = req.result.objectStoreNames;
      if (!has.contains(ITEMS)) req.result.createObjectStore(ITEMS, { keyPath: 'id', autoIncrement: true });
      if (!has.contains(KEYS)) req.result.createObjectStore(KEYS);
    };
    req.onsuccess = () => {
      clearTimeout(timer);
      const db = req.result;
      if (!late && whole(db)) { resolve(db); return; }
      db.close();
      if (!late && !version) resolve(open(db.version + 1));
      else reject(new Error('could not mend the queue'));
    };
    req.onerror = () => { clearTimeout(timer); reject(req.error); };
  });
}

/** L309: open the queue only if it already exists — reading or forgetting the hint never creates it (after log-out it
 * must stay gone). A new database would need an upgrade, which is aborted, so the open fails and nothing is made.
 * F163: one with no tables holds nothing, so it is the same as none; the next write mends it.
 * @returns {Promise<IDBDatabase>} */
async function openExisting() {
  await cleanSlate();
  // where the browser can list its databases, never even touch one that is not there (test review, L309)
  const list = indexedDB.databases ? await indexedDB.databases().catch(() => null) : null;
  if (list && !list.some((d) => d.name === DB)) throw new Error(NONE);
  return new Promise((resolve, reject) => {
    const req = opening(DB, indexedDB.open(DB));
    req.onupgradeneeded = () => { req.transaction?.abort(); };
    req.onsuccess = () => { if (whole(req.result)) { resolve(req.result); return; } req.result.close(); reject(new Error(NONE)); };
    req.onerror = () => reject(req.error);
  });
}

/** @template T @param {IDBRequest<T>} req @returns {Promise<T>} */
const done = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

/**
 * L309 review: the first key made wins. Two callers racing on a phone with no key yet each make one; with put() the
 * second overwrote the first, so what was sealed (or tagged) under the first could no longer be opened (or matched) and
 * was deleted as garbage. add() refuses the second; that caller reads back the winner.
 * @param {IDBDatabase} db @param {string} name @param {() => Promise<CryptoKey>} make @returns {Promise<CryptoKey>}
 */
async function keyNamed(db, name, make) {
  const existing = await done(db.transaction(KEYS).objectStore(KEYS).get(name));
  if (existing) return existing;
  const k = await make();
  try { await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).add(k, name)); return k; }
  catch { return await done(db.transaction(KEYS).objectStore(KEYS).get(name)); }
}

/** @param {IDBDatabase} db @returns {Promise<CryptoKey>} */
const key = (db) => keyNamed(db, 'k', () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));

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
  const life = makeMark(), db = await open();
  try {
    const was = await openedAt(db);
    if (markNow() !== life) throw new Error('logged out meanwhile'); // before the tag: its key would be written too
    const tag = await tagOf(db, handle), tx = db.transaction(KEYS, 'readwrite'); // the tag first: a transaction opened before an await has closed by the time it is used
    await unchanged(tx, was);
    await done(tx.objectStore(KEYS).put({ tag }, HINT));
  } finally { db.close(); }
}

/** The session check said nobody is signed in (a real answer, not a failure): forget the hint. */
export async function forgetSignedIn() {
  let db;
  try { db = await openExisting(); } catch { return; } // no queue on this phone: no hint to forget
  try { await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).delete(HINT)); } finally { db.close(); }
}

/** Was someone signed in on this phone when the session check last answered? false if storage is unavailable. */
export async function signedInHint() {
  try {
    const db = await openExisting();
    try { const h = await done(db.transaction(KEYS).objectStore(KEYS).get(HINT)); return typeof h?.tag === 'string' && h.tag.length > 0; } finally { db.close(); }
  } catch { return false; }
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
  const db = await open();
  try {
    const was = await openedAt(db);
    /** @type {{ owner?: string, ownerTag?: string }} */
    let who = { owner: ownerOf(owner) };
    if (byHint) {
      const h = await done(db.transaction(KEYS).objectStore(KEYS).get(HINT));
      if (typeof h?.tag !== 'string' || !h.tag) throw new Error('not queueable without an owner');
      who = { ownerTag: h.tag };
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify({ path, body, ...who, queuedAt: Date.now() }));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(db), plain));
    const tx = db.transaction([ITEMS, KEYS], 'readwrite');
    await unchanged(tx, was); // he logged out in another tab: this one's words are not kept after it
    await done(tx.objectStore(ITEMS).add({ iv, ct }));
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
 * How long ago a moment on this phone's clock was, in whole seconds, rounded down. Undefined when it lies ahead of the clock by
 * more than a minute, or is no time at all: the clock was changed meanwhile, so nobody can say how old it is. Never 0 then: 0
 * would tell the on-call team he pressed just now.
 * @param {unknown} at @returns {number | undefined}
 */
export function secondsSince(at) {
  const s = Math.floor((Date.now() - Number(at)) / 1000);
  return Number(at) > 0 && s >= -60 ? Math.max(0, s) : undefined;
}

/**
 * What a kept item says when it is sent at last. A check-in (G1) and a consent answer (SG2) say how long they waited; a help
 * request says how long since he tapped (L93), without its raw time. L94: each says whose it was; the server refuses one that is
 * not the session's (409). Rounded DOWN (SG2): rounding up could date a "yes" just before the "no" it followed.
 * @param {{ path: string, queuedAt: number, owner: string, body?: Record<string, unknown> }} msg @returns {Record<string, unknown>}
 */
export function bodyToSend(msg) {
  const { tappedAt, ...rest } = msg.body ?? {}, mine = { ...rest, queuedBy: msg.owner };
  if (msg.path !== '/api/crisis/tickets') {
    const waited = secondsSince(msg.queuedAt);
    return { ...mine, ...(waited === undefined ? { ageUnknown: true } : { queuedSeconds: waited }) };
  }
  const since = secondsSince(tappedAt || msg.queuedAt);
  return { ...mine, ...(since === undefined ? { ageUnknown: true } : { attemptedSeconds: since }) };
}

/**
 * Send what is waiting, in orderForFlush order (L92: crisis, consent, check-in; oldest first within each). `send(path, body)` returns 'sent' (the server answered —
 * accepted or definitively refused, e.g. consent withdrawn since) or 'retry' (no signal, timeout,
 * server error, signed out). The first 'retry' stops the flush and keeps the rest, in order.
 * L94: only items made by `owner` (the signed-in man) are sent; anyone else's are deleted unsent.
 * L315: 'after_consent' (his help request refused only because the server lacks a consent that is later in this queue)
 * keeps the item and asks once more, `last` = true, after the rest; the second answer is final.
 * @param {(path: string, body: any, last: boolean) => Promise<'sent' | 'retry' | 'after_consent'>} send
 * @param {string} owner
 * @returns {Promise<{ sent: number, left: number }>}
 */
export async function flush(send, owner) {
  const me = ownerOf(owner);
  if (!me) return { sent: 0, left: await pending() }; // nobody signed in: send nothing, keep everything
  let db;
  try { db = await open(); } catch { return { sent: 0, left: 0 }; }
  let sent = 0;
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    /** @type {string | null} L309: the signed-in man's tag, to match a request kept under the hint */
    let myTag = null;
    // decrypt everything first, so the order is decided on what each item IS (its path), not when it was queued
    /** @type {{ id: number, path: string, msg: any }[]} */
    const readable = [];
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, k, it.ct))); }
      catch { await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); continue; } // unreadable: never resend garbage
      if (!QUEUEABLE.includes(msg.path)) { await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); continue; }
      // not his (or made before items had owners): never sent under the signed-in man's name
      // L309: kept under the hint (no owner known then) — his only if the tag of the signed-in man's handle matches
      if (msg.owner === undefined && typeof msg.ownerTag === 'string' && msg.path === '/api/crisis/tickets') {
        if (myTag === null) myTag = await tagOf(db, me);
        if (msg.ownerTag === myTag) msg.owner = me;
      }
      if (msg.owner !== me) { await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); continue; }
      readable.push({ id: it.id, path: msg.path, msg });
    }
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
        if ((await send(l.path, l.body, true)) === 'retry') { later.length = 0; return false; }
        await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(l.id));
        sent++;
      }
      return true;
    };
    for (const { id, msg } of orderForFlush(readable)) {
      if (later.length && msg.path !== '/api/crisis/tickets' && msg.path !== '/api/consent' && !(await reask())) { stopped = true; break; }
      const it = { id };
      const body = bodyToSend(msg);
      const answer = await send(msg.path, body, false);
      if (answer === 'retry') { stopped = true; break; }
      // L315: his help request went first (the canonical order), but the server does not have the consent he gave on
      // this phone yet — it is later in this same queue. Keep it, and ask once more after the rest has been sent.
      if (answer === 'after_consent') { later.push({ id: it.id, path: msg.path, body }); continue; }
      await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id));
      sent++;
    }
    if (!stopped) await reask(); // nothing came after the consent moves (or there were none)
    return { sent, left: await done(db.transaction(ITEMS).objectStore(ITEMS).count()) };
  } finally {
    db.close();
  }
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
  const list = indexedDB.databases ? await indexedDB.databases() : null;
  if (list && !list.some((d) => d.name === DB)) return out;
  let db;
  try { db = await openExisting(); } catch (e) { if (list && e instanceof Error && e.message === NONE) return out; throw e; }
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    for (const it of items) {
      try {
        const iv = /** @type {BufferSource} */ (/** @type {unknown} */ (it.iv)), ct = /** @type {BufferSource} */ (/** @type {unknown} */ (it.ct));
        const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, ct)));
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
 * Pure. @param {{ id: number, msg: { path?: string, queuedAt?: number, body?: { tappedAt?: number } } }[]} items
 * @param {number} now @returns {{ id: number, ageSeconds: number }[]}
 */
export function helpAgesOf(items, now) {
  /** @type {{ id: number, ageSeconds: number }[]} */
  const out = [];
  for (const { id, msg } of items) {
    if (msg?.path !== '/api/crisis/tickets') continue;
    const at = Number(msg.body?.tappedAt || msg.queuedAt);
    const age = Math.round((now - at) / 1000);
    // ahead of the clock by more than the first step: the clock was changed, and the age is not known. It counts as just stuck, never as new
    if (Number.isFinite(at) && at > 0) out.push({ id, ageSeconds: age < -300 ? 300 : Math.max(0, age) });
  }
  return out;
}

/**
 * O6: how long each help request kept on this phone has waited (read only; unreadable items are skipped). The page
 * turns an age into a coarse bucket for a content-free beacon; neither the id nor the time ever leaves the phone.
 * @returns {Promise<{ id: number, ageSeconds: number }[]>}
 */
export async function keptHelpAges() {
  const list = indexedDB.databases ? await indexedDB.databases() : null;
  if (list && !list.some((d) => d.name === DB)) return [];
  const db = await openExisting();
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    /** @type {{ id: number, ageSeconds: number }[]} */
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
 */
export async function removeWhere(pred) {
  let db;
  try { db = await open(); } catch { return; }
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, k, it.ct))); } catch { continue; }
      if (pred(msg.path, msg.body)) await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id));
    }
  } finally {
    db.close();
  }
}

/**
 * F63: was "I'm not safe" pressed on this phone before the app was running (static/early-help.js), by the man who is here
 * now, in the last few minutes? The note is deleted on reading, so he is asked once. Too old, unreadable or another man's:
 * deleted, and false. While nobody is known it stays until its time is up, and nothing is said.
 * @param {string} owner the signed-in man's handle, or '' @param {boolean} hinted no signal, but the hint says who was here
 * @param {number} minutes @returns {Promise<boolean>}
 */
export async function takeEarlyTap(owner, hinted, minutes) {
  const his = await takeSpareTap(owner, minutes), kept = takeKeptTap(owner, hinted, minutes);
  return his || kept; // he is asked at once: the queue can still be waiting for its old one to go
}

/**
 * L826: the note kept beside the queue, because the last man's queue was still being deleted when he pressed. It is only for the man
 * whose short hash is in it, once the server has said it is him; until then it stays, and once its time is up it goes.
 * @param {string} owner @param {number} minutes @returns {Promise<boolean>}
 */
async function takeSpareTap(owner, minutes) {
  try {
    if (!(await settled(SPARE, MEND_MS))) return false;
    const list = indexedDB.databases ? await indexedDB.databases().catch(() => null) : null;
    if (list && !list.some((d) => d.name === SPARE)) return false;
    /** @type {IDBDatabase} */
    const db = await new Promise((ok, no) => {
      const req = opening(SPARE, indexedDB.open(SPARE));
      req.onupgradeneeded = () => { req.transaction?.abort(); }; // none here, and none is made
      req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error);
    });
    let mine = false;
    try {
      const [k, note] = await Promise.all(['k', EARLY].map((n) => done(db.transaction(KEYS).objectStore(KEYS).get(n))));
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: note.iv }, k, note.ct))); } catch { /* none, or unreadable: it goes, below */ }
      const age = Date.now() - Number(msg?.at), fresh = age >= 0 && age <= minutes * 60_000;
      if (fresh && !ownerOf(owner)) return false;
      const tag = ownerOf(owner) ? await manTag(ownerOf(owner)) : '';
      const box = db.transaction(KEYS, 'readwrite').objectStore(KEYS);
      const still = await done(box.get(EARLY)); // two open pages: only one of them asks
      await done(box.delete(EARLY));
      mine = Boolean(still) && fresh && msg.who === tag;
    } finally { db.close(); }
    void wipeDb(SPARE);
    return mine;
  } catch { return false; }
}

/** The note kept in the queue itself. @param {string} owner @param {boolean} hinted @param {number} minutes @returns {Promise<boolean>} */
async function takeKeptTap(owner, hinted, minutes) {
  let db;
  try { db = await openExisting(); } catch { return false; } // no queue on this phone: no note
  try {
    const note = await done(db.transaction(KEYS).objectStore(KEYS).get(EARLY));
    if (!note) return false;
    let msg;
    try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: note.iv }, await key(db), note.ct))); } catch { /* unreadable: deleted below */ }
    const age = Date.now() - Number(msg?.at);
    const fresh = age >= 0 && age <= minutes * 60_000;
    if (fresh && !ownerOf(owner) && !hinted) return false;
    const mine = ownerOf(owner) ? await tagOf(db, owner) : (await done(db.transaction(KEYS).objectStore(KEYS).get(HINT)))?.tag;
    const box = db.transaction(KEYS, 'readwrite').objectStore(KEYS);
    const still = await done(box.get(EARLY)); // two open pages: only one of them asks
    await done(box.delete(EARLY));
    return Boolean(still) && fresh && typeof mine === 'string' && msg.tag === mine;
  } catch { return false; } finally { db.close(); }
}
