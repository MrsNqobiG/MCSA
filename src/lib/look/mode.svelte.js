// R3: the phone mode as live state for the screens. The stored choice and the <html> mark come from ../phone-mode.js
// (pure, unit-tested); this only lets every screen redraw at once when he switches.
import { readMode, setMode, photosAllowed, MODES } from '../phone-mode.js';

// Read at module load from the mark the inline theme-boot script in src/app.html put on <html> before first paint, so the very first render
// already knows his mode and no photograph request is ever started in Offline-ready or Battery saver.
const boot = typeof document === 'undefined' ? null : document.documentElement.getAttribute('data-mode');
/** @type {{ mode: import('../phone-mode.js').ModeId }} */
export const look = $state({ mode: boot === 'offline' || boot === 'saver' ? boot : 'best' });

/** Read the stored mode again. */
export function syncMode() { look.mode = readMode(); }
// a switch made in another open tab of the app applies here too (review: the mode was read only once)
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === null || e.key === 'mcsa.mode.v1') syncMode(); });

/**
 * Switch, and say honestly what happened and what he trades off (the 19 Oct rule: the trade-off on every switch).
 * @param {import('../phone-mode.js').ModeId} id
 * @returns {string} the sentence to announce and show
 */
export function chooseMode(id) {
  const kept = setMode(id);
  look.mode = id;
  const m = MODES.find((x) => x.id === id);
  return `${m?.name}. ${m?.tradeOff} ${kept ? 'Saved on this phone.' : "This phone won't keep it after you close the app."}`;
}

// Photographs show only once the page runs on his phone (never in the server's HTML: the server cannot know his mode).
export const env = $state({ ready: false });
export function markReady() { env.ready = true; }
export const photos = () => env.ready && photosAllowed(look.mode);
