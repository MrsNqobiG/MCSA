import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { plan, only } from '../../tools/e2e-part.mjs';

/** L764: CI shares the browser tests out by measured time. Every file in one part, never none, never two; and the parts about even. */
const files = fs.globSync('tests/e2e/**/*.spec.ts').map((f) => path.relative('tests/e2e', f).split(path.sep).join('/'));
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
const parts = new Map([...ci.matchAll(/^\s+- \{ project: ([a-z-]+), part: \d+, parts: (\d+) \}$/gm)].map((m) => [m[1], Number(m[2])]));

describe('the browser tests shared out between CI parts', () => {
  it('CI asks this plan which files to run, and names every part it made', () => {
    expect(ci).toContain('files=$(node tools/e2e-part.mjs "$RUNNER_TEMP/ci-out/expected-tests.json" ${{ matrix.project }} ${{ matrix.part }} ${{ matrix.parts }}) || exit 1');
    expect(ci).not.toContain('--shard=');
    const named = ci.match(/for p in (chromium[^;]+);/)![1].split(' ').sort();
    expect(named).toEqual([...parts].flatMap(([b, n]) => Array.from({ length: n }, (_, i) => `${b}-${i + 1}-of-${n}`)).sort());
  });
  it.each([...parts])('%s in %i parts: every file once, and no part far longer than another', (browser, n) => {
    const p = plan(files, browser, n);
    expect(p.flatMap((x) => x.files).sort()).toEqual([...files].sort());
    const s = p.map((x) => x.seconds);
    expect(Math.max(...s) - Math.min(...s)).toBeLessThan(120);
  });
  it('the order of the list changes nothing, and a new test file still gets a part', () => {
    expect(plan([...files].reverse(), 'firefox', 3)).toEqual(plan(files, 'firefox', 3));
    expect(plan([...files, 'brand-new.spec.ts'], 'webkit', 2).flatMap((x) => x.files)).toContain('brand-new.spec.ts');
  });
  it('a name matches its own file only', () => {
    const hits = files.map((f) => files.filter((g) => new RegExp(only(f)).test('/x/tests/e2e/' + g)));
    expect(hits).toEqual(files.map((f) => [f]));
  });
});
