import retryCfg from '../../config/crisis-retry.v0.json';
/**
 * The on-device queue the approved device-storage policy promised (Gate 0.5,
 * docs/gate0/05-device-storage-policy.md): consent changes and daily check-ins that could not
 * reach the server are kept ENCRYPTED in IndexedDB (AES-GCM via WebCrypto, a NON-EXTRACTABLE
 * key stored alongside) and sent the next time the app opens with signal. Each item is deleted
 * the moment the server has answered it (L324 exception, ⟦OPEN-OPERATOR⟧: a help request refused only because his switch is
 * off is kept, marked as waiting for his answer, with a maximum age; see docs/gate0/05 row 13). G1 (gap report, 30 Sep): before this, a failed write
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
const DB = 'mcsa-queue';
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

/** @returns {Promise<IDBDatabase>} */
function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(ITEMS, { keyPath: 'id', autoIncrement: true });
      req.result.createObjectStore(KEYS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** L309: open the queue only if it already exists — reading or forgetting the hint never creates it (after log-out it
 * must stay gone). A new database would need an upgrade, which is aborted, so the open fails and nothing is made.
 * @returns {Promise<IDBDatabase>} */
async function openExisting() {
  // where the browser can list its databases, never even touch one that is not there (test review, L309)
  const list = indexedDB.databases ? await indexedDB.databases().catch(() => null) : null;
  if (list && !list.some((d) => d.name === DB)) throw new Error('no queue on this phone');
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB);
    req.onupgradeneeded = () => { req.transaction?.abort(); };
    req.onsuccess = () => resolve(req.result);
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

/** The session check said he is signed in: remember that on this phone (as a tag, never his handle). @param {string} handle */
export async function rememberSignedIn(handle) {
  if (!ownerOf(handle)) return;
  const db = await open();
  try {
    const tag = await tagOf(db, handle); // first: a transaction opened before an await has closed by the time it is used
    await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).put({ tag }, HINT));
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
    await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).add({ iv, ct }));
  } finally {
    db.close();
  }
}

/** @returns {Promise<number | null>} Q2: null when the queue cannot be opened: unknown, never "nothing waiting" */
export async function pending() {
  try {
    const db = await open();
    try { return await done(db.transaction(ITEMS).objectStore(ITEMS).count()); } finally { db.close(); }
  } catch { return null; }
}

/**
 * L324: rewrite one kept item in place, still encrypted (a fresh IV), e.g. to mark a help request as waiting for his answer.
 * @param {IDBDatabase} db @param {CryptoKey} k @param {number} id @param {Record<string, unknown>} msg
 */
async function rewrite(db, k, id, msg) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(msg))));
  // L324 gate: encrypt first (a transaction auto-commits across an await), then in ONE transaction write only if the item
  // is still there: his answer may have removed it while a send was in flight, and a blind put would bring it back
  const tx = db.transaction(ITEMS, 'readwrite');
  const store = tx.objectStore(ITEMS);
  const req = store.get(id);
  req.onsuccess = () => { if (req.result) store.put({ id, iv, ct }); };
  await new Promise((resolve, reject) => { tx.oncomplete = () => resolve(undefined); tx.onerror = tx.onabort = () => reject(tx.error); });
}

/**
 * Send what is waiting, in orderForFlush order (L92: crisis, consent, check-in; oldest first within each). `send(path, body)` returns 'sent' (the server answered —
 * accepted or definitively refused, e.g. consent withdrawn since) or 'retry' (no signal, timeout,
 * server error, signed out). The first 'retry' stops the flush and keeps the rest, in order.
 * L94: only items made by `owner` (the signed-in man) are sent; anyone else's are deleted unsent.
 * L315: 'after_consent' (his help request refused only because the server lacks a consent that is later in this queue)
 * keeps the item and asks once more, `last` = true, after the rest; the second answer is final.
 * L324: 'awaiting' (his help request refused only because his switch is off: he is being asked) keeps the item, marked.
 * @param {(path: string, body: any, last: boolean) => Promise<'sent' | 'retry' | 'after_consent' | 'awaiting'>} send
 * @param {string} owner
 * Q2: `left` is null when the queue cannot be opened: unknown, never "nothing waiting".
 * @returns {Promise<{ sent: number, left: number | null }>}
 */
