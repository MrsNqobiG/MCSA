// Accessibility settings (N31, ON-08; post-demo workstream 2 item 5). L401.
//
// Kept on THIS PHONE ONLY (accessibility addendum v3.4 D4): a setting can reveal a disability, which is special
// personal information (POPIA s26), so nothing here is ever sent — no request body, log line, telemetry or segment.
// scripts/audit/prefs-local.mjs fails the build if server code names these keys. Named by what each does, never by a
// diagnosis (canonical 24 Oct; Δ040). Defaults change nothing: the app is meant to work for him with none of this on.
// No setting ever sits between a man and the numbers: nothing here touches the help route or the crisis card.

export const ACCESS_STORE = 'mcsa.access.v1';
export const TEXT_SIZES = Object.freeze([1, 1.15, 1.3, 1.5, 1.75, 2]); // to 200% (WCAG 1.4.4), never past it
export const RATES = Object.freeze([0.5, 0.75, 1, 1.25, 1.5, 2]);

const CHOICES = {
  spacing: ['normal', 'wide'], // wide = the WCAG 1.4.12 values: line 1.5, letters 0.12, words 0.16, paragraphs 2
  lines: ['full', 'short'],
  font: ['app', 'phone'], // the app's font, or the phone's own. No "dyslexia font" is promised (addendum G5)
  contrast: ['normal', 'high']
};
const FLAGS = ['calm', 'focus', 'steady', 'captions', 'sasl', 'vibrate'];

/** @type {Readonly<AccessPrefs>} */
export const DEFAULTS = Object.freeze({
  textScale: 1,
  spacing: 'normal',
  lines: 'full',
  font: 'app',
  contrast: 'normal',
  calm: false, // no animation, sounds or haptics
  focus: false, // one thing at a time: secondary parts of a screen are hidden
  steady: false, // predictable layout, no surprise changes: nothing moves or plays unless he asks
  captions: true, // N31: captions on by default
  sasl: true, // show the sign-language slot (it says plainly when no clip exists yet)
  vibrate: true, // alerts also vibrate (and always show)
  voice: '', // voiceURI of the phone voice he chose; '' = the phone's default for the language
  rate: 1
});

// Optional presets (canonical 24 Oct): stored on the phone only, as the settings they set. Named by what they do.
export const PRESETS = Object.freeze({
  'easier-reading': { label: 'Easier reading', set: { textScale: 1.3, spacing: 'wide', lines: 'short' } },
  'fewer-distractions': { label: 'Fewer distractions', set: { focus: true, calm: true, steady: true } },
  'biggest-clearest': { label: 'Biggest text, strongest contrast', set: { textScale: 2, contrast: 'high', font: 'phone' } },
  'calm-and-steady': { label: 'Calm and steady', set: { calm: true, steady: true, vibrate: false } }
});

/** @typedef {{ textScale: number, spacing: 'normal' | 'wide', lines: 'full' | 'short', font: 'app' | 'phone', contrast: 'normal' | 'high', calm: boolean, focus: boolean, steady: boolean, captions: boolean, sasl: boolean, vibrate: boolean, voice: string, rate: number }} AccessPrefs */
/** @typedef {{ getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem(k: string): void }} DeviceStore */
/** @typedef {Record<string, unknown>} Bag */
/** @typedef {{ lang: string, localService?: boolean, name?: string, voiceURI?: string }} Voice */
/** @typedef {{ vibrate?: (pattern: number[]) => boolean }} Vibrator */
/** @typedef {{ speak(u: unknown): void, cancel(): void, getVoices?: () => Voice[] }} Synth */
/** @typedef {{ setAttribute(k: string, v: string): void, removeAttribute(k: string): void, style: { setProperty(k: string, v: string): void, removeProperty(k: string): unknown } }} Root */
/** @param {readonly unknown[]} list @param {unknown} v */
const within = (list, v) => list.includes(v);

/** @param {unknown} v @returns {v is Bag} */
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Any value from storage → a complete, valid settings object. Unknown keys are dropped; bad values fall back. */
/** @param {unknown} raw @returns {AccessPrefs} */
export function sanitize(raw) {
  /** @type {Bag} */
  const out = { ...DEFAULTS };
  if (!isObj(raw)) return /** @type {AccessPrefs} */ (out);
  if (within(TEXT_SIZES, raw.textScale)) out.textScale = raw.textScale;
  for (const [k, ok] of Object.entries(CHOICES)) if (within(ok, raw[k])) out[k] = raw[k];
  for (const k of FLAGS) if (typeof raw[k] === 'boolean') out[k] = raw[k];
  if (typeof raw.voice === 'string' && raw.voice.length <= 200) out.voice = raw.voice;
  if (within(RATES, raw.rate)) out.rate = raw.rate;
  return /** @type {AccessPrefs} */ (out);
}

const local = () => { try { return globalThis.localStorage; } catch { return undefined; } };

