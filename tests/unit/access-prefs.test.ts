// L401 — the accessibility settings engine (N31, ON-08; post-demo workstream 2 item 5). Device-only (addendum v3.4 D4).
import { describe, it, expect, vi } from 'vitest';
import {
  ACCESS_STORE, DEFAULTS, PRESETS, TEXT_SIZES, sanitize, load, save, clear, applyPreset, toAttributes,
  applyToDocument, canVibrate, signal, pickVoices, helpLinesScript, speak, speakLines, spokenNumber
} from '../../src/lib/access-prefs.js';
import { crisisLines } from '../../src/lib/generated/crisis-lines';

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m };
};
const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };

describe('defaults and validation', () => {
  it('the defaults change nothing on screen (defaults are accessible on their own; addendum B)', () => {
    expect(DEFAULTS).toMatchObject({ textScale: 1, spacing: 'normal', lines: 'full', font: 'app', contrast: 'normal', calm: false, focus: false, steady: false, captions: true, sasl: true, vibrate: true });
    expect(toAttributes(DEFAULTS)).toEqual({});
  });
  it('captions are on by default (N31)', () => expect(DEFAULTS.captions).toBe(true));
  it('text goes to 200% and no further; unknown sizes fall back', () => {
    expect(Math.max(...TEXT_SIZES)).toBe(2);
    expect(sanitize({ textScale: 2 }).textScale).toBe(2);
    expect(sanitize({ textScale: 9 }).textScale).toBe(1);
    expect(sanitize({ textScale: '2' }).textScale).toBe(1);
  });
  it('drops unknown keys and wrong types, so nothing odd from storage reaches the page', () => {
    const s = sanitize({ contrast: 'neon', calm: 'yes', rate: 99, voice: 42, evil: '<script>', spacing: 'wide' });
    expect(s).not.toHaveProperty('evil');
    expect(s.contrast).toBe('normal');
    expect(s.calm).toBe(false);
    expect(s.rate).toBe(1);
    expect(s.voice).toBe('');
    expect(s.spacing).toBe('wide');
  });
  it('a non-object (null, array, string) gives the defaults', () => {
    for (const v of [null, [], 'x', 3]) expect(sanitize(v)).toEqual(DEFAULTS);
  });
});

describe('kept on the phone only', () => {
  it('saves and loads under one device key', () => {
    const st = mem();
    expect(save({ ...DEFAULTS, textScale: 1.5, calm: true }, st)).toBe(true);
    expect([...st.m.keys()]).toEqual([ACCESS_STORE]);
    expect(load(st)).toMatchObject({ textScale: 1.5, calm: true });
  });
  it('blocked storage never throws: load gives the defaults, save says false', () => {
    expect(load(throwing)).toEqual(DEFAULTS);
    expect(save(DEFAULTS, throwing)).toBe(false);
    expect(() => clear(throwing)).not.toThrow();
  });
  it('broken JSON in storage gives the defaults', () => {
    const st = mem(); st.setItem(ACCESS_STORE, '{nope');
    expect(load(st)).toEqual(DEFAULTS);
  });
  it('clear removes the key', () => {
    const st = mem(); save({ ...DEFAULTS, calm: true }, st); clear(st);
    expect(st.m.size).toBe(0);
  });
});

describe('presets: named by what they do, never by a condition (canonical 24 Oct; Δ040)', () => {
  it('no preset name or label names a diagnosis', () => {
    const banned = /adhd|dyslex|autis|blind|deaf|low vision|disab|impair|differently|handicap|condition/i;
    for (const [id, p] of Object.entries(PRESETS)) {
      expect(id).not.toMatch(banned);
      expect(p.label).not.toMatch(banned);
    }
  });
  it('each preset applies a valid set of settings and keeps what it does not name', () => {
    for (const id of Object.keys(PRESETS)) {
      const out = applyPreset({ ...DEFAULTS, voice: 'kept' }, id);
      expect(sanitize(out)).toEqual(out);
      expect(out.voice).toBe('kept');
    }
  });
  it('an unknown preset changes nothing', () => {
    expect(applyPreset(DEFAULTS, 'nope')).toEqual(DEFAULTS);
  });
});

