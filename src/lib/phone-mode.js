// R3 — phone modes. The operator, 19 Oct: "Best experience / Offline-ready / Battery saver, his choice, with the
// trade-off shown on every switch. Help always works, in every mode." 6 Nov: photography in Best experience only;
// Offline-ready and Battery saver keep plain tones. Words: the 19 Oct record (MCSA_Research_Programme_and_AI_DDIL_v1.md,
// Part C), ⟦COPY-UNREVIEWED⟧. Kept on this phone only, like the theme; the inline theme-boot script in src/app.html applies it before first paint.
// Built: the choice, the trade-off on every option, photographs and the handwritten font only in Best experience, and no
// motion in Battery saver. NOT built yet: Offline-ready's wider "get ready" saving and Battery saver's sync-only-on-open.
// Operator, 11 Nov ("True today + 'Coming'"): each mode says only what it does today; the planned behaviour is shown on
// its own line marked "Coming" (⟦COPY-UNREVIEWED⟧). BUILT is the one switch: when a behaviour lands, set its flag true
// and move its words out of "coming" (tests/unit/phone-mode.test.ts refuses any claim whose flag is false).
export const MODE_KEY = 'mcsa.mode.v1';

export const BUILT = /** @type {const} */ ({ prefetch: false, syncOnOpen: false, sound: false, freshness: false });

export const MODES = /** @type {const} */ ([
  { id: 'best', name: 'Best experience', gets: 'Photos and the handwritten headline font, with gentle motion.', tradeOff: 'Uses more data: the photos and one font download once, then stay on the phone.', coming: null },
  { id: 'offline', name: 'Offline-ready', gets: 'No photos and no handwritten font, so less data.', tradeOff: 'Plainer to look at.', coming: 'Coming: saves more to the phone before signal drops, and catches up the moment it returns.' },
  { id: 'saver', name: 'Battery saver', gets: 'No photos, no handwritten font and no motion.', tradeOff: 'Plainer and stiller to look at.', coming: 'Coming: catches up only when you open the app.' }
]);

/** @typedef {'best' | 'offline' | 'saver'} ModeId */

/** @param {{ getItem(k: string): string | null } | undefined} [storage] @returns {ModeId} */
export function readMode(storage = globalThis.localStorage) {
  try { const m = storage?.getItem(MODE_KEY); return m === 'offline' || m === 'saver' ? m : 'best'; } catch { return 'best'; }
}

/**
 * @param {ModeId} mode
 * @param {{ setItem(k: string, v: string): void, removeItem(k: string): void } | undefined} [storage]
 * @param {{ documentElement?: { setAttribute(k: string, v: string): void, removeAttribute(k: string): void } } | undefined} [doc]
 * @returns {boolean} whether the phone kept the choice
 */
export function setMode(mode, storage = globalThis.localStorage, doc = globalThis.document) {
  const keep = mode === 'offline' || mode === 'saver';
  const el = doc?.documentElement;
  if (el) { if (keep) el.setAttribute('data-mode', mode); else el.removeAttribute('data-mode'); }
  try {
    if (keep) storage?.setItem(MODE_KEY, mode); else storage?.removeItem(MODE_KEY);
    return Boolean(storage);
  } catch { return false; }
}

/** @param {ModeId} mode */
export const photosAllowed = (mode) => mode === 'best';
