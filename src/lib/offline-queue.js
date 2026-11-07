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

/** @template T @param {IDBRequest<T>} req @returns {Promise<T>} */
const done = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

/** @param {IDBDatabase} db @returns {Promise<CryptoKey>} */
async function key(db) {
  const existing = await done(db.transaction(KEYS).objectStore(KEYS).get('k'));
  if (existing) return existing;
  const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await done(db.transaction(KEYS, 'readwrite').objectStore(KEYS).put(k, 'k'));
  return k;
}

/** who an item belongs to: his handle, case-folded (handles are unique without regard to case) */
const ownerOf = (handle) => String(handle ?? '').trim().toLowerCase();

/**
 * Keep one write on the phone, encrypted. Refuses any path not in QUEUEABLE, and any write with no owner.
 * @param {string} path @param {unknown} body @param {string} owner the signed-in man's handle
 */
export async function enqueue(path, body, owner) {
  if (!QUEUEABLE.includes(path)) throw new Error('not queueable: ' + path);
  if (!ownerOf(owner)) throw new Error('not queueable without an owner');
  const db = await open();
  try {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify({ path, body, owner: ownerOf(owner), queuedAt: Date.now() }));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(db), plain));
    await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).add({ iv, ct }));
  } finally {
    db.close();
  }
}

/** How many writes are waiting on this phone (0 if storage is unavailable). */
export async function pending() {
  try {
    const db = await open();
    try { return await done(db.transaction(ITEMS).objectStore(ITEMS).count()); } finally { db.close(); }
  } catch { return 0; }
}

/**
 * Send what is waiting, in orderForFlush order (L92: crisis, consent, check-in; oldest first within each). `send(path, body)` returns 'sent' (the server answered —
 * accepted or definitively refused, e.g. consent withdrawn since) or 'retry' (no signal, timeout,
 * server error, signed out). The first 'retry' stops the flush and keeps the rest, in order.
 * L94: only items made by `owner` (the signed-in man) are sent; anyone else's are deleted unsent.
 * @param {(path: string, body: any) => Promise<'sent' | 'retry'>} send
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
    // decrypt everything first, so the order is decided on what each item IS (its path), not when it was queued
    /** @type {{ id: number, path: string, msg: any }[]} */
    const readable = [];
    for (const it of items) {
      let msg;
      try { msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, k, it.ct))); }
      catch { await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); continue; } // unreadable: never resend garbage
      if (!QUEUEABLE.includes(msg.path)) { await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); continue; }
      // not his (or made before items had owners): never sent under the signed-in man's name
      if (msg.owner !== me) { await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id)); continue; }
      readable.push({ id: it.id, path: msg.path, msg });
    }
    for (const { id, msg } of orderForFlush(readable)) {
      const it = { id };
      const queuedSeconds = Math.max(0, Math.round((Date.now() - Number(msg.queuedAt || Date.now())) / 1000));
      // check-ins say how long they waited (G1); a help request says how long since he tapped (L93), without its raw time
      // L94: every queued write says whose it was; the server refuses one that is not the session's (409)
      let body = { ...msg.body, queuedBy: msg.owner };
      if (msg.path === '/api/checkin') body = { ...body, queuedSeconds };
      else if (msg.path === '/api/crisis/tickets') {
        const { tappedAt, ...rest } = body;
        body = { ...rest, attemptedSeconds: Math.max(0, Math.round((Date.now() - Number(tappedAt || msg.queuedAt || Date.now())) / 1000)) };
      }
      if ((await send(msg.path, body)) === 'retry') break;
      await done(db.transaction(ITEMS, 'readwrite').objectStore(ITEMS).delete(it.id));
      sent++;
    }
    return { sent, left: await done(db.transaction(ITEMS).objectStore(ITEMS).count()) };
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

/** Log-out and deletion: the queue and its key go with everything else user-linked. */
export function wipe() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.deleteDatabase(DB);
      req.onsuccess = req.onerror = req.onblocked = () => resolve(undefined);
    } catch { resolve(undefined); }
  });
}
