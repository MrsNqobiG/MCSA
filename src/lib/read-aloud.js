/**
 * X-17 (F146) — the one read-aloud control behind the "Read aloud" buttons. Only a voice that lives on this phone is used,
 * so nothing is sent anywhere to be spoken and no data is spent.
 *
 * One piece is said at a time, and the place is kept here: Pause ends the piece and "Carry on" says that piece again. The
 * browser's own pause is not used, as Android phones end the reading on it. A change of speed does the same.
 */
import { load, save, pickVoices, voicesOf, RATES } from './access-prefs.js';
import { spokenParts } from './spoken-parts.js';

/** @typedef {'idle' | 'looking' | 'reading' | 'paused' | 'no-voice' | 'unsupported' | 'failed'} ReadState */
/** @typedef {{ state: ReadState, rate: number }} ReadNow */
/** @typedef {{ halt: () => void }} Turn */

/** the one that is speaking: a phone has one voice, so a new reading ends the old one and tells its button @type {Turn | null} */
let turn = null;
const VOICES_MS = 1500;

/** @param {(now: ReadNow) => void} tell */
export function createReader(tell) {
  /** @type {string[]} */
  let parts = [];
  let at = 0, run = 0;
  /** @type {ReadState} */
  let state = 'idle';
  let rate = 1;
  const synth = () => globalThis.speechSynthesis;
  const hush = () => { run++; try { synth()?.cancel(); } catch { /* nothing to stop */ } };
  /** @param {ReadState} s */
  const set = (s) => { state = s; tell({ state, rate }); };
  /** @type {Turn} */
  const me = { halt() { hush(); set('idle'); } };
  /** @param {ReadState} s */
  const end = (s) => { hush(); if (turn === me) turn = null; set(s); };

  const ours = () => pickVoices(voicesOf(synth()), 'en', { userContent: true });
  /** Some browsers list their voices a moment after they are first asked. */
  async function voices() {
    if (ours().length) return ours();
    const s = synth();
    if (typeof s?.addEventListener !== 'function') return [];
    await new Promise((done) => {
      const over = () => { clearTimeout(t); s.removeEventListener('voiceschanged', look); done(null); };
      const look = () => { if (ours().length) over(); };
      const t = setTimeout(over, VOICES_MS);
      s.addEventListener('voiceschanged', look);
    });
    return ours();
  }

  async function say() {
    const mine = ++run;
    let list = ours();
    if (!list.length) { set('looking'); list = await voices(); if (mine !== run) return; }
    if (!list.length) { end('no-voice'); return; }
    if (at >= parts.length) { end('idle'); return; }
    const prefs = load();
    const u = new SpeechSynthesisUtterance(parts[at]);
    u.voice = list.find((v) => v.voiceURI === prefs.voice) ?? list[0];
    u.lang = u.voice.lang;
    u.rate = rate;
    u.onend = () => { if (mine === run) { at++; void say(); } };
    u.onerror = () => { if (mine === run) end('failed'); }; // a piece we ended ourselves is no longer this run
    if (state !== 'reading') set('reading');
    try { synth().speak(u); } catch { end('failed'); }
  }

  return {
    /** @param {string[]} lines */
    start(lines) {
      if (turn && turn !== me) turn.halt();
      hush();
      rate = load().rate;
      if (typeof synth()?.speak !== 'function' || typeof globalThis.SpeechSynthesisUtterance !== 'function') { end('unsupported'); return; }
      parts = lines.flatMap((l) => spokenParts(l)); at = 0; turn = me;
      void say();
    },
    pause() { if (state === 'reading') { hush(); set('paused'); } },
    resume() { if (state === 'paused') { hush(); void say(); } },
    stop() { if (turn === me) end('idle'); },
    /** one step slower (-1) or faster (1); kept on this phone with his other reading choices @param {-1 | 1} step */
    speed(step) {
      const next = RATES[RATES.indexOf(rate) + step];
      if (!next) return;
      rate = next;
      save({ ...load(), rate });
      if (state === 'reading') { hush(); void say(); }
      tell({ state, rate });
    }
  };
}
