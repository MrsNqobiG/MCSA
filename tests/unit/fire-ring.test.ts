import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { MEN, ringPosts, slots, place, frontOf, turn, settle, short } from '../../src/lib/look/ring.js';

/** The fire on Home (operator, 25 Dec 2026: docs/design/fire-2026-12-25). The ring is another way to look at posts he already has. */
const post = (id: string, more: { pending?: boolean } = {}): { id: string; text: string; name: string; pending?: boolean } => ({ id, text: 'x', name: 'n', ...more });

describe('which posts sit round the fire', () => {
  it('the first six of the list Home shows, in that order, and none of its own', () => {
    const all = Array.from({ length: 9 }, (_, i) => post('r:' + i));
    expect(ringPosts(all)).toEqual(all.slice(0, MEN));
    expect(MEN).toBe(6);
    expect(ringPosts([])).toEqual([]);
    expect(ringPosts(undefined)).toEqual([]);
  });
  it('a post of his that has not gone yet is not there: its "Sending" and "Take it back" are in the list', () => {
    expect(ringPosts([post('p', { pending: true }), post('r:1')]).map((p) => p.id)).toEqual(['r:1']);
  });
  it('it is given posts and nothing else: no request of its own, and no word on who is here now', () => {
    for (const f of ['src/lib/look/ring.js', 'src/lib/look/FireRing.svelte', 'src/lib/look/fire.js']) {
      const s = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/ .*$/gm, '');
      expect(s, f).not.toMatch(/fetch\(|\/api\/|online|last seen|active now|here now/i);
    }
  });
});

describe('where they sit', () => {
  it('the man in front is lowest and largest, and nobody at rest is right behind the flame', () => {
    for (let n = 1; n <= MEN; n++) for (let at = 0; at < n; at++) {
      const seats = Array.from({ length: n }, (_, i) => place(i, at, n));
      expect(frontOf(at, n)).toBe(at);
      seats.forEach((s, i) => {
        if (i === at) { expect(s.x).toBeCloseTo(0); expect(s.y).toBeCloseTo(1); expect(s.scale).toBeCloseTo(1); return; }
        expect(s.scale).toBeLessThan(1); expect(s.scale).toBeGreaterThanOrEqual(0.58); // 48px of an 84px face
        expect(Math.abs(s.x), `${n} men, ${i} while ${at} is in front`).toBeGreaterThan(0.4);
      });
    }
  });
});

describe('turning', () => {
  it('next and previous visit every man once and come round again', () => {
    for (let n = 1; n <= MEN; n++) for (const way of [1, -1] as const) {
      let at = 0; const seen: number[] = [];
      for (let i = 0; i < n; i++) { seen.push(frontOf(at, n)); at = turn(at, way, n); }
      expect(seen.slice().sort()).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(frontOf(at, n)).toBe(0);
    }
  });
  it('a drag always ends on a man, never on the open seat', () => {
    for (let n = 1; n <= MEN; n++) for (let p = -20; p < 20; p += 0.23) {
      const end = settle(p, n), i = ((end % slots(n)) + slots(n)) % slots(n);
      expect(Number.isInteger(end)).toBe(true); expect(i, `${n} men from ${p}`).toBeLessThan(n);
      expect(Math.abs(end - p)).toBeLessThanOrEqual(1.5);
    }
  });
});

describe('his words', () => {
  it('short ones are whole; long ones end at a word, and he is told there is more', () => {
    expect(short('Got the job.')).toEqual({ text: 'Got the job.', cut: false });
    const long = short('word '.repeat(80));
    expect(long.cut).toBe(true); expect(long.text.length).toBeLessThanOrEqual(131); expect(long.text).toMatch(/word…$/);
    expect(short('a'.repeat(400)).text).toHaveLength(131); // one long string still fits
    expect(short('👊🏾'.repeat(100)).text.replace('…', '')).toMatch(/^(👊🏾)+$/u); // never half a sign
  });
});