describe('applying to the page', () => {
  it('each setting becomes one attribute on <html>', () => {
    const a = toAttributes({ ...DEFAULTS, textScale: 1.3, spacing: 'wide', lines: 'short', font: 'phone', contrast: 'high', calm: true, focus: true, steady: true });
    expect(a).toEqual({ 'data-access-text': '1.3', 'data-access-spacing': 'wide', 'data-access-lines': 'short', 'data-access-font': 'phone', 'data-access-contrast': 'high', 'data-access-calm': '', 'data-access-focus': '', 'data-access-steady': '' });
  });
  it('applyToDocument sets the text scale variable and removes attributes that were turned off', () => {
    const attrs = new Map<string, string>();
    const vars = new Map<string, string>();
    const el = {
      setAttribute: (k: string, v: string) => void attrs.set(k, v),
      removeAttribute: (k: string) => void attrs.delete(k),
      style: { setProperty: (k: string, v: string) => void vars.set(k, v), removeProperty: (k: string) => void vars.delete(k) }
    };
    applyToDocument({ ...DEFAULTS, textScale: 2, calm: true }, { documentElement: el });
    expect(attrs.get('data-access-calm')).toBe('');
    expect(vars.get('--access-text')).toBe('2');
    applyToDocument(DEFAULTS, { documentElement: el });
    expect(attrs.size).toBe(0);
    expect(vars.size).toBe(0);
  });
});

describe('alerts also vibrate and show; calm screen means no haptics', () => {
  it('vibrates only when the phone can, he has not turned it off, and calm screen is off', () => {
    const nav = { vibrate: vi.fn(() => true) };
    expect(canVibrate(DEFAULTS, nav)).toBe(true);
    expect(canVibrate({ ...DEFAULTS, calm: true }, nav)).toBe(false);
    expect(canVibrate({ ...DEFAULTS, vibrate: false }, nav)).toBe(false);
    expect(canVibrate(DEFAULTS, {})).toBe(false);
  });
  it('signal always shows the words, and vibrates when allowed', () => {
    const nav = { vibrate: vi.fn(() => true) };
    const shown: string[] = [];
    signal('Sent', DEFAULTS, { nav, show: (t: string) => shown.push(t) });
    expect(shown).toEqual(['Sent']);
    expect(nav.vibrate).toHaveBeenCalledTimes(1);
    signal('Sent', { ...DEFAULTS, calm: true }, { nav, show: (t: string) => shown.push(t) });
    expect(shown).toEqual(['Sent', 'Sent']);
    expect(nav.vibrate).toHaveBeenCalledTimes(1);
  });
  it('a vibration that throws never stops the words showing', () => {
    const shown: string[] = [];
    signal('Kept on this phone', DEFAULTS, { nav: { vibrate: () => { throw new Error('x'); } }, show: (t: string) => shown.push(t) });
    expect(shown).toEqual(['Kept on this phone']);
  });
  it('no vibration pattern flashes past 3 per second (WCAG 2.3.1 spirit for haptics too)', () => {
    const nav = { vibrate: vi.fn(() => true) };
    signal('x', DEFAULTS, { nav, show: () => {} });
    const pattern = (nav.vibrate.mock.calls as unknown as unknown[][])[0][0];
    const pulses = Array.isArray(pattern) ? pattern : [pattern];
    expect(pulses.length).toBeLessThanOrEqual(3);
  });
});

