// L423 — dark/light (WEBSITE_LOOK_PROMPT step 2); R1 (operator, 11 Nov: "my light mode the default and have a clear ready
// dark mode"): LIGHT by default, dark remembered on this phone only, applied before first paint by a same-origin script
// (the CSP keeps script-src 'self'), never on the help card.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { readTheme, setTheme, THEME_KEY } from '../../src/lib/theme.js';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const el = () => { const a = new Map<string, string>(); return { setAttribute: (k: string, v: string) => void a.set(k, v), removeAttribute: (k: string) => void a.delete(k), a }; };

describe('theme', () => {
  it('light by default, also when storage is empty, broken or blocked', () => {
    expect(readTheme(mem())).toBe('light');
    expect(readTheme({ getItem: () => 'neon' })).toBe('light');
    expect(readTheme({ getItem: () => 'light' })).toBe('light');
    expect(readTheme({ getItem: () => { throw new Error('blocked'); } })).toBe('light');
    expect(readTheme(undefined)).toBe('light');
  });
  it('dark is remembered and applied; light clears both', () => {
    const st = mem(); const e = el();
    expect(setTheme('dark', st, { documentElement: e })).toBe(true);
    expect(st.m.get(THEME_KEY)).toBe('dark');
    expect(e.a.get('data-theme')).toBe('dark');
    expect(readTheme(st)).toBe('dark');
    setTheme('light', st, { documentElement: e });
    expect(st.m.size).toBe(0);
    expect(e.a.size).toBe(0);
  });
  it('a stored "light" from before the switch-over is harmless: it reads as light', () => {
    const st = mem(); st.setItem(THEME_KEY, 'light');
    expect(readTheme(st)).toBe('light');
  });
  it('blocked storage: the page still changes now, and says it was not kept', () => {
    const e = el();
    expect(setTheme('dark', { setItem: () => { throw new Error('x'); }, removeItem: () => {} }, { documentElement: e })).toBe(false);
    expect(e.a.get('data-theme')).toBe('dark');
  });
});

describe('before first paint', () => {
  const html = fs.readFileSync('src/app.html', 'utf8');
  const boot = (fs.readFileSync('src/app.html', 'utf8').match(/<script nonce="%sveltekit\.nonce%">([\s\S]*?)<\/script>/) ?? ['', ''])[1] // L914: inline in app.html;
  it('app.html runs the boot script INLINE (no request to stall), with Kit\'s nonce, in <head>, before the body (L914)', () => {
    expect(boot.length).toBeGreaterThan(0);
    expect(html).not.toContain('/theme-boot.js');
    expect(html.indexOf('<script nonce="%sveltekit.nonce%">')).toBeGreaterThan(0);
    expect(html.indexOf('<script nonce="%sveltekit.nonce%">')).toBeLessThan(html.indexOf('<body'));
  });
  it('the boot script reads the same key and sets only "dark"', () => {
    expect(boot).toContain(`'${THEME_KEY}'`);
    expect(boot).toContain("setAttribute('data-theme', 'dark')");
    expect(boot).not.toContain("'light')");
    expect(boot).not.toMatch(/fetch|XMLHttpRequest|sendBeacon/);
  });
  it('the help card is not touched: it carries no boot script', () => {
    const card = fs.readFileSync('src/lib/generated/crisis-card.html', 'utf8');
    expect(card).not.toContain('mcsa.theme.v1'); // L909v: the inline script's own text (its old file name no longer appears)
    expect(card).not.toContain('<script');
  });
});
