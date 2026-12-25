// R3 — phone modes. The operator, 19 Oct: "Best experience / Offline-ready / Battery saver, his choice, with the
// trade-off shown on every switch. Help always works, in every mode." 6 Nov: photography in Best experience only;
// Offline-ready and Battery saver keep plain tones. Words: the 19 Oct record (MCSA_Research_Programme_and_AI_DDIL_v1.md,
// Part C), ⟦COPY-UNREVIEWED⟧. Kept on this phone only, like the theme; static/theme-boot.js applies it before first paint.
// Operator, 11 Nov ("True today + 'Coming'"): each mode says only what it does today; anything planned sits on its own line
// marked "Coming" (⟦COPY-UNREVIEWED⟧). BUILT is the one switch (tests/unit/phone-mode.test.ts refuses a claim whose flag is false).
// F44 (N113, ST-01, ST-02, 23 Dec 2026): Offline-ready saves the calm tools ahead (save-ahead.ts); Battery saver lets posts wait for
// the next open (post-store.ts sendAll); and he can fine-tune the five parts of a mode ("Your mix").
export const MODE_KEY = 'mcsa.mode.v1';
export const MIX_KEY = 'mcsa.mix.v1';

export const BUILT = /** @type {const} */ ({ prefetch: true, syncOnOpen: true, sound: true, freshness: false });

export const MODES = /** @type {const} */ ([
  { id: 'best', name: 'Best experience', gets: 'Photos and the handwritten headline font, with gentle motion.', tradeOff: 'Uses more data: the photos and one font download once, then stay on the phone.', coming: null },
  { id: 'offline', name: 'Offline-ready', gets: 'Every calm tool saved on this phone, so it opens with no signal. No photos and no handwritten font.', tradeOff: 'Plainer to look at. Saving the tools uses a little data after each update.', coming: null },
  { id: 'saver', name: 'Battery saver', gets: 'No photos, no handwritten font and no motion. The app does less in the background.', tradeOff: 'Plainer and stiller. A post written with no signal may wait until you next open MCSA.', coming: null }
]);

/** Reading localStorage itself throws where a man blocks storage: then nothing is kept, and the app goes on. */
const local = () => { try { return globalThis.localStorage; } catch { return undefined; } };

/** @typedef {{ pictures: boolean, motion: boolean, sound: boolean, ahead: boolean, live: boolean }} Parts */
/** @type {Record<ModeId, Parts>} */
const BASE = {
  best: { pictures: true, motion: true, sound: true, ahead: false, live: true },
  offline: { pictures: false, motion: true, sound: false, ahead: true, live: true },
  saver: { pictures: false, motion: false, sound: false, ahead: false, live: false }
};
/** ST-02: his own changes to the mode's parts; {} when there are none, or what is kept makes no sense.
 * @param {{ getItem(k: string): string | null } | undefined} [storage] @returns {Partial<Parts>} */
export function readMix(storage = local()) {
  try {
    const kept = JSON.parse(storage?.getItem(MIX_KEY) ?? '{}')?.parts ?? {}, base = BASE[readMode(storage)];
    return Object.fromEntries(Object.entries(kept).filter(([k, v]) => k in base && typeof v === 'boolean' && v !== base[/** @type {keyof Parts} */ (k)]));
  } catch { return {}; }
}
/** @param {ModeId} mode @param {Partial<Parts>} [mix] @returns {Parts} */
export const partsOf = (mode, mix = {}) => ({ ...BASE[mode], ...mix });
/** @param {{ getItem(k: string): string | null } | undefined} [storage] */
export const readParts = (storage = local()) => partsOf(readMode(storage), readMix(storage));

/** @typedef {'best' | 'offline' | 'saver'} ModeId */

/** @param {{ getItem(k: string): string | null } | undefined} [storage] @returns {ModeId} */
export function readMode(storage = local()) {
  try { const m = storage?.getItem(MODE_KEY); return m === 'offline' || m === 'saver' ? m : 'best'; } catch { return 'best'; }
}

/** What <html> carries: no data-mode = photographs; 'offline' = none; 'saver' = none, and still. data-still = photographs, and still.
 * @param {Parts} p */
const marks = (p) => ({ mark: p.pictures ? '' : p.motion ? 'offline' : 'saver', still: p.pictures && !p.motion });

/**
 * A whole mode (his own changes go), or one with his own changes.
 * @param {ModeId} mode
 * @param {{ setItem(k: string, v: string): void, removeItem(k: string): void } | null | undefined} [storage]
 * @param {{ documentElement?: { setAttribute(k: string, v: string): void, removeAttribute(k: string): void } } | undefined} [doc]
 * @param {Partial<Parts>} [mix]
 * @returns {boolean} whether the phone kept the choice
 */
export function setMode(mode, storage = local(), doc = globalThis.document, mix = {}) {
  const el = doc?.documentElement, to = marks(partsOf(mode, mix));
  if (el) {
    if (to.mark) el.setAttribute('data-mode', to.mark); else el.removeAttribute('data-mode');
    if (to.still) el.setAttribute('data-still', ''); else el.removeAttribute('data-still');
  }
  try {
    if (mode !== 'best') storage?.setItem(MODE_KEY, mode); else storage?.removeItem(MODE_KEY);
    if (Object.keys(mix).length) storage?.setItem(MIX_KEY, JSON.stringify({ parts: mix, ...to })); else storage?.removeItem(MIX_KEY);
    return Boolean(storage);
  } catch { return false; }
}
