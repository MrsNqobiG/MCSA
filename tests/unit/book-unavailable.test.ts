// L405 — A24's unavailable booking times: disabled, named, not shown by colour alone (was config/a11y-known.v0.json "book").
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { Component } from '../../src/lib/mockup/logic.js';

// R8: A24 is drawn by src/lib/screens/BookScreen.svelte (the screen seam); the same three guarantees are checked there.
const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');
const book = fs.readFileSync('src/lib/screens/BookScreen.svelte', 'utf8');
const known = JSON.parse(fs.readFileSync('config/a11y-known.v0.json', 'utf8')).known as { target: string }[];

describe('unavailable booking times', () => {
  const times = new Component({ startScreen: 'book' }).renderVals().bookTimes as { label: string; off: boolean; fg: string }[];
  it('the design\'s two unavailable times are marked off, the rest are not', () => {
    expect(times.filter((t) => t.off).map((t) => t.label)).toEqual(['12:00', '16:00']);
  });
  it('their colour is a token, not the old fixed light brown', () => {
    for (const t of times.filter((x) => x.off)) expect(t.fg).toBe('var(--t-muted)');
  });
  it('the button is disabled, named "not available" and struck through', () => {
    expect(phone).toContain("import('../screens/BookScreen.svelte')"); // F26: fetched when it is opened
    expect(book).toContain('disabled={bt.off}');
    expect(book).toContain('aria-label={bt.off ? `${bt.label}, not available` : undefined}');
    expect(book).toContain('class:off={bt.off}');
    expect(book).toMatch(/.pick.off {[^}]*text-decoration: line-through/);
  });
  it('the known-defect entry is gone (never listed to make a test pass)', () => {
    expect(known.some((k) => k.target === 'book')).toBe(false);
  });
});
