// R5 — Best experience photographs (static/look/) are never precached by the service worker: a man in Offline-ready or
// Battery saver must not pay for photographs he never sees (operator 6 Nov: photography in Best experience only; CLAUDE.md
// §9 data-cost respect). In Best experience they load on demand and are kept after the first download, like avatar art.
// The help card's own caching is untouched (it is checked by its own tests).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const sw = fs.readFileSync('src/service-worker.ts', 'utf8');

describe('the worker and the photographs', () => {
  it('the install list leaves out /look/ as well as /avatars/', () => {
    const line = sw.match(/const shellAssets = \[[^\n]*\];/)?.[0] ?? '';
    expect(line).toContain("!f.startsWith('/avatars/')");
    expect(line).toContain("!f.startsWith('/look/')");
  });
  // the /look/ branch alone, up to the next branch (review: a fixed 900-char slice reached the avatar branch and passed
  // on ITS caches.match)
  const lookBlock = () => { const at = sw.indexOf("url.pathname.startsWith('/look/')"); return sw.slice(at, sw.indexOf("url.pathname.startsWith('/avatars/')", at)); };
  it('a photograph is served cache-first on demand, from the art cache, never the shell cache', () => {
    expect(sw).toMatch(/url\.pathname\.startsWith\('\/look\/'\)/);
    const block = lookBlock();
    expect(block.length).toBeGreaterThan(100);
    expect(block).toContain('keptOr(event.request, 8000, download(event.request))'); // the kept one first: run for real in tests/tier1/sw-stall.test.ts
    expect(sw.match(/const download = [^\n]*/)?.[0]).toContain('keep(ART, request, res)');
    expect(block).not.toContain('SHELL');
  });
  it('a photograph request has an explicit timeout (CLAUDE.md §4: every network call)', () => {
    expect(lookBlock()).toContain('keptOr(event.request, 8000,');
    expect(sw).toContain('const t = setTimeout(() => ctrl.abort(), ms);');
    expect(sw.match(/const download = [^\n]*/)?.[0]).toContain('fetch(request, { signal })');
  });
  it('a failed photograph is an honest empty answer, never a stand-in picture and never a thrown error', () => {
    const block = lookBlock();
    expect(block).toMatch(/new Response\(null, \{ status: 504/);
    expect(block).not.toContain('avatarPlaceholder');
  });
  it('the help card is still precached first and alone (unchanged)', () => {
    expect(sw).toContain("await help.add(new Request(HELP_URL, { cache: 'reload', redirect: 'error', signal: AbortSignal.timeout(60_000) }))");
  });
});

describe('the photographs on disk', () => {
  const man = JSON.parse(fs.readFileSync('static/look/manifest.json', 'utf8')) as { slots: Record<string, { avifBytes: number; webpBytes: number; width: number }> };
  it('every slot has both formats, and every file in static/look is a recorded slot', () => {
    const files = fs.readdirSync('static/look').filter((f) => f !== 'manifest.json');
    const expected = Object.keys(man.slots).flatMap((s) => [`${s}.avif`, `${s}.webp`]).sort();
    expect(files.sort()).toEqual(expected);
  });
  it('no photograph is wider than 2x its slot on a 360 px phone, and none over 25 KB (AVIF) or 32 KB (WebP)', () => {
    for (const [slot, s] of Object.entries(man.slots)) {
      expect(s.width, slot).toBeLessThanOrEqual(720);
      expect(s.avifBytes, slot).toBeLessThanOrEqual(25_000);
      expect(s.webpBytes, slot).toBeLessThanOrEqual(32_000);
      expect(fs.statSync(`static/look/${slot}.avif`).size, `${slot} recorded size`).toBe(s.avifBytes);
      expect(fs.statSync(`static/look/${slot}.webp`).size, `${slot} recorded webp size`).toBe(s.webpBytes);
      expect(fs.statSync(`static/look/${slot}.webp`).size, `${slot} webp on disk`).toBeLessThanOrEqual(32_000);
    }
  });
  it('all Best experience photographs together stay under 150 KB (AVIF)', () => {
    expect(Object.values(man.slots).reduce((a, s) => a + s.avifBytes, 0)).toBeLessThanOrEqual(150_000);
  });
});
