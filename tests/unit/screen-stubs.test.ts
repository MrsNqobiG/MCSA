// Screen skeletons (tools/gemini/scaffold.mjs, operator 15 Dec: "Yes to both"). A skeleton must never pass for a built
// screen: hidden outside demo builds, tracked as "stub" (still to do), help first, and never a help or crisis route.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore plain JS module
import { check } from '../../tools/gemini/scaffold.mjs';

const walk = (d: string): string[] => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name).split(path.sep).join('/')])) : []);
const pages = walk('src/routes').filter((f) => f.endsWith('+page.svelte') && /\/\/ STUB \S+/.test(fs.readFileSync(f, 'utf8')));
const cfg = fs.existsSync('config/screens-612.v0.json') ? JSON.parse(fs.readFileSync('config/screens-612.v0.json', 'utf8')).entries ?? {} : {};

describe('every skeleton stays a skeleton until it is built', () => {
  // With no skeleton left (none made yet, or all built) the suite must still hold a test, or vitest fails it as
  // empty (seen 17 Dec: this branch has none committed, and Gemini's batches built all five pilot skeletons).
  if (!pages.length) it('no skeleton pages right now: nothing can pass for a built screen', () => expect(pages).toEqual([]));
  for (const f of pages) {
    const code = /\/\/ STUB (\S+)/.exec(fs.readFileSync(f, 'utf8'))![1];
    const server = f.replace('+page.svelte', '+page.server.ts');
    it(`${f} (${code}): a plain 404 outside demo builds`, () => {
      expect(fs.readFileSync(server, 'utf8')).toMatch(/if \(!showcaseOn\(env\)\) error\(404, 'Not found'\);/);
    });
    it(`${f} (${code}): tracked as "stub", never works/partly`, () => expect(cfg[code]?.status).toBe('stub'));
    it(`${f} (${code}): help comes first, outside the shell`, () => {
      const s = fs.readFileSync(f, 'utf8');
      expect(s.indexOf('<HelpLink />')).toBeGreaterThan(0);
      expect(s.indexOf('<HelpLink />')).toBeLessThan(s.indexOf('<LookPage>'));
    });
    it(`${f} (${code}): not a help or crisis route`, () => expect(f).not.toMatch(/routes\/(help|crisis|heavy-day|escalat|sos|emergency)/i));
  }
});

describe('the scaffolder refuses what must stay hand-built', () => {
  const none = () => false;
  it('help and crisis screens', () => {
    expect(check('HP-03', '/no-counsellor', none)).toMatch(/stay plain/);
    expect(check('ON-05', '/help/about', none)).toMatch(/stay plain/);
  });
  it("the mock-up's own screens", () => expect(check('A16', '/feed', none)).toMatch(/mock-up/));
  it('codes not on the list, odd routes, existing routes', () => {
    expect(check('ZZ-9', '/x', none)).toMatch(/not on the 612 list/);
    expect(check('ON-05', '/../etc', none)).toMatch(/plain-lower-case/);
    expect(check('ON-05', '/Welcome', none)).toMatch(/plain-lower-case/);
    expect(check('ON-05', '/welcome/about', () => true)).toMatch(/already exists/);
  });
});
