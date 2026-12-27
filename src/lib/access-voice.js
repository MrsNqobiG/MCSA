// The reading-aloud half of access-prefs.js, in a file of its own so a first visit doesn't download it (L1102). Import it from access-prefs.js.
import { sanitize } from './access-prefs.js';

/** The phone's voices, or none. Some engines throw here; a voice problem must never stop his settings applying (GC14). */
/** @param {Synth | undefined} synth @returns {Voice[]} */
export function voicesOf(synth) {
  try { return synth?.getVoices?.() ?? []; } catch { return []; }
}

/** Voices for a language. For user content (posts, messages), only voices that run on the phone (addendum G4). */
/** @param {Voice[] | undefined} voices @param {string} lang @param {{ userContent: boolean }} opts @returns {Voice[]} */
export function pickVoices(voices, lang, { userContent }) {
  const want = String(lang || 'en').toLowerCase().split('-')[0];
  const seen = new Set();
  // L722, L731 (the one place this is done): one entry per voiceURI; voices with no URI count as one, as his choice is
  // kept by URI. WebKit can list two voices with the same URI, and the voice list is keyed by it: a
  // repeated key makes Svelte throw, which turned /access into an error page (WebKit CI on PR 4). First one wins.
  return (voices ?? []).filter((v) => {
    if (String(v.lang || '').toLowerCase().split(/[-_]/)[0] !== want || (userContent && v.localService !== true)) return false;
    const key = String(v.voiceURI ?? '');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** A card number read digit by digit, from the generated card's own field, never typed. */
/** @param {string} number */
export function spokenNumber(number) {
  return String(number).replace(/\D/g, '').split('').join(' ');
}

/** One sentence per line on the help card, in the card's order, in the card's own words: name, what it is for, the
 *  number read digit by digit — nothing added. A line the card marks as not yet checked by phone (pending) is not read
 *  aloud: the voice never sounds surer than the card (L403 review). The spoken form is on the clinician's list. */
/** @param {ReadonlyArray<{ name: string, what?: string, number: string, pending?: boolean }>} lines */
export function helpLinesScript(lines) {
  return lines.filter((l) => !l.pending).map((l) => `${l.name}. ${l.what ? `${l.what} ` : ''}${spokenNumber(l.number)}.`);
}

/** `onEnd` (F100) is called once when the voice has finished or failed, never when another reading replaced it. */
/** @param {string} text @param {unknown} prefs @param {{ synth?: Synth, lang?: string, userContent?: boolean, Utterance?: new (text: string) => object, onEnd?: () => void }} [opts] @returns {{ ok: boolean, reason?: string }} */
export function speak(text, prefs, { synth = globalThis.speechSynthesis, lang = 'en', userContent = true, Utterance = globalThis.SpeechSynthesisUtterance, onEnd } = {}) {
  if (!synth || typeof synth.speak !== 'function' || typeof Utterance !== 'function') return { ok: false, reason: 'unsupported' };
  const p = sanitize(prefs);
  const voices = pickVoices(voicesOf(synth), lang, { userContent });
  if (!voices.length) return { ok: false, reason: 'no-voice' }; // said plainly on screen; never a network voice instead
  const u = /** @type {{ voice: Voice, lang: string, rate: number }} */ (new Utterance(String(text)));
  u.voice = voices.find((v) => v.voiceURI === p.voice) ?? voices[0];
  u.lang = u.voice.lang;
  u.rate = p.rate;
  synth.cancel();
  if (onEnd) endsWith(u, onEnd);
  endOnLeave(onEnd);
  synth.speak(u);
  return { ok: true };
}

/** F154: some browsers go on reading after the page is gone, so his words could be heard on the help page or after he has left.
 *  Any way out of the page ends the voice, and the page is told, as Back may bring it back as it was. @type {null | (() => void)} */
let onLeave = null;
let watching = false;
/** @param {(() => void) | undefined} onEnd */
function endOnLeave(onEnd) {
  onLeave = onEnd ?? null;
  if (watching || typeof window === 'undefined') return;
  watching = true;
  window.addEventListener('pagehide', () => { stopSpeaking(); const tell = onLeave; onLeave = null; tell?.(); });
}

/** The last utterance tells the page it is over. A reading that was cut off by Stop or by a new reading says
 *  'interrupted' or 'canceled': the page already knows, and must not be told a newer reading has ended. */
/** @param {object} u @param {() => void} onEnd */
function endsWith(u, onEnd) {
  const e = /** @type {{ onend: unknown, onerror: unknown }} */ (u);
  e.onend = () => onEnd();
  e.onerror = (/** @type {{ error?: string }} */ ev) => { if (ev?.error !== 'interrupted' && ev?.error !== 'canceled') onEnd(); };
}

/** Several sentences, one utterance each (Android Chrome can cut one long utterance short). */
/** @param {string[]} texts @param {unknown} prefs @param {{ synth?: Synth, lang?: string, userContent?: boolean, Utterance?: new (text: string) => object, onEnd?: () => void }} [opts] @returns {{ ok: boolean, reason?: string }} */
export function speakLines(texts, prefs, opts = {}) {
  const first = speak(texts[0] ?? '', prefs, { ...opts, onEnd: texts.length > 1 ? undefined : opts.onEnd }); // cancels anything already speaking
  if (!first.ok) return first;
  endOnLeave(opts.onEnd);
  const synth = /** @type {Synth | undefined} */ (opts.synth ?? globalThis.speechSynthesis);
  const Utterance = opts.Utterance ?? globalThis.SpeechSynthesisUtterance;
  const p = sanitize(prefs);
  const voices = pickVoices(voicesOf(synth), opts.lang ?? 'en', { userContent: opts.userContent ?? true });
  for (const [i, t] of texts.entries()) {
    if (i === 0) continue; // said above
    const u = /** @type {{ voice: Voice, lang: string, rate: number }} */ (new Utterance(String(t)));
    u.voice = voices.find((v) => v.voiceURI === p.voice) ?? voices[0];
    u.lang = u.voice.lang;
    u.rate = p.rate;
    if (opts.onEnd && i === texts.length - 1) endsWith(u, opts.onEnd); // by place: he may write the same sentence twice
    synth?.speak(u);
  }
  return first;
}

export function stopSpeaking(synth = globalThis.speechSynthesis) {
  try { synth?.cancel(); } catch { /* nothing to stop */ }
}
