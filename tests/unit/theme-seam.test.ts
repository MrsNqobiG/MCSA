import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import theme from '../../docs/extracted/overrides/theme.website.json';

/**
 * L149 — the website's look through the generator (operator, 6 Nov: dark by default, a light option; help and crisis
 * screens stay plain). Contrast is computed, not eyeballed (CLAUDE.md §6). Screens stay generated: nothing here is
 * hand-edited in src/lib/mockup.
 */
const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');
const logic = fs.readFileSync('src/lib/mockup/logic.js', 'utf8');
const css = fs.readFileSync('src/lib/generated/tokens.css', 'utf8');
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const block = (selector: string) => {
  const at = css.indexOf(selector + ' {');
  expect(at, `${selector} is in tokens.css`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf('}', at));
};
const read = (b: string, name: string) => b.match(new RegExp(`--t-${name}: (#[0-9a-fA-F]{6});`))?.[1] as string;

describe('the generator writes theme variables, not fixed colours', () => {
  for (const { from, name } of theme.map) {
    it(`${from} is now --t-${name}`, () => {
      const re = new RegExp(from + '\\b', 'i');
      expect(phone).not.toMatch(re);
      expect(logic).not.toMatch(re);
    });
  }
  it('the variables are really used', () => {
    expect(phone).toContain('var(--t-text)');
    expect(logic).toContain('var(--t-');
  });
});

describe('light by default (operator, 11 Nov), with a ready dark option', () => {
  it('the default is the light column, the dark option the recorded dark one, each value cited', () => {
    const web = fs.existsSync('../../../../mcsaworld/src/app/globals.css') ? fs.readFileSync('../../../../mcsaworld/src/app/globals.css', 'utf8').toLowerCase() : null;
    const gone = Object.values(theme.darkDeparture.tokens); // operator, 25 Dec: the app's own dark values, listed one by one in website-palette.test.ts
    for (const { name, dark, light } of theme.map) {
      expect(read(block('.phone'), name)).toBe(light);
      expect(read(block('[data-theme="dark"] .phone'), name)).toBe(dark);
      if (web && !gone.includes(dark)) expect(web, `${dark} comes from the website`).toContain(dark.toLowerCase());
    }
  });
  it('a dark option exists, and the old light-only selector is gone', () => {
    expect(css).toContain('[data-theme="dark"] .phone');
    expect(css).not.toContain('[data-theme="light"] .phone');
  });
});

describe('help and crisis screens stay plain', () => {
  for (const screen of ['crisis', 'help']) {
    it(`${screen} uses the light values and the phone's own fonts`, () => {
      expect(css).toContain(`.phone[data-screen="${screen}"]`);
    });
  }
  it('with high contrast, numbers first', () => {
    const plain = block('.phone[data-screen="help"]');
    expect(plain).toContain('font-family: system-ui');
    expect(ratio(read(plain, 'text'), read(plain, 'surface'))).toBeGreaterThanOrEqual(7);
  });
});

describe('contrast, computed, at least 4.5:1 wherever words sit', () => {
  const PAIRS = [['text', 'page'], ['text', 'surface'], ['text', 'wash'], ['text', 'tint'], ['muted', 'page'], ['muted', 'surface'], ['muted', 'wash'], ['line', 'page'], ['line', 'surface'], ['accent', 'page'], ['accent', 'surface'], ['surface', 'text'], ['surface', 'muted']];
  for (const [selector, label] of [['.phone', 'light'], ['[data-theme="dark"] .phone', 'dark']]) {
    for (const [fg, bg] of PAIRS) {
      it(`${label}: ${fg} on ${bg}`, () => {
        const b = block(selector);
        expect(ratio(read(b, fg), read(b, bg))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
