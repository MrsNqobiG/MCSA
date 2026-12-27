import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { busyLines, FILE, ROUNDS, TAPS } from '../../scripts/audit/latency-busy.mjs';

/** L892: the busy-machine figures are written down and never fail a run; a missing one is said, never left out or made to look good. */
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'latency-busy-'));
afterAll(() => fs.rmSync(root, { recursive: true }));
let n = 0;
const folder = (content?: string) => {
  const dir = path.join(root, String(++n));
  for (const p of ['ci-chromium-1-of-3', 'ci-chromium-2-of-3']) fs.mkdirSync(path.join(dir, p), { recursive: true });
  if (content !== undefined) fs.writeFileSync(path.join(dir, 'ci-chromium-2-of-3', FILE), content);
  return dir;
};
const rows = (figures: (number | null)[][]) => JSON.stringify({ budgetMs: 200, cpuSlowdown: 4, rows: figures.flatMap((ms, i) => ms.map((m) => ({ interaction: TAPS[i], worstEventMs: m, machineBusyPct: 70 + i }))) });

describe('the tap to the help numbers beside other tests', () => {
  it('gives middle, slowest and how many were over the limit', () => {
    expect(busyLines(folder(rows([[208, 96, 104, 120, 112], [80, 80, 80, 80, 80], [600, 184, 312, 208, 176]])))).toEqual([
      'busy machine, written down only (4x CPU, beside other tests, processors 70 to 72% busy, this test included):',
      `busy machine | ${TAPS[0]}: middle 112 ms, slowest 208 ms, 1 of 5 over 200 ms`,
      `busy machine | ${TAPS[1]}: middle 80 ms, slowest 80 ms, 0 of 5 over 200 ms`,
      `busy machine | ${TAPS[2]}: middle 208 ms, slowest 600 ms, 3 of 5 over 200 ms`
    ]);
  });
  it('says so when a round, a tap or the whole record is missing', () => {
    const lines = busyLines(folder(rows([[96, null, 104, null, 100], [null, null, null, null, null]])));
    expect(lines[1]).toBe(`busy machine | ${TAPS[0]}: middle 100 ms, slowest 104 ms, 0 of 3 over 200 ms; 2 of 5 rounds NOT MEASURED`);
    expect(lines[2]).toBe(`busy machine | ${TAPS[1]}: NOT MEASURED (0 of 5 rounds gave a figure)`);
    expect(lines[3]).toBe(`busy machine | ${TAPS[2]}: NOT MEASURED (0 of 5 rounds gave a figure)`);
    for (const f of [folder(), folder('{"rows": [{'), folder('{}'), path.join(root, 'no such folder')]) expect(busyLines(f)).toEqual(['busy machine: NOT MEASURED (no figures were written)']);
  });
  it('never fails, whatever it reads', () => {
    for (const f of [folder(), folder('nonsense'), folder(rows([[900, 900, 900, 900, 900]]))]) expect(spawnSync('node', ['scripts/audit/latency-busy.mjs', f]).status).toBe(0);
  });
  it('the test that writes them holds nothing to a limit, and gives up in time', () => {
    const spec = fs.readFileSync('tests/e2e/interaction-latency-busy.spec.ts', 'utf8');
    expect(spec).not.toMatch(/\bexpect\(|test\.(skip|fixme|fail)/);
    expect(spec).toContain('Promise.race'); expect(ROUNDS).toBe(5);
  });
  it('runs where the limit test runs: Chromium only', () => { expect(fs.readFileSync('playwright.config.ts', 'utf8')).toMatch(/CHROMIUM_ONLY = \[[^\]]*interaction-latency-busy\.spec\.ts/); });
});
