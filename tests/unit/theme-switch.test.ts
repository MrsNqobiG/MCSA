// L423 — dark/light (WEBSITE_LOOK_PROMPT step 2): dark by default, light remembered on this phone only, applied before
// first paint by a same-origin script (the CSP keeps script-src 'self'), never on the help card.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { readTheme, setTheme, THEME_KEY } from '../../src/lib/theme.js';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
const el = () => { const a = new Map<string, string>(); return { setAttribute: (k: string, v: string) => void a.set(k, v), removeAttribute: (k: string) => void a.delete(k), a }; };

describe('theme', () => {
  it('dark by default, also when storage is empty, broken or blocked', () => {
    expect(readTheme(mem())).toBe('dark');
    expect(readTheme({ getItem: () => 'neon' })).toBe('dark');
    expect(readTheme({ getItem: () => { throw new Error('blocked'); } })).toBe('dark');
    expect(readTheme(undefined)).toBe('dark');
  });
  it('light is remembered and applied; dark clears both', () => {
    const st = mem(); const e = el();
    expect(setTheme('light', st, { documentElement: e })).toBe(true);
    expect(st.m.get(THEME_KEY)).toBe('light');
    expect(e.a.get('data-theme')).toBe('light');
    expect(readTheme(st)).toBe('light');
    setTheme('dark', st, { documentElement: e });
    expect(st.m.size).toBe(0);
    expect(e.a.size).toBe(0);
  });
  it('blocked storage: the page still changes now, and says it was not kept', () => {
    const e = el();
    expect(setTheme('light', { setItem: () => { throw new Error('x'); }, removeItem: () => {} }, { documentElement: e })).toBe(false);
    expect(e.a.get('data-theme')).toBe('light');
  });
});

describe('before first paint', () => {
  const html = fs.readFileSync('src/app.html', 'utf8');
  const boot = fs.readFileSync('static/theme-boot.js', 'utf8');
  it('app.html loads the boot script from this origin, in <head>, before the body', () => {
    expect(html.indexOf('<script src="/theme-boot.js"></script>')).toBeGreaterThan(0);
    expect(html.indexOf('/theme-boot.js')).toBeLessThan(html.indexOf('<body'));
  });
  it('the boot script reads the same key and sets only "light"', () => {
    expect(boot).toContain(`'${THEME_KEY}'`);
    expect(boot).toContain("setAttribute('data-theme', 'light')");
    expect(boot).not.toMatch(/fetch|XMLHttpRequest|sendBeacon/);
  });
  it('the help card is not touched: it carries no boot script', () => {
    const card = fs.readFileSync('src/lib/generated/crisis-card.html', 'utf8');
    expect(card).not.toContain('theme-boot');
    expect(card).not.toContain('<script');
  });
});
