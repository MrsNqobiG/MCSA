import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** L1119: `--lk-body` was used in 26 files and defined in none, so those words quietly took the phone's own font. */
const files = fs.globSync('src/**/*.{css,svelte,js,ts}').map((f) => ({ f, s: fs.readFileSync(f, 'utf8') }));
describe('the look\'s own names', () => {
  it('every --lk- name that is used is given a value somewhere', () => {
    const given = new Set<string>();
    for (const { s } of files) for (const [, n] of s.matchAll(/(--lk-[a-z0-9-]+)['"]?\s*(?::|=|,\s*[^)\s])/g)) given.add(n);
    // `var(--lk-x, fallback)` is a use, not a value
    const real = new Set([...given].filter((n) => files.some(({ s }) => new RegExp(`(?<!var\\(\\s*)${n}(?![a-z0-9-])['"]?\\s*(?::|=|,)`).test(s))));
    const used = new Map<string, string>();
    for (const { f, s } of files) for (const [, n] of s.matchAll(/var\(\s*(--lk-[a-z0-9-]+)/g)) used.set(n, f);
    expect(used.size).toBeGreaterThan(10);
    expect([...used].filter(([n]) => !real.has(n))).toEqual([]);
  });
  it('the body words are DM Sans with the phone\'s own font behind it, and no help screen takes it', () => {
    expect(fs.readFileSync('src/lib/look/look.css', 'utf8')).toMatch(/^\s*--lk-body: "DM Sans", system-ui, sans-serif;$/m);
    const help = files.filter(({ f }) => /routes\/help|HeavyDay|HelpCard|CrisisCard|EscalationScreen|AfterCheckin|HelpNow/.test(f));
    expect(help.length).toBeGreaterThan(0);
    expect(help.filter(({ s }) => s.includes('--lk-body')).map(({ f }) => f)).toEqual([]);
  });
});
