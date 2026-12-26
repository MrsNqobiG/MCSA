// R3: the phone mode as live state for the screens. The stored choice and the <html> mark come from ../phone-mode.js
// (pure, unit-tested); this only lets every screen redraw at once when he switches.
import { readMode, readMix, partsOf, setMode, MODES } from '../phone-mode.js';

// Read at module load, so the very first render already knows his mode and no photograph request is ever started without
// pictures. `mix`: his own changes to the mode (ST-02); empty for a plain mode.
const kept = () => (typeof document === 'undefined' ? { mode: /** @type {const} */ ('best'), mix: {} } : { mode: readMode(), mix: readMix() });
/** @type {{ mode: import('../phone-mode.js').ModeId, mix: Partial<import('../phone-mode.js').Parts> }} */
export const look = $state(kept());
export const parts = () => partsOf(look.mode, look.mix);
export const mixed = () => Object.keys(look.mix).length > 0;

// a switch made in another open tab of the app applies here too (review: the mode was read only once)
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === null || e.key === 'mcsa.mode.v1' || e.key === 'mcsa.mix.v1') { Object.assign(look, kept()); setMode(look.mode, null, document, look.mix); /* null: only this page's marks. Writing here could bring back what the other tab just cleared */ } });

/** @param {boolean} ok */
export const saved = (ok) => (ok ? 'Saved on this phone.' : "This phone won't keep it after you close the app.");
/** something that must follow a change at once: the tools are saved ahead (save-ahead.ts, listened for in +layout.svelte) */
export const tellAll = () => dispatchEvent(new Event('mcsa:mode'));

/**
 * Switch, and say honestly what happened and what he trades off (the 19 Oct rule: the trade-off on every switch).
 * @param {import('../phone-mode.js').ModeId} id
 * @returns {string} the sentence to announce and show
 */
export function chooseMode(id) {
  const ok = setMode(id);
  look.mode = id; look.mix = {};
  tellAll();
  const m = MODES.find((x) => x.id === id);
  return `${m?.name}. ${m?.tradeOff} ${saved(ok)}`;
}
// Photographs show only once the page runs on his phone (never in the server's HTML: the server cannot know his mode).
const env = $state({ ready: false });
export function markReady() { env.ready = true; }
export const photos = () => env.ready && parts().pictures;
/** May anything move by itself: not in Battery saver, Calm screen or reduced motion */
export const moving = () => typeof document !== 'undefined' && env.ready && parts().motion && !document.documentElement.hasAttribute('data-access-calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
