import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L758: a button that only waits for the page's code (`disabled={!mounted}`, or `!ready`) must not be faded while it waits. The fade
 * runs on for 0.15 s after the button works, at too little contrast to read well, and the axe check sometimes lands in it.
 */
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
// only the look's own buttons ease their opacity (look.css); one that does not ease is at full contrast as soon as it works
const fades = (src: string) => /disabled=\{!(mounted|ready)\b/.test(src) && /\.lk-(btn|ibtn|chip)[^{}]*:disabled[^{}]*\{[^}]*\bopacity\s*:/.test(src);

describe('a button waiting for the page to load', () => {
  it('is not faded on any page', () => {
    expect(walk('src').filter((f) => f.endsWith('.svelte') && fades(fs.readFileSync(f, 'utf8')))).toEqual([]);
  });
  it('the check sees one that is', () => {
    for (const gate of ['mounted', 'ready || busy']) expect(fades(`<button disabled={!${gate}}>Go</button><style>.lk-btn:disabled { opacity: 0.6; }</style>`)).toBe(true);
  });
});