/** @param {DeviceStore | undefined} [storage] @returns {AccessPrefs} */
export function load(storage = local()) {
  try {
    const raw = storage?.getItem(ACCESS_STORE);
    return raw ? sanitize(JSON.parse(raw)) : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS }; // blocked storage or broken JSON: the defaults, never an error
  }
}

/** @param {unknown} prefs @param {DeviceStore | undefined} [storage] */
export function save(prefs, storage = local()) {
  try {
    if (!storage) return false;
    storage.setItem(ACCESS_STORE, JSON.stringify(sanitize(prefs)));
    return true;
  } catch {
    return false;
  }
}

/** @param {DeviceStore | undefined} [storage] */
export function clear(storage = local()) {
  try { storage?.removeItem(ACCESS_STORE); } catch { /* blocked storage: nothing was kept */ }
}

/** @param {unknown} prefs @param {string} id */
export function applyPreset(prefs, id) {
  /** @type {Record<string, { label: string, set: object }>} */
  const all = PRESETS;
  const p = Object.hasOwn(all, id) ? all[id] : null;
  return p ? sanitize({ ...(isObj(prefs) ? prefs : {}), ...p.set }) : sanitize(prefs);
}

/** The settings as attributes on <html>. The defaults give none, so the page is unchanged until he chooses. */
/** @param {unknown} prefs @returns {Record<string, string>} */
export function toAttributes(prefs) {
  /** @type {Bag} */
  const p = sanitize(prefs);
  /** @type {Bag} */
  const d = DEFAULTS;
  /** @type {Record<string, string>} */
  const a = {};
  if (p.textScale !== 1) a['data-access-text'] = String(p.textScale);
  for (const k of Object.keys(CHOICES)) if (p[k] !== d[k]) a[`data-access-${k}`] = String(p[k]);
  for (const k of ['calm', 'focus', 'steady']) if (p[k]) a[`data-access-${k}`] = '';
  return a;
}

const ALL_ATTRS = ['data-access-text', ...Object.keys(CHOICES).map((k) => `data-access-${k}`), 'data-access-calm', 'data-access-focus', 'data-access-steady'];

/** @param {unknown} prefs @param {{ documentElement?: Root } | undefined} [doc] */
export function applyToDocument(prefs, doc = globalThis.document) {
  const el = doc?.documentElement;
  if (!el) return;
  const a = toAttributes(prefs);
  for (const k of ALL_ATTRS) if (!(k in a)) el.removeAttribute(k);
  for (const [k, v] of Object.entries(a)) el.setAttribute(k, v);
  const scale = sanitize(prefs).textScale;
  if (scale === 1) el.style.removeProperty('--access-text');
  else el.style.setProperty('--access-text', String(scale));
}

// ---- alerts: they always show; they also vibrate where the phone can and he hasn't asked for calm ----

const PULSE = [120, 80, 120]; // two short pulses: well under 3 a second

/** @param {unknown} prefs @param {Vibrator | undefined} [nav] */
export function canVibrate(prefs, nav = globalThis.navigator) {
  const p = sanitize(prefs);
  return p.vibrate && !p.calm && typeof nav?.vibrate === 'function';
}

/** Show the words (always), then vibrate if allowed. A vibration failure never stops the words. */
/** @param {string} text @param {unknown} prefs @param {{ nav?: Vibrator, show?: (t: string) => void }} [opts] */
export function signal(text, prefs, { nav = globalThis.navigator, show } = {}) {
  show?.(text);
  if (!canVibrate(prefs, nav)) return;
  try { nav?.vibrate?.(PULSE); } catch { /* the phone refused: the words are already showing */ }
}

// ---- read-aloud: only the phone's own voice (Web Speech API); no new dependency, no network voice for his posts ----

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

/** F156: a browser may list its voices only a moment after it is first asked, so an empty list is no answer yet. Waits for one,
 *  for at most `ms`. false: he left the page meanwhile, and nothing may be read any more.
 *  @param {number} [ms] @param {any} [synth] @returns {Promise<boolean>} */
export const voicesKnown = (ms = 2000, synth = globalThis.speechSynthesis) => new Promise((ok) => {
  if (!synth || voicesOf(synth)?.length) { ok(true); return; }
  /** @param {boolean} here */
  const end = (here) => { clearTimeout(t); synth.removeEventListener?.('voiceschanged', look); globalThis.removeEventListener?.('pagehide', gone); ok(here); };
  const look = () => { if (voicesOf(synth)?.length) end(true); }, gone = () => end(false);
  const t = setTimeout(() => end(true), ms);
  synth.addEventListener?.('voiceschanged', look); globalThis.addEventListener?.('pagehide', gone);
});

export function stopSpeaking(synth = globalThis.speechSynthesis) {
  try { synth?.cancel(); } catch { /* nothing to stop */ }
}
