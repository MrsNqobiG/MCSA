import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import manifest from '../../static/avatars/wall/manifest.json';
import { wallSrc } from '../../src/lib/look/wall-src.js';

/**
 * GC15 (user, 21 Dec: "Shrink the avatars"). Landing shows 24 faces at 34 px. It was fetching the full pictures: 777 KB of
 * a 1,049 KB page, on prepaid data. It now fetches small copies made by tools/gen-wall-faces.mjs. The originals are untouched
 * (avatar-tones.test.ts holds their hashes).
 */
const faces = (() => {
  const logic = fs.readFileSync('src/lib/mockup/logic.js', 'utf8');
  const line = /const FACES = \[(.*)\];/.exec(logic)![1];
  return [...line.matchAll(/A\((\d+)\)|R\('([^']+)'\)/g)].map((m) => (m[1] ? `/avatars/a${m[1]}.png` : `/${m[2]}`));
})();
const sources = manifest.sources as Record<string, string>;

describe('Landing\'s wall of faces uses small copies', () => {
  it('every face on the wall has a small copy, made from the picture as it is now', () => {
    expect(faces).toHaveLength(24);
    expect(Object.keys(sources).sort()).toEqual([...faces].sort());
    for (const f of faces) {
      expect(wallSrc(f)).toMatch(/^\/avatars\/wall\/[a-z0-9-]+\.webp$/); // under /avatars/: never precached, placeholder offline
      const copy = fs.readFileSync('static' + wallSrc(f));
      expect(copy.subarray(8, 12).toString('latin1')).toBe('WEBP');
      expect(createHash('sha256').update(fs.readFileSync('static' + f)).digest('hex'), `${f} changed: run node tools/gen-wall-faces.mjs`).toBe(sources[f]);
    }
  });
  it('the whole wall is under 100 KB', () => {
    expect(faces.reduce((n, f) => n + fs.statSync('static' + wallSrc(f)).size, 0)).toBeLessThan(100 * 1024);
  });
  it('a picture that has no small copy is left as it is', () => {
    expect(wallSrc('/avatars/hero.png')).toBe('/avatars/hero.png');
  });
  it('Landing asks for the small copies, after what matters more', () => {
    const src = fs.readFileSync('src/lib/screens/LandingScreen.svelte', 'utf8');
    expect(src).toContain('<img src={wallSrc(w.av)} alt="" width="34" height="34" fetchpriority="low" decoding="async" />');
  });
});