export async function flush(send, owner) {
  const me = ownerOf(owner);
  if (!me) return { sent: 0, left: await pending() }; // nobody signed in: send nothing, keep everything
  let db;
  try { db = await open(); } catch { return { sent: 0, left: null }; }
  let sent = 0;
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    /** @type {string | null} L309: the signed-in man's tag, to match a request kept under the hint */
    let myTag = null;
    /** @type {Set<number>} L324 gate: copies waiting for his answer are not "waiting to be sent": never counted in `left` */
    const awaitingIds = new Set();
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
      if (msg.awaitingAnswer === true) { awaitingIds.add(it.id); continue; } // L324: waiting for HIS answer, never resent; his answer removes it
      readable.push({ id: it.id, path: msg.path, msg });
    }
    /** @type {{ id: number, path: string, body: Record<string, unknown>, msg: Record<string, unknown> }[]} L315: help requests to ask again after the rest */
    const later = [];
    let stopped = false;
    // L315 review: ask the help requests again as soon as the consent moves are sent — before any check-in, so a failing
    // check-in can never hold a help request back — and only if the kept copy is still here (the in-app attempt may have
    // settled it meanwhile: never a second ticket). The second answer is final, as before L315.
    const reask = async () => {
      while (later.length) {
        const l = /** @type {{ id: number, path: string, body: Record<string, unknown>, msg: Record<string, unknown> }} */ (later.shift());
        const still = await done(db.transaction(ITEMS).objectStore(ITEMS).get(l.id));
        if (!still) continue;
        const again = await send(l.path, l.body, true);
        if (again === 'retry') { later.length = 0; return false; }
        if (again === 'awaiting') { await rewrite(db, k, l.id, { ...l.msg, awaitingAnswer: true, awaitingSince: Date.now() }); awaitingIds.add(l.id); continue; } // L324
        await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(l.id));
        sent++;
      }
      return true;
    };
    for (const { id, msg } of orderForFlush(readable)) {
      if (later.length && msg.path !== '/api/crisis/tickets' && msg.path !== '/api/consent' && !(await reask())) { stopped = true; break; }
      const it = { id };
      const queuedSeconds = Math.max(0, Math.round((Date.now() - Number(msg.queuedAt || Date.now())) / 1000));
      // check-ins say how long they waited (G1); a help request says how long since he tapped (L93), without its raw time
      // L94: every queued write says whose it was; the server refuses one that is not the session's (409)
      let body = { ...msg.body, queuedBy: msg.owner };
      if (msg.path === '/api/checkin') body = { ...body, queuedSeconds };
      else if (msg.path === '/api/crisis/tickets') {
        const { tappedAt, answeredAt, ...rest } = body;
        body = { ...rest, attemptedSeconds: Math.max(0, Math.round((Date.now() - Number(tappedAt || msg.queuedAt || Date.now())) / 1000)) };
        // L324 gate: a kept Yes says when he SAID it, so his single-use consent is never dated to his first tap
        if (rest.askedNow === true && Number(answeredAt) > 0) body = { ...body, answeredSeconds: Math.max(0, Math.round((Date.now() - Number(answeredAt)) / 1000)) };
      }
      const answer = await send(msg.path, body, false);
      if (answer === 'retry') { stopped = true; break; }
      // L315: his help request went first (the canonical order), but the server does not have the consent he gave on
      // this phone yet — it is later in this same queue. Keep it, and ask once more after the rest has been sent.
      if (answer === 'after_consent') { later.push({ id: it.id, path: msg.path, body, msg }); continue; }
      // L324: refused only because his switch is off: he is being asked; the copy stays, marked, until he answers
      if (answer === 'awaiting') { await rewrite(db, k, it.id, { ...msg, awaitingAnswer: true, awaitingSince: Date.now() }); awaitingIds.add(it.id); continue; }
      await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id));
      sent++;
    }
    if (!stopped) await reask(); // nothing came after the consent moves (or there were none)
    const ids = /** @type {number[]} */ (await done(db.transaction(ITEMS).objectStore(ITEMS).getAllKeys()));
    return { sent, left: ids.filter((id) => !awaitingIds.has(id)).length };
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
  const db = await openExisting();
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    for (const it of items) {
      try {
        const iv = /** @type {BufferSource} */ (/** @type {unknown} */ (it.iv)), ct = /** @type {BufferSource} */ (/** @type {unknown} */ (it.ct));
        const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, ct)));
        if (msg.awaitingAnswer === true) continue; // L324: waiting for his answer, not "saved, not sent yet"
        out[msg.path] = (out[msg.path] ?? 0) + 1;
      } catch { out['?'] = (out['?'] ?? 0) + 1; /* unreadable: counted, never taken as sent */ }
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
 * L324: the in-app attempt was answered "ask" (his switch is off on the server): keep his kept help request, marked as
 * waiting for his answer, so it is never resent and a page that dies before he answers loses nothing.
 * @param {string} ref the request's clientRef
 */
