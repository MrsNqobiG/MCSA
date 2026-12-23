// U7: opt-in sounds for Best experience only (operator: "expensive without being expensive" — heavy motion and sound
// only in Best experience, sound opt-in). Off by default. Synthesised on the phone with WebAudio: no file is ever
// downloaded, nothing is added to the bundle beyond this. Played ONLY by the host (MockupApp) after the server confirmed
// the action (operator 8 Dec: "sound only after a confirmed action"): a reaction turned on, a message or sticker sent. No
// tone for joining a room: membership of a support room can imply health status, and a sound is audible (review U8). Never on help or crisis (tests/unit/sound-gate.test.ts).
// Calm screen, reduced motion and any plain help or distress card on screen silence it too, and so does Offline-ready or Battery saver (the mode's sound part, unless he turned it on himself: ST-02).
import { parts } from './mode.svelte.js';

const KEY = 'mcsa.sound.v1';
/** @returns {boolean} */
function read() {
  try { return localStorage.getItem(KEY) === 'on'; } catch { return false; }
}
export const sound = $state({ on: typeof window === 'undefined' ? false : read() });
// a switch made in another open tab applies here too, like the phone mode
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === null || e.key === KEY) sound.on = read(); });

/**
 * Turn sounds on or off on this phone.
 * @param {boolean} on
 * @returns {boolean} whether this phone kept the choice
 */
export function setSound(on) {
  sound.on = on;
  try { if (on) localStorage.setItem(KEY, 'on'); else localStorage.removeItem(KEY); return true; } catch { return false; }
}

/** @returns {boolean} whether a sound may play right now */
function soundAllowed() {
  if (typeof document === 'undefined' || !sound.on || !parts().sound) return false;
  if (document.documentElement.hasAttribute('data-access-calm')) return false;
  // review U7: never while reduced motion is asked for, and never while a plain help or distress card is on screen
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  if (document.querySelector('[data-plain]:not([data-warm])')) return false;
  // review U8: only while every screen on show is a marked member screen (a confirmed reaction on the still A12 rally,
  // or anything under an unmarked overlay such as the A9 check-in, stays silent)
  return Boolean(document.querySelector('[data-screen-label][data-motion]')) && !document.querySelector('[data-screen-label]:not([data-motion])'); // the hidden help warm-up box (MockupApp) is not on screen
}

/** @type {AudioContext | null} */
let ctx = null;
const TONES = { react: [660, 0.05], send: [520, 0.07] };

/**
 * A short, quiet tone. Fails silent: a sound is never worth an error.
 * @param {'react' | 'send'} kind
 */
export function play(kind) {
  if (!soundAllowed()) return;
  try {
    const AC = window.AudioContext ?? /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    const [hz, len] = TONES[kind];
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hz * 1.5, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  } catch { /* silent */ }
}