describe('read-aloud: the phone\'s own voice', () => {
  const v = (lang: string, localService: boolean, name = lang) => ({ lang, localService, name, voiceURI: name });
  it('picks voices by language, and for user content only voices that stay on the phone (addendum G4)', () => {
    const voices = [v('en-ZA', false, 'net'), v('en-ZA', true, 'local'), v('af-ZA', true), v('en-GB', true, 'gb')];
    expect(pickVoices(voices, 'en', { userContent: true }).map((x) => x.name)).toEqual(['local', 'gb']);
    expect(pickVoices(voices, 'en', { userContent: false }).map((x) => x.name)).toContain('net');
    expect(pickVoices(voices, 'xh', { userContent: false })).toEqual([]);
  });
  it('lists each voiceURI once, so the keyed voice list can never throw (L722: WebKit repeats URIs)', () => {
    const twice = [{ lang: 'en-US', localService: true, name: 'A', voiceURI: 'same' }, { lang: 'en-US', localService: true, name: 'B', voiceURI: 'same' }, v('en-GB', true, 'gb')];
    expect(pickVoices(twice, 'en', { userContent: false }).map((x) => x.name)).toEqual(['A', 'gb']);
    // L731: no id at all (missing or empty) is one choice too; two rows with one key took the settings page away.
    const blank = [{ lang: 'en-US', localService: true, name: 'C' }, { lang: 'en-US', localService: true, name: 'D' }, { lang: 'en-US', localService: true, name: 'E', voiceURI: '' }];
    expect(pickVoices(blank, 'en', { userContent: false }).map((x) => x.name)).toEqual(['C']);
  });
  it('a number is spoken digit by digit, read from the generated card, never typed', () => {
    const n = crisisLines[0].number;
    const spoken = spokenNumber(n);
    expect(spoken.replace(/ /g, '')).toBe(n.replace(/\D/g, ''));
    expect(spoken).toMatch(/^(\d )+\d$/);
  });
  it('the help script reads every checked line on the card, in the card\'s order, in the card\'s own words', () => {
    const checked = crisisLines.filter((l) => !(l as { pending?: boolean }).pending);
    const script = helpLinesScript(crisisLines);
    expect(script).toHaveLength(checked.length);
    checked.forEach((l, i) => {
      expect(script[i]).toBe(`${l.name}. ${l.what ? `${l.what} ` : ''}${spokenNumber(l.number)}.`); // nothing added (L403 review)
    });
  });
  it('a line the card marks as not yet checked by phone is not read aloud (the voice never sounds surer than the card)', () => {
    const pending = crisisLines.filter((l) => (l as { pending?: boolean }).pending);
    expect(pending.length).toBeGreaterThan(0);
    const script = helpLinesScript(crisisLines).join(' ');
    for (const l of pending) expect(script).not.toContain(spokenNumber(l.number));
  });
  it('speakLines speaks one utterance per line, after cancelling what was speaking', () => {
    const synth = { speak: vi.fn(), cancel: vi.fn(), getVoices: () => [v('en-ZA', true, 'a')] };
    class U { voice: unknown; rate = 1; lang = ''; constructor(public text: string) {} }
    expect(speakLines(['one', 'two', 'three'], DEFAULTS, { synth, lang: 'en', userContent: false, Utterance: U })).toEqual({ ok: true });
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(synth.speak.mock.calls.map((c) => ((c as unknown[])[0] as U).text)).toEqual(['one', 'two', 'three']);
  });
  it('F100: onEnd is called when the last line is over, not when the reading was cut off by Stop or a new reading', () => {
    const said: { text: string, onend?: () => void, onerror?: (e: { error?: string }) => void }[] = [];
    const synth = { speak: (u: unknown) => { said.push(u as (typeof said)[number]); }, cancel: vi.fn(), getVoices: () => [v('en-ZA', true, 'a')] };
    class U { constructor(public text: string) {} }
    const onEnd = vi.fn();
    speakLines(['one', 'two'], DEFAULTS, { synth, lang: 'en', userContent: true, Utterance: U, onEnd });
    expect(said[0].onend).toBeUndefined(); // only the last line ends the reading
    said[1].onerror?.({ error: 'interrupted' });
    said[1].onerror?.({ error: 'canceled' });
    expect(onEnd).not.toHaveBeenCalled();
    said[1].onend?.();
    expect(onEnd).toHaveBeenCalledTimes(1);
    said[1].onerror?.({ error: 'synthesis-failed' });
    expect(onEnd).toHaveBeenCalledTimes(2);
    said.length = 0;
    speakLines(['Yes.', 'No.', 'Yes.'], DEFAULTS, { synth, lang: 'en', userContent: true, Utterance: U, onEnd });
    expect(said.map((u) => typeof u.onend)).toEqual(['undefined', 'undefined', 'function']); // a repeated sentence does not end it early
    said.length = 0;
    speakLines(['only'], DEFAULTS, { synth, lang: 'en', userContent: true, Utterance: U, onEnd });
    said[0].onend?.();
    expect(onEnd).toHaveBeenCalledTimes(3);
  });
  it('with no voice for his language, speak says so plainly and says nothing aloud', () => {
    const synth = { speak: vi.fn(), cancel: vi.fn(), getVoices: () => [v('en-ZA', true)] };
    const r = speak('Sawubona', DEFAULTS, { synth, lang: 'xh', userContent: true, Utterance: class { constructor(public text: string) {} } });
    expect(r).toEqual({ ok: false, reason: 'no-voice' });
    expect(synth.speak).not.toHaveBeenCalled();
  });
  it('with no speech support at all, speak says so', () => {
    expect(speak('x', DEFAULTS, { synth: undefined, lang: 'en' })).toEqual({ ok: false, reason: 'unsupported' });
  });
  it('speaks with his chosen voice and speed, cancelling anything already speaking', () => {
    const synth = { speak: vi.fn(), cancel: vi.fn(), getVoices: () => [v('en-ZA', true, 'a'), v('en-ZA', true, 'b')] };
    class U { voice: unknown; rate = 1; lang = ''; constructor(public text: string) {} }
    const r = speak('Hello', { ...DEFAULTS, voice: 'b', rate: 1.5 }, { synth, lang: 'en', userContent: true, Utterance: U });
    expect(r).toEqual({ ok: true });
    expect(synth.cancel).toHaveBeenCalled();
    const u = synth.speak.mock.calls[0][0];
    expect(u.voice.name).toBe('b');
    expect(u.rate).toBe(1.5);
  });
});

