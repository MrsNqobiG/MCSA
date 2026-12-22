import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { wallFace } from '../../src/lib/look/wall-face.js';

// G24: the first screen (/) must not spend a man's data on full-size art for 34 px faces.
const logic = fs.readFileSync('src/lib/mockup/logic.js', 'utf8');
const list = logic.match(/const FACES = \[([\s\S]*?)\];/)?.[1] ?? '';
const faces = [...list.matchAll(/A\((\d+)\)|R\('(avatars\/parts\/[\w-]+\.png)'\)/g)].map((m) => (m[1] ? `/avatars/a${m[1]}.png` : `/${m[2]}`));

describe('the wall of faces on the first screen', () => {
  it('has a small copy of every face, all of them together under 80 KB', () => {
    expect(faces.length).toBe(24);
    const sizes = faces.map((f) => {
      const small = wallFace(f);
      expect(small).toMatch(/^\/avatars\/wall\/[\w-]+\.webp$/);
      return fs.statSync(`static${small}`).size;
    });
    expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThan(80 * 1024);
  });
  it('is what the first screen draws, after everything that matters more', () => {
    const screen = fs.readFileSync('src/lib/screens/LandingScreen.svelte', 'utf8');
    expect(screen).toMatch(/<img src=\{wallFace\(w\.av\)\}[^>]*fetchpriority="low"/);
    expect(screen).not.toContain('src={w.av}');
  });
  it('leaves any other address alone', () => expect(wallFace('/x/a1.png')).toBe('/x/a1.png'));
});
