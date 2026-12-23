// R3 — phone modes (operator, 19 Oct: "Best experience / Offline-ready / Battery saver, his choice, with the trade-off
// shown on every switch. Help always works, in every mode."; 6 Nov: photography in Best experience only). Kept on this
// phone only, like the theme; applied before first paint so no photograph is requested in the other two modes.
import { describe, it, expect } from 'vitest';
import { ACCESS_STORE } from '../../src/lib/access-prefs.js';
import fs from 'node:fs';
import { MODES, MODE_KEY, BUILT, readMode, setMode, photosAllowed } from '../../src/lib/phone-mode.js';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const el = () => { const a = new Map<string, string>(); return { setAttribute: (k: string, v: string) => void a.set(k, v), removeAttribute: (k: string) => void a.delete(k), a }; };

describe('the three modes, each with its trade-off in words', () => {
  it('exactly the three decided modes, in the decided order', () => {
    expect(MODES.map((m) => m.id)).toEqual(['best', 'offline', 'saver']);
    expect(MODES.map((m) => m.name)).toEqual(['Best experience', 'Offline-ready', 'Battery saver']);
  });
  it('every mode states what he gets and what he trades off (never blank)', () => {
    for (const m of MODES) { expect(m.gets.length).toBeGreaterThan(10); expect(m.tradeOff.length).toBeGreaterThan(10); }
  });
  // Operator, 11 Nov (in chat, "True today + 'Coming'"): until a behaviour is built, the words say only what each mode does
  // today, and the planned behaviour sits on its own line marked "Coming". (Quality-gate review of R1-R8, blocker.)
  it('nothing claims a behaviour that is not built: saving ahead, syncing, freshness or sound live only on a "Coming" line', () => {
    const CLAIMS: Array<[keyof typeof BUILT, RegExp]> = [['prefetch', /sav(e|es|ing) (more|ahead)|before signal drops|saved for no signal|storage/i], ['syncOnOpen', /sync/i], ['sound', /sound/i], ['freshness', /up to date|freshest|out of date/i]];
    for (const m of MODES) for (const [cap, re] of CLAIMS) {
      if (BUILT[cap]) continue;
      expect(`${m.name}: ${m.gets} ${m.tradeOff}`, `${m.id} claims ${cap}`).not.toMatch(re);
    }
  });
  it('the planned behaviour is shown, marked as coming, for the two modes whose work is not built', () => {
    expect(BUILT.prefetch).toBe(false);
    expect(BUILT.syncOnOpen).toBe(false);
    expect(MODES[1].coming).toMatch(/^Coming: /);
    expect(MODES[2].coming).toMatch(/^Coming: /);
    const settings = fs.readFileSync('src/lib/screens/SettingsScreen.svelte', 'utf8');
    expect(settings).toContain('{#if m.coming}');
  });
  it('the status line under every tab screen says only what is true (no "up to date", no "saved for no signal")', () => {
    const tab = fs.readFileSync('src/lib/screens/TabBar.svelte', 'utf8');
    expect(tab).not.toMatch(/up to date|saved for no signal|updates when you open/i);
  });
});

describe('read and set, on this phone only', () => {
  it('Best experience by default (the record\'s proposed default), also when storage is empty, odd or blocked', () => {
    expect(readMode(mem())).toBe('best');
    expect(readMode({ getItem: () => 'turbo' })).toBe('best');
    expect(readMode({ getItem: () => { throw new Error('blocked'); } })).toBe('best');
    expect(readMode(undefined)).toBe('best');
  });
  it('the other two are remembered and marked on <html>; Best clears both', () => {
    for (const id of ['offline', 'saver'] as const) {
      const st = mem(); const e = el();
      expect(setMode(id, st, { documentElement: e })).toBe(true);
      expect(st.m.get(MODE_KEY)).toBe(id);
      expect(e.a.get('data-mode')).toBe(id);
      expect(readMode(st)).toBe(id);
      setMode('best', st, { documentElement: e });
      expect(st.m.size).toBe(0);
      expect(e.a.size).toBe(0);
    }
  });
  it('blocked storage: the change still applies now, and says it was not kept', () => {
    const e = el();
    expect(setMode('saver', { setItem: () => { throw new Error('x'); }, removeItem: () => {} }, { documentElement: e })).toBe(false);
    expect(e.a.get('data-mode')).toBe('saver');
  });
  it('photographs only in Best experience', () => {
    expect(photosAllowed('best')).toBe(true);
    expect(photosAllowed('offline')).toBe(false);
    expect(photosAllowed('saver')).toBe(false);
  });
});

describe('before first paint, and never on the help card', () => {
  const boot = fs.readFileSync('static/theme-boot.js', 'utf8');
  it('the boot script also applies the stored mode, from the same key, and only the two non-default modes', () => {
    expect(boot).toContain(`'${MODE_KEY}'`);
    expect(boot).toMatch(/setAttribute\('data-mode', m\)/);
    expect(boot).toMatch(/m === 'offline' \|\| m === 'saver'/);
    expect(boot).not.toMatch(/fetch|XMLHttpRequest|sendBeacon/);
  });
  it('L742: the boot script applies Calm screen from the settings key, and only a real "on"', () => {
    const run = (kept: string | null) => {
      const set: string[] = [];
      new Function('localStorage', 'document', boot)({ getItem: (k: string) => (k === ACCESS_STORE ? kept : null) }, { documentElement: { setAttribute: (k: string) => set.push(k) } });
      return set;
    };
    expect(run('{"calm":true}')).toEqual(['data-access-calm']);
    for (const kept of [null, '{"calm":false}', '{"calm":"yes"}', 'null', '[]', 'not json']) expect(run(kept)).toEqual([]);
  });
  it('the help card carries no boot script', () => {
    const card = fs.readFileSync('src/lib/generated/crisis-card.html', 'utf8');
    expect(card).not.toContain('theme-boot');
    expect(card).not.toContain('data-mode');
  });
  it('Battery saver stills motion everywhere, like the calm screen', () => {
    const css = fs.readFileSync('src/app.css', 'utf8');
    expect(css).toMatch(/html\[data-mode='saver'\] \*/);
  });
});
