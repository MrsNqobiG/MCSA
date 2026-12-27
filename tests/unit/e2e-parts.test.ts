import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkParts, ENGINES, SPEED } from '../../scripts/audit/e2e-parts.mjs';

/** L736: the browser suites run in parts. Each way a test could go unrun must turn the count red. */
const FILES: Record<string, string[]> = { chromium: ['a', 'b', 'c'], firefox: ['a', 'b', 'c'], webkit: ['a', 'b', 'c'], 'mobile-chrome': ['a', 'b', 'c'], 'mobile-safari': ['a', 'b', 'c'] };
const PARTS: Record<string, number> = { chromium: 3, firefox: 3, webkit: 3, 'mobile-chrome': 3, 'mobile-safari': 3 };
const report = (engine: string, files: string[]) => JSON.stringify({ suites: files.map((f) => ({ file: `${f}.spec.ts`, specs: [], suites: [{ specs: [1, 2].map((n) => ({ id: `${engine}-${f}-${n}`, file: `${f}.spec.ts`, title: `test ${n}`, tests: [{ projectName: engine, status: 'expected' }] })) }] })) });

function whole() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-parts-'));
  for (const engine of ENGINES) for (let n = 1; n <= PARTS[engine]; n++) {
    const d = path.join(dir, `ci-${engine}-${n}-of-${PARTS[engine]}`);
    fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'expected-tests.json'), report(engine, FILES[engine]));
    fs.writeFileSync(path.join(d, 'e2e-report.json'), report(engine, PARTS[engine] === 1 ? FILES[engine] : [FILES[engine][n - 1]]));
  }
  // L890: the speed test is on Chromium's list, and ran by itself in its third part
  for (const n of [1, 2, 3]) fs.writeFileSync(path.join(dir, `ci-chromium-${n}-of-3`, 'expected-tests.json'), report('chromium', [...FILES.chromium, 'interaction-latency']));
  fs.writeFileSync(path.join(dir, 'ci-chromium-3-of-3', SPEED.report), report('chromium', ['interaction-latency']));
  return dir;
}
const after = (change: (dir: string) => void) => { const dir = whole(); change(dir); const { fails } = checkParts(dir); fs.rmSync(dir, { recursive: true }); return fails.join('\n'); };
const put = (dir: string, part: string, file: string, engine: string, files: string[]) => fs.writeFileSync(path.join(dir, part, file), report(engine, files));

describe('the browser parts add up to the whole suite', () => {
  it('passes when every listed test ran in exactly one part', () => { expect(after(() => {})).toBe(''); });
  it('fails when a part is missing', () => { expect(after((d) => fs.rmSync(path.join(d, 'ci-firefox-2-of-3'), { recursive: true }))).toMatch(/firefox: part 2 of 3 is missing[\s\S]*2 listed test\(s\) ran in no part/); });
  it.each(ENGINES)('fails when %s lacks any one of its parts', (engine) => { for (let n = 1; n <= PARTS[engine]; n++) expect(after((d) => fs.rmSync(path.join(d, `ci-${engine}-${n}-of-${PARTS[engine]}`), { recursive: true }))).toContain(`${engine}: part ${n} of ${PARTS[engine]} is missing`); });
  it('fails when a whole engine is missing', () => { expect(after((d) => [1, 2, 3].forEach((n) => fs.rmSync(path.join(d, `ci-mobile-chrome-${n}-of-3`), { recursive: true })))).toContain('mobile-chrome: no part reported'); });
  it('fails when there is nothing at all', () => { expect(checkParts('/nowhere-at-all').fails).toHaveLength(ENGINES.length); });
  it('fails when a part ran nothing', () => { expect(after((d) => put(d, 'ci-webkit-1-of-3', 'e2e-report.json', 'webkit', []))).toContain('webkit: part 1 ran no tests'); });
  it('fails when the full list is empty, even if nothing ran either', () => { expect(after((d) => { for (const n of [1, 2, 3]) for (const f of ['expected-tests.json', 'e2e-report.json']) put(d, `ci-webkit-${n}-of-3`, f, 'webkit', []); })).toContain("part 1's full list is empty"); });
  it('fails, naming it, when a spec was left out', () => { expect(after((d) => { for (const n of [1, 2, 3]) put(d, `ci-firefox-${n}-of-3`, 'expected-tests.json', 'firefox', ['a', 'b', 'c', 'forgotten']); })).toContain('forgotten.spec.ts › test 1'); });
  it('fails when a part was cut off before it wrote its report', () => { expect(after((d) => fs.rmSync(path.join(d, 'ci-firefox-3-of-3', 'e2e-report.json')))).toContain('part 3 has no readable e2e-report.json'); });
  it('fails when a test ran in two parts, or was not listed', () => {
    expect(after((d) => put(d, 'ci-firefox-1-of-3', 'e2e-report.json', 'firefox', ['a', 'b']))).toContain('in two parts: b.spec.ts');
    expect(after((d) => put(d, 'ci-firefox-1-of-3', 'e2e-report.json', 'firefox', ['a', 'z']))).toContain('the full list does not name');
  });

  it('L890: fails when the speed test did not run, ran beside others, ran twice, or is off the list', () => {
    const own = 'ci-chromium-3-of-3', alone = 'did not run by itself', both = (d: string, files: string[]) => { for (const n of [1, 2, 3]) put(d, `ci-chromium-${n}-of-3`, 'expected-tests.json', 'chromium', files); };
    expect(after((d) => fs.rmSync(path.join(d, own, SPEED.report)))).toContain(alone);
    expect(after((d) => put(d, own, SPEED.report, 'chromium', []))).toContain(alone);
    expect(after((d) => { fs.rmSync(path.join(d, own, SPEED.report)); put(d, own, 'e2e-report.json', 'chromium', ['c', 'interaction-latency']); })).toContain(alone);
    expect(after((d) => put(d, own, 'e2e-report.json', 'chromium', ['c', 'interaction-latency']))).toContain('ran twice in part 3: interaction-latency.spec.ts');
    expect(after((d) => { both(d, ['a', 'b', 'c']); fs.rmSync(path.join(d, own, SPEED.report)); })).toContain(alone); // the file is gone, or renamed
  });

  it('the report reads every part the workflow runs, and finds the latency figures in whichever Chromium part has them', () => {
    const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
    const run = [...ci.matchAll(/- \{ project: ([a-z-]+), part: (\d+), parts: (\d+) \}/g)].map((m) => `${m[1]}-${m[2]}-of-${m[3]}`);
    expect(ci.match(/for p in (chromium-1[^;]+); do/)![1].split(' ').sort()).toEqual(run.sort());
    // the parts here are the workflow's own, so the cases above stand for what really runs; and each part's three steps are counted, one short of all of them
    expect(run.sort()).toEqual(ENGINES.flatMap((e) => Array.from({ length: PARTS[e] }, (_, i) => `${e}-${i + 1}-of-${PARTS[e]}`)).sort());
    expect(Number(ci.match(/SUMMARY\.txt\)" -ge (\d+) \]/)![1])).toBe(19 + 3 * run.length);
    expect(ci).toContain('ls ci-chromium-*/interaction-latency.json');
    expect(ci).not.toMatch(/ci-chromium-\d/);
  });
});
