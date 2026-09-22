import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { palette, moods } from '../../src/lib/generated/tokens';
import extracted from '../../docs/extracted/tokens.json';
import override from '../../docs/extracted/overrides/tokens.override.json';

/**
 * Contrast is recomputed, not eyeballed (CLAUDE.md §6). The three overridden tokens must reach
 * WCAG AA 4.5:1 on the lightest background they are used on as small text; the override must
 * describe the extracted value it replaces (drift check); nothing else in the palette may move.
 */
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const p = palette as Record<string, string>;

describe('palette overrides (operator decision, 23 Sep 2026)', () => {
  it('the darkened tokens meet 4.5:1 on their governing backgrounds', () => {
    expect(ratio(p.MUTED, p.WASH)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(p.LINE, p.PAPER)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(p.ACCENT, p.PAPER)).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#FFFFFF', p.ACCENT)).toBeGreaterThanOrEqual(4.5);
  });

  it('each override names the extracted value it replaces, and is recorded with who/when', () => {
    for (const [token, o] of Object.entries(override.palette)) {
      expect(o.from.toUpperCase()).toBe((extracted.palette as Record<string, string>)[token].toUpperCase());
      expect(p[token].toUpperCase()).toBe(o.to.toUpperCase());
    }
    expect(override.decidedBy).toMatch(/operator/);
    expect(override.decidedOn).toBe('2026-09-23');
  });

  it('every other token is the extracted value, and a mood that IS a token follows it', () => {
    for (const [token, hex] of Object.entries(extracted.palette)) if (!(token in override.palette)) expect(p[token]).toBe(hex);
    const low = moods.find((m) => m.id === 'low')!, okay = moods.find((m) => m.id === 'okay')!;
    expect(low.color.toUpperCase()).toBe(p.LINE.toUpperCase()); // design: low = LINE by value
    expect(okay.color.toUpperCase()).toBe(p.TINT.toUpperCase()); // design: okay = TINT (not overridden)
    for (const id of ['heavy', 'good', 'strong']) expect(moods.find((m) => m.id === id)!.color).toBe(extracted.moods.find((m) => m.id === id)!.color);
  });

  it('no superseded hex survives in the generated screens', () => {
    const dir = path.resolve(__dirname, '../../src/lib/mockup');
    const text = fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
    for (const o of Object.values(override.palette)) expect(text.toUpperCase()).not.toContain(o.from.toUpperCase());
  });
});
