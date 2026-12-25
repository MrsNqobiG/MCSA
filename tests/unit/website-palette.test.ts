// L421 — the website's full palette, both modes (operator 10 Nov: "make it look like the website", "how to we get a
// light mode"; WEBSITE_LOOK_PROMPT step 1). Values from Projects/mcsaworld (DESIGN.md §2, globals.css); AA by script.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import theme from '../../docs/extracted/overrides/theme.website.json';

const css = fs.readFileSync('src/lib/generated/tokens.css', 'utf8');
const WEB = '../../../../mcsaworld/src/app/globals.css'; // the website's source of truth, when this machine has it
const web = fs.existsSync(WEB) ? fs.readFileSync(WEB, 'utf8').toLowerCase() : null;
const block = (sel: string) => { const at = css.indexOf(sel + ' {'); expect(at, sel).toBeGreaterThanOrEqual(0); return css.slice(at, css.indexOf('}', at)); };
const val = (b: string, v: string) => b.match(new RegExp(`--${v}: (#[0-9a-fA-F]{6});`))?.[1]?.toLowerCase() as string;
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); const f = (x: number) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const MODES = [['light', '.phone'], ['dark', '[data-theme="dark"] .phone']] as const;
const W = theme.website as Record<string, { dark: string; light: string }>;
// operator, 25 Dec: the app's own dark values, recorded in the theme file next to the website's dark column
const GONE = theme.darkDeparture as { why: string; approved: string; tokens: Record<string, string> };
const LITE = theme.lightDeparture as typeof GONE; // the one brown accent on light
const own = (n: string, mode: 'light' | 'dark') => (mode === 'dark' ? GONE : LITE).tokens[n] ?? W[n][mode];

describe('every website token, both modes', () => {
  it('has all thirteen of DESIGN.md §2', () => {
    expect(Object.keys(W).sort()).toEqual(['copper', 'copper-deep', 'ember', 'ember-text', 'glow', 'ink', 'ink-2', 'ink-3', 'ink-4', 'muted', 'on-ember', 'paper', 'sand']);
  });
  for (const [mode, sel] of MODES) {
    it(`${mode}: each --w- token in the generated CSS is the website's value, or the recorded departure`, () => {
      for (const n of Object.keys(W)) expect(val(block(sel), `w-${n}`), n).toBe(own(n, mode).toLowerCase());
    });
  }
  it.skipIf(!web)('each value is the website file\'s own (dark in @theme, light in [data-theme="light"])', () => {
    const lightBlock = web!.slice(web!.indexOf('[data-theme="light"] {'), web!.indexOf('}', web!.indexOf('[data-theme="light"] {')));
    for (const [n, v] of Object.entries(W)) {
      expect(web, `${n} dark`).toContain(`--color-${n}: ${v.dark.toLowerCase()}`);
      expect(lightBlock, `${n} light`).toContain(`--color-${n}: ${v.light.toLowerCase()}`);
    }
  });
  it('the old light palette is gone (v1 kept the app\'s own light values)', () => {
    const light = block('.phone');
    for (const old of ['#f0e8de', '#2b1d14', '#e8d9c6', '#f6f1ea']) expect(light.toLowerCase()).not.toContain(old);
  });
  it('each role takes a website token, in both modes, with one recorded departure (light muted → sand, for AA)', () => {
    const tokens = new Set(Object.values(W).flatMap((v) => [v.dark.toLowerCase(), v.light.toLowerCase()]));
    for (const m of theme.map as Array<{ name: string; dark: string; light: string; lightDeparture?: { why: string; approved: string } }>) {
      const app = new Set([...Object.keys(W)].map((n) => own(n, 'dark').toLowerCase()));
      expect(app.has(m.dark.toLowerCase()), `${m.name} dark`).toBe(true); // the app's dark column: no value typed for one role only
      // R1: a light value off the website's column is allowed only as a recorded departure with the operator's approval
      if (!tokens.has(m.light.toLowerCase())) expect(m.lightDeparture?.why && m.lightDeparture?.approved, `${m.name} light: unrecorded departure`).toBeTruthy();
    }
  });
  it('R1: light cards sit lighter than the light page (approved design pass, 11 Nov), and nothing else departs', () => {
    const map = theme.map as Array<{ name: string; light: string; lightDeparture?: unknown }>;
    expect(map.filter((m) => m.lightDeparture).map((m) => m.name)).toEqual(['surface']);
    const L = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const surface = map.find((m) => m.name === 'surface')!.light, page = map.find((m) => m.name === 'page')!.light;
    expect(L(surface)).toBeGreaterThan(L(page));
  });
});

