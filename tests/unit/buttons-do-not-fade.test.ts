import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * G75: a button that switches on is readable at once. Buttons are half-faded while they are off; when that opacity was
 * animated, a man (and the contrast check, on mobile Safari in CI) met words below 4.5:1 for 0.15 s after each page started.
 */
const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(path.join(d, e.name)) : /\.(svelte|css)$/.test(e.name) ? [path.join(d, e.name)] : []);
/** Every rule for a button that animates its opacity (or everything). */
const fades = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, sel, body]) => /\.lk-(?:i?btn|chip)\b|\bbutton\b|\.(?:primary|ghost|quiet)\b/.test(sel) && /transition(?:-property)?:[^;]*\b(?:opacity|all)\b/.test(body)).map((m) => m[1].trim());

describe('G75: buttons do not fade in', () => {
  it('no rule animates the opacity of a button', () => {
    expect(files('src').flatMap((f) => fades(fs.readFileSync(f, 'utf8')).map((s) => `${f}: ${s.slice(0, 120)}`))).toEqual([]);
  });
  it('knows a fading button from one that only moves', () => {
    expect(fades('.lk .lk-btn { transition: transform 0.1s, opacity 0.1s; }')).toHaveLength(1);
    expect(fades('.a button { transition: all 0.1s; }')).toHaveLength(1);
    expect(fades('.lk .lk-btn { transition: transform 0.1s; }.lk-row { transition: opacity 0.1s; }')).toHaveLength(0);
  });
});
