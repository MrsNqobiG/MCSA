import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * G43 (operator, 23 Dec 2026: "no accent strips on anything in the app"): no coloured bar along one edge of a card, notice,
 * error, tab or choice. A selected item shows a full outline or a filled background. Hairlines (under 2 px) that separate
 * rows, and full rings (inset 0 0 0 2px), are fine.
 */
const STRIPS: [string, RegExp][] = [
  ['bar drawn as an inset shadow', /inset\s+(?:-?(?:[2-9]|\d{2,})(?:\.\d+)?px\s+0(?:px)?|0(?:px)?\s+-?(?:[2-9]|\d{2,})(?:\.\d+)?px)\s+0/],
  ['thick or dashed border on one side', /border-(?:left|right|top|bottom|inline-start|inline-end|block-start|block-end)(?:-width)?:\s*(?:(?:[2-9]|\d{2,})(?:\.\d+)?px|[\d.]+px\s+dashed)/],
  ['bar drawn with ::before or ::after', /::?(?:before|after)\s*\{(?=[^}]*(?:^|[;{\s])(?:width|height):\s*[2-6]px)(?=[^}]*background)[^}]*\}/]
];
const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(path.join(d, e.name)) : /\.(svelte|css|html)$/.test(e.name) ? [path.join(d, e.name)] : []);

describe('G43: no accent strips', () => {
  it('nothing in the app draws a bar along one edge', () => {
    const found = [...files('src'), ...files('static')].flatMap((f) => {
      const css = fs.readFileSync(f, 'utf8').replace(/^\.lk-face\b[^\n]*$/gm, ''); // the check-in face: its mouth is one line
      return STRIPS.filter(([, re]) => re.test(css)).map(([name, re]) => `${f}: ${name}: ${css.match(re)![0].slice(0, 80)}`);
    });
    expect(found).toEqual([]);
  });

  it('knows a strip from a hairline or a full ring', () => {
    const hit = (css: string) => STRIPS.some(([, re]) => re.test(css));
    for (const bad of ['box-shadow: inset 3px 0 0 var(--x)', 'box-shadow: inset 0 -3px 0 red', 'border-left: 3px solid red', 'border-left: 2px dashed red',
      '.a::before { content: ""; height: 3px; background: red; }']) expect(hit(bad), bad).toBe(true);
    for (const ok of ['box-shadow: inset 0 0 0 2px red', 'box-shadow: inset 0 -1px 0 red', 'border-top: 1.5px solid red', 'border: 3px solid red']) expect(hit(ok), ok).toBe(false);
  });
});