describe('the brighter dark mode (operator, 25 Dec)', () => {
  const dark = block('[data-theme="dark"] .phone');
  it('is exactly the recorded list, with his words; the website\'s own dark column is kept', () => {
    expect(GONE.approved).toMatch(/operator, 25 Dec 2026.*Yes, build it/);
    expect(GONE.why).toBeTruthy();
    expect(GONE.approved).toContain("Use the new list's cards");
    expect(GONE.tokens).toEqual({ 'ink-2': '#2a1f17', 'ink-3': '#38281d', 'ink-4': '#4a3526', paper: '#f7f0e6', sand: '#d8c8b4', muted: '#cdbcaa', ember: '#cf9c74', glow: '#e2b78f', copper: '#a87048', 'copper-deep': '#7d5136', 'ember-text': '#e2b78f' });
    expect(Object.fromEntries(Object.entries(W).map(([n, v]) => [n, v.dark]))).toEqual({ ink: '#0c0806', 'ink-2': '#140e0a', 'ink-3': '#1d1510', 'ink-4': '#2a1f17', paper: '#f3eadf', sand: '#d8c8b4', muted: '#a8988a', ember: '#a6724e', glow: '#cf9c74', copper: '#8a5b3b', 'copper-deep': '#66412a', 'on-ember': '#0c0806', 'ember-text': '#cf9c74' });
  });
  it('a dark card can be told from the page (at least 1.15:1), and each step above it from the one below (1.13:1: a chip on a card is 1.14)', () => {
    expect(ratio(val(dark, 't-surface'), val(dark, 't-page'))).toBeGreaterThanOrEqual(1.15);
    expect(ratio(val(dark, 't-wash'), val(dark, 't-surface'))).toBeGreaterThanOrEqual(1.13);
    expect(ratio(val(dark, 't-soft'), val(dark, 't-wash'))).toBeGreaterThanOrEqual(1.15);
  });
  it('words on photographs take the new cream and light copper; the scrim under them keeps the website\'s dark column', () => {
    for (const n of ['ink', 'ink-2', 'sand', 'glow']) expect(val(block('.phone'), `z-${n}`), n).toBe(W[n].dark);
    for (const n of ['paper', 'ember-text']) expect(val(block('.phone'), `z-${n}`), n).toBe(GONE.tokens[n]);
  });
  it('words over the warm light at the top of a screen are still 4.5:1 where it is strongest (axe can\'t read a gradient)', () => {
    const look = fs.readFileSync('src/lib/look/look.css', 'utf8');
    const lamp = look.match(/--lk-lamp: radial-gradient\([^;]*color-mix\(in srgb, var\(--w-ember\) (\d+)%, transparent\), transparent \d+%\);/);
    expect(lamp).toBeTruthy();
    const part = Number(lamp![1]) / 100, rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const e = rgb(val(dark, 'w-ember')), p = rgb(val(dark, 't-page'));
    const lit = '#' + e.map((c, i) => Math.round(c * part + p[i] * (1 - part)).toString(16).padStart(2, '0')).join('');
    for (const n of ['t-text', 't-muted', 't-line', 't-accent', 'w-sand', 'w-glow', 'w-ember-text']) expect(ratio(val(dark, n), lit), `${n} on ${lit}`).toBeGreaterThanOrEqual(4.5);
  });
  it('a see-through layer behind a sheet stays see-through: the light is a variable, never a background of its own', () => {
    const look = fs.readFileSync('src/lib/look/look.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = look.match(/\[data-theme="dark"\] \.lk \{[^}]*\}/)![0];
    expect(rule).not.toMatch(/[^-]background/);
    expect(rule).not.toMatch(/url\(|blur|animation|transition/);
  });
  it('no help surface changes: help and crisis keep the accents they had, a plain help card in a dark screen its old values', () => {
    const at = css.indexOf('[data-theme="dark"] .phone:is([data-screen="crisis"], [data-screen="help"]), [data-theme="dark"] .phone [data-plain] {');
    expect(at).toBeGreaterThan(css.indexOf('[data-theme="dark"] .phone {'));
    const accents = css.slice(at, css.indexOf('}', at));
    for (const n of Object.keys(GONE.tokens)) expect(val(accents, `w-${n}`), n).toBe(W[n].dark);
    const card = block('[data-theme="dark"] .phone:not([data-screen="crisis"], [data-screen="help"]) [data-plain]');
    const before = { page: 'ink', surface: 'ink-2', text: 'paper', muted: 'muted', line: 'muted', accent: 'ember-text', tint: 'copper-deep', wash: 'ink-3', soft: 'ink-4' };
    for (const [role, n] of Object.entries(before)) expect(val(card, `t-${role}`), role).toBe(W[n].dark);
    expect(card).toContain('color: var(--t-text);');
  });
});

describe('one brown accent on light (operator, 25 Dec: the fire design)', () => {
  it('only the button and the small accent words change; no surface, no text role', () => {
    expect(LITE.approved).toMatch(/operator, 25 Dec 2026.*Yes, build it/);
    expect(LITE.tokens).toEqual({ ember: '#6a432b', 'ember-text': '#6a432b' });
    for (const m of theme.map as Array<{ name: string; light: string }>) if (m.name !== 'accent') expect(Object.values(LITE.tokens), m.name).not.toContain(m.light);
  });
  it('no help surface changes in light either', () => {
    const help = block('.phone:is([data-screen="crisis"], [data-screen="help"]), .phone [data-plain]');
    for (const n of Object.keys(LITE.tokens)) expect(val(help, `w-${n}`), n).toBe(W[n].light);
    // the dark rule for the same surfaces comes later, so it still wins in dark mode
    expect(css.indexOf('[data-theme="dark"] .phone:is([data-screen="crisis"]')).toBeGreaterThan(css.indexOf('.phone:is([data-screen="crisis"]'));
  });
});

describe('AA (4.5:1), computed, both modes', () => {
  const TEXT = ['text', 'muted', 'accent'];
  const BG = ['page', 'surface', 'wash', 'tint'];
  for (const [mode, sel] of MODES) {
    for (const fg of TEXT) for (const bg of BG) {
      if (fg !== 'text' && bg === 'tint') continue; // the tint fill carries only primary text in the design
      it(`${mode}: ${fg} on ${bg}`, () => expect(ratio(val(block(sel), `t-${fg}`), val(block(sel), `t-${bg}`))).toBeGreaterThanOrEqual(4.5));
    }
    for (const bg of ['page', 'surface']) it(`${mode}: line on ${bg}`, () => expect(ratio(val(block(sel), 't-line'), val(block(sel), `t-${bg}`))).toBeGreaterThanOrEqual(4.5));
    it(`${mode}: on-ember on ember (the website's button)`, () => expect(ratio(val(block(sel), 'w-on-ember'), val(block(sel), 'w-ember'))).toBeGreaterThanOrEqual(4.5));
    it(`${mode}: paper and sand on ink, ink-2, ink-3`, () => {
      for (const fg of ['paper', 'sand']) for (const bg of ['ink', 'ink-2', 'ink-3']) expect(ratio(val(block(sel), `w-${fg}`), val(block(sel), `w-${bg}`)), `${fg}/${bg}`).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('help and crisis keep their own plain palette in both modes', () => {
  for (const scr of ['help', 'crisis']) {
    it(`${scr}: the plain palette (the values from before v2), phone fonts, high contrast`, () => {
      const at = css.indexOf(`.phone[data-screen="${scr}"]`);
      expect(at).toBeGreaterThan(css.indexOf('[data-theme="dark"] .phone {')); // later, so it wins in dark mode too
      const b = css.slice(at, css.indexOf('}', at));
      const P = (theme as unknown as { plain: Record<string, string> }).plain;
      for (const role of ['page', 'surface', 'text', 'muted', 'line', 'accent']) expect(val(b, `t-${role}`), role).toBe(P[role].toLowerCase());
      expect(b).toContain('font-family: system-ui');
      expect(ratio(val(b, 't-text'), val(b, 't-surface'))).toBeGreaterThanOrEqual(7);
      for (const fg of ['muted', 'line', 'accent']) for (const bg of ['page', 'surface']) expect(ratio(val(b, `t-${fg}`), val(b, `t-${bg}`)), `${fg}/${bg}`).toBeGreaterThanOrEqual(4.5);
    });
  }
});

// Session B's request (11 Nov): the heavy-day card on native pages (/journal: <aside data-plain>) is a plain surface by
// CLAUDE.md §2, so [data-plain] OUTSIDE the phone gets the same L426 plain palette as A7/A8, in both themes, with the
// phone's own fonts and the light colour scheme. Never theme-switched.
describe('[data-plain] outside the phone: the plain palette, both themes', () => {
  const at = css.indexOf('[data-plain]:not(.phone [data-plain]) {');
  const b = at < 0 ? '' : css.slice(at, css.indexOf('}', at));
  const P = (theme as unknown as { plain: Record<string, string> }).plain;
  it('the rule exists and sets the plain values, the phone\'s fonts and the light scheme', () => {
    expect(at).toBeGreaterThan(0);
    for (const role of ['page', 'surface', 'text', 'muted', 'line', 'accent']) expect(val(b, `t-${role}`), role).toBe(P[role].toLowerCase());
    expect(b).toContain('font-family: system-ui');
    expect(b).toContain('color-scheme: light;');
    expect(b).toContain('background: var(--t-surface);');
    expect(b).toContain('color: var(--t-text);');
  });
  it('no dark-theme rule ever reaches it (it comes after the dark block and names no theme)', () => {
    expect(at).toBeGreaterThan(css.indexOf('[data-theme="dark"] .phone {'));
    expect(b).not.toContain('data-theme');
  });
  it('its text pairs are high contrast (7:1 body, 4.5:1 secondary)', () => {
    expect(ratio(val(b, 't-text'), val(b, 't-surface'))).toBeGreaterThanOrEqual(7);
    for (const fg of ['muted', 'line', 'accent']) expect(ratio(val(b, `t-${fg}`), val(b, 't-surface')), fg).toBeGreaterThanOrEqual(4.5);
  });
});