export async function markAwaiting(ref) {
  const db = await open();
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: /** @type {BufferSource} */ (/** @type {unknown} */ (it.iv)) }, k, /** @type {BufferSource} */ (/** @type {unknown} */ (it.ct))))); } catch { continue; }
      if (msg.path === '/api/crisis/tickets' && msg.body?.clientRef === ref) await rewrite(db, k, it.id, { ...msg, awaitingAnswer: true, awaitingSince: Date.now() });
    }
  } finally {
    db.close();
  }
}

/**
 * L324: his help requests waiting for his answer (asked on the next open: "Take him to help"). Only his own, never
 * another man's. Empty when there is no queue or it cannot be read.
 * @param {string} owner the signed-in man's handle @returns {Promise<{ ref: string, tappedAt: number }[]>}
 */
export async function awaitingAnswers(owner) {
  const me = ownerOf(owner);
  if (!me) return [];
  let db;
  try { db = await openExisting(); } catch { return []; }
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    /** @type {{ ref: string, tappedAt: number }[]} */
    const out = [];
    /** @type {string | null} */
    let myTag = null;
    const maxAgeMs = Number(retryCfg.awaitingAnswerMaxHours) * 3600_000 || 0;
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: /** @type {BufferSource} */ (/** @type {unknown} */ (it.iv)) }, k, /** @type {BufferSource} */ (/** @type {unknown} */ (it.ct))))); } catch { continue; }
      if (msg.awaitingAnswer !== true || msg.path !== '/api/crisis/tickets' || typeof msg.body?.clientRef !== 'string') continue;
      // L324 gate: a copy kept under the offline hint (L309) has a tag, not an owner: his if the tag matches, as in flush
      let owner = msg.owner;
      if (owner === undefined && typeof msg.ownerTag === 'string') { if (myTag === null) myTag = await tagOf(db, me); if (msg.ownerTag === myTag) owner = me; }
      if (owner !== me) continue;
      // ⟦OPEN-OPERATOR⟧ a copy waiting longer than the configured maximum is deleted unasked (config/crisis-retry.v0.json)
      const since = Number(msg.awaitingSince) || Number(msg.queuedAt) || 0;
      if (maxAgeMs > 0 && Date.now() - since > maxAgeMs) { await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); continue; }
      out.push({ ref: msg.body.clientRef, tappedAt: Number(msg.body.tappedAt) || Number(msg.queuedAt) || Date.now() });
    }
    return out;
  } catch { return []; } finally {
    db.close();
  }
}

/**
 * L324 gate: the server now says his Crisis-features switch is ON (he turned it on since the refusal): his copies waiting
 * for an answer no longer wait on him. The mark is taken off, so the next flush sends them as ordinary requests (the
 * server reads his standing consent at that send). Only his own. @param {string} owner @returns {Promise<number>}
 */
export async function unmarkAwaiting(owner) {
  const me = ownerOf(owner);
  if (!me) return 0;
  let db;
  try { db = await openExisting(); } catch { return 0; }
  let n = 0;
  try {
    const k = await key(db);
    /** @type {{ id: number, iv: Uint8Array, ct: Uint8Array }[]} */
    const items = await done(db.transaction(ITEMS).objectStore(ITEMS).getAll());
    /** @type {string | null} */
    let myTag = null;
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: /** @type {BufferSource} */ (/** @type {unknown} */ (it.iv)) }, k, /** @type {BufferSource} */ (/** @type {unknown} */ (it.ct))))); } catch { continue; }
      if (msg.awaitingAnswer !== true || msg.path !== '/api/crisis/tickets') continue;
      let owner = msg.owner;
      if (owner === undefined && typeof msg.ownerTag === 'string') { if (myTag === null) myTag = await tagOf(db, me); if (msg.ownerTag === myTag) owner = me; }
      if (owner !== me) continue;
      const { awaitingAnswer: _a, awaitingSince: _s, ...rest } = msg;
      await rewrite(db, k, it.id, rest);
      n++;
    }
  } catch { /* unreadable: nothing changed */ } finally { db.close(); }
  return n;
}

/** Log-out and deletion: the queue and its key go with everything else user-linked. */
export function wipe() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(DB);
      req.onsuccess = req.onerror = req.onblocked = () => resolve(undefined);
    } catch { resolve(undefined); }
  });
}