describe('review L401: the cases the first draft missed', () => {
  it('each preset sets exactly what its name says', () => {
    expect(applyPreset(DEFAULTS, 'biggest-clearest')).toMatchObject({ textScale: 2, contrast: 'high', font: 'phone' });
    expect(applyPreset(DEFAULTS, 'calm-and-steady')).toMatchObject({ calm: true, steady: true, vibrate: false });
    expect(applyPreset(DEFAULTS, 'easier-reading')).toMatchObject({ textScale: 1.3, spacing: 'wide', lines: 'short' });
    expect(applyPreset(DEFAULTS, 'fewer-distractions')).toMatchObject({ focus: true, calm: true, steady: true });
    for (const p of Object.values(PRESETS)) {
      const set = p.set as Record<string, unknown>;
      expect(sanitize(set)).toMatchObject(set); // every value a preset names is itself valid
    }
  });
  it('applyPreset survives null and prototype names', () => {
    expect(applyPreset(null, 'easier-reading').textScale).toBe(1.3);
    for (const id of ['__proto__', 'toString', 'constructor', 'hasOwnProperty']) expect(applyPreset(DEFAULTS, id)).toEqual(DEFAULTS);
  });
  it('every allowed size becomes its own attribute value', () => {
    for (const t of TEXT_SIZES.filter((x) => x !== 1)) expect(toAttributes({ ...DEFAULTS, textScale: t })['data-access-text']).toBe(String(t));
  });
  it('applyToDocument does nothing without a document', () => {
    for (const d of [null, {}, undefined]) expect(() => applyToDocument(DEFAULTS, d as never)).not.toThrow();
  });
  it('turning one setting off removes only its attribute', () => {
    const attrs = new Map<string, string>();
    const el = { setAttribute: (k: string, v: string) => void attrs.set(k, v), removeAttribute: (k: string) => void attrs.delete(k), style: { setProperty() {}, removeProperty() {} } };
    applyToDocument({ ...DEFAULTS, calm: true, focus: true }, { documentElement: el });
    applyToDocument({ ...DEFAULTS, focus: true }, { documentElement: el });
    expect([...attrs.keys()]).toEqual(['data-access-focus']);
  });
  it('odd stored values fall back: a long voice name, NaN, strings for numbers', () => {
    const s = sanitize({ voice: 'v'.repeat(201), rate: NaN, textScale: NaN });
    expect(s).toMatchObject({ voice: '', rate: 1, textScale: 1 });
    expect(sanitize({ rate: '1.5' }).rate).toBe(1);
  });
  it('save of a non-object stores the defaults; clear then load gives the defaults', () => {
    const st = mem();
    save('junk', st);
    expect(load(st)).toEqual(DEFAULTS);
    save({ ...DEFAULTS, calm: true }, st); clear(st);
    expect(load(st)).toEqual(DEFAULTS);
  });
  it('the card has lines to read', () => expect(crisisLines.length).toBeGreaterThan(0));
});

describe('L403: native pages zoom for every allowed size', () => {
  it('app.css has one zoom rule per size above 1, and no other', async () => {
    const fs = await import('node:fs');
    const css = fs.readFileSync('src/app.css', 'utf8');
    const zooms = [...css.matchAll(/html\[data-access-text='([\d.]+)'\] body:not\(:has\(\.phone\)\) \{ zoom: ([\d.]+); \}/g)];
    expect(zooms.map((m) => Number(m[1]))).toEqual(TEXT_SIZES.filter((t) => t !== 1));
    for (const m of zooms) expect(m[1]).toBe(m[2]);
  });
});
