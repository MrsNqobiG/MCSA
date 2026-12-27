import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { PHOTOGRAPHED, picture, drawn, line } from '../../src/lib/look/men.js';

/** The men at the fire (operator, 25 Dec 2026: docs/design/fire-2026-12-25, "Check-in and rally"). */
const TODAY = ['heavy', 'low', 'okay', 'good', 'strong'].map((m) => 'today-' + m);
describe('one cut-out picture for each man', () => {
  it('a photograph in Best experience only, and only where there is one; else the drawn man', () => {
    const have = new Set(['today-low']);
    expect(picture('today-low', true, have)).toBe('/look/men/today-low.webp');
    expect(picture('today-low', false, have)).toBe('/men/today-low.webp');
    expect(picture('today-okay', true, have)).toBe('/men/today-okay.webp');
  });
  it('every pose has its drawn man, and every photograph named is there', () => {
    for (const who of TODAY) expect(fs.existsSync('static' + drawn(who)), who).toBe(true);
    for (const who of PHOTOGRAPHED) expect(fs.existsSync(`static/look/men/${who}.webp`), who).toBe(true);
  });
  it('no pick can make the fire look as if it is going out', () => {
    expect(fs.readFileSync('src/lib/look/fire.js', 'utf8')).toMatch(/LOWEST = 0\.7/);
    const levels = [...fs.readFileSync('src/lib/screens/CheckinSheet.svelte', 'utf8').matchAll(/fire: (0\.\d+)/g)].map((m) => Number(m[1]));
    expect(levels).toHaveLength(4); // Heavy has none: he goes straight to the help page
    expect(Math.min(...levels)).toBeGreaterThanOrEqual(0.7);
  });
});

describe('the line in a rally', () => {
  it('one man is one man: as many as really stand there, up to what fits, never more', () => {
    for (const n of [0, 1, 2, 5]) expect(line(Array.from({ length: n }, (_, i) => 'm' + i))).toHaveLength(n);
    const full = line(Array.from({ length: 40 }, (_, i) => 'm' + i));
    expect(full).toHaveLength(6);
    expect(new Set(full.map((m) => m.who)).size).toBe(6); // six different men
    expect(full.some((m) => m.who === 'stand-1')).toBe(false); // that is him
    for (const m of full) expect(fs.existsSync('static' + drawn(m.who)), m.who).toBe(true);
  });
  it('nobody stands on his place or on the one kept for the viewer', () => {
    const at = line(Array(6).fill('x')).map((m) => `${m.x},${m.row}`);
    expect(new Set(at).size).toBe(6); expect(at).not.toContain('0,0'); expect(at).not.toContain('1,0');
  });
});
