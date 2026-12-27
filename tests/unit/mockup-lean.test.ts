import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { parseAst } from 'vite';
import { lean, readBy, NOT_SHOWN } from '../../tools/vite/mockup-lean.mjs';
import { knownFiles } from '../../tools/vite/known-files.mjs';

/** L1126: what the browser's copy of the design's logic leaves out is really not used, and nothing else goes with it. */
const code = fs.readFileSync('src/lib/mockup/logic.js', 'utf8');
const read = (s: string) => parseAst(s);
const shows = async (s: string, props: object) => {
  const m = await import('data:text/javascript,' + encodeURIComponent(s.replace(/^import .*$/m, 'class DCLogic { constructor(p) { this.props = p; } setState() {} }')));
  return new m.Component(props).renderVals() as Record<string, unknown>;
};

describe('the design logic a phone downloads (L1126)', () => {
  it('no screen reads what is left out', () => { expect(readBy('.', NOT_SHOWN)).toEqual([]); });
  it('a name a screen does read would be found', () => { expect(readBy('.', ['posts']).length).toBeGreaterThan(0); });
  it('everything else is the same, on every kind of screen', async () => {
    const short = lean(code, read);
    expect(short.replace(/\s+/g, ' ').length).toBeLessThan(code.replace(/\s+/g, ' ').length - 1500);
    for (const startScreen of ['landing', 'home', 'rooms', 'mod', 'pro1', 'settings', 'help', 'crisis']) {
      const [all, some] = await Promise.all([shows(code, { startScreen }), shows(short, { startScreen })]);
      expect(Object.keys(all).filter((k) => !(k in some)).sort()).toEqual([...NOT_SHOWN].sort());
      for (const k of Object.keys(some)) expect(JSON.stringify(some[k]), `${startScreen} ${k}`).toBe(JSON.stringify(all[k]));
    }
  });
  it('a name the design no longer has stops the build', () => { expect(() => lean(code, read, ['neverThere'])).toThrow(/neverThere/); });
});

describe("the list of each page's files (L1126)", () => {
  it('leaves out only what every page has already loaded', () => {
    const p = knownFiles(), chunk = (fileName: string, imports: string[], facadeModuleId = '', isEntry = false) => [fileName, { type: 'chunk', fileName, imports, facadeModuleId, isEntry }];
    (p.generateBundle as unknown as (o: null, b: object) => void)(null, Object.fromEntries([
      chunk('entry/app.js', ['c/run.js'], 'app.js', true), chunk('nodes/0.js', ['c/round.js'], '/k/nodes/0.js', true), chunk('nodes/7.js', ['c/run.js', 'c/own.js'], '/k/nodes/7.js', true),
      chunk('c/run.js', []), chunk('c/round.js', ['c/deep.js']), chunk('c/deep.js', []), chunk('c/own.js', [])]));
    const pick = (p.config as unknown as () => { build: { modulePreload: { resolveDependencies: (f: string, d: string[]) => string[] } } })().build.modulePreload.resolveDependencies;
    expect(pick('nodes/7.js', ['nodes/7.js', 'c/run.js', 'c/deep.js', 'c/own.js'])).toEqual(['nodes/7.js', 'c/own.js']);
    expect(pick('nodes/0.js', ['nodes/0.js', 'c/round.js'])).toEqual(['nodes/0.js']);
  });
});
