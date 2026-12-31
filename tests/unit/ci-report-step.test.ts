import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** L782: CI's `report` job looked for Chromium's results under a fixed part name, so it broke when Chromium was cut in two.
 * It runs only at the very end of a run. Here its own script runs on made-up results of every part in the matrix. */
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8').split('\n');
const script = (name: string) => {
  const at = ci.findIndex((l) => l.trim() === `- name: ${name}`), run = ci.findIndex((l, i) => i > at && l.trim() === 'run: |');
  const pad = ci[run].search(/\S/) + 2, end = ci.findIndex((l, i) => i > run && l.trim() !== '' && l.search(/\S/) < pad);
  return ci.slice(run + 1, end < 0 ? undefined : end).map((l) => l.slice(pad)).join('\n').replace(/\$\{\{.*?\}\}/g, 'x');
};
const parts = [...ci.join('\n').matchAll(/\{ project: ([\w-]+), part: (\d), parts: (\d) \}/g)].map((m) => ({ project: m[1], name: `${m[1]}-${m[2]}-of-${m[3]}` }));
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-report-'));
afterAll(() => fs.rmSync(root, { recursive: true }));

function summary(latencyIn: string) {
  const out = path.join(root, latencyIn, 'ci-out');
  for (const p of parts) {
    const d = path.join(out, `ci-${p.name}`);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'OUTCOMES.txt'), 'install:   success\n');
    fs.writeFileSync(path.join(d, 'e2e-report.json'), '{}');
    if (p.name === latencyIn) fs.writeFileSync(path.join(d, 'interaction-latency.json'), JSON.stringify({ cpuSlowdown: 4, budgetMs: 200, rows: [{ interaction: 'home to help', worstEventMs: 88 }] }));
    if (p.name === latencyIn) fs.writeFileSync(path.join(d, 'interaction-latency-busy.json'), JSON.stringify({ cpuSlowdown: 4, budgetMs: 200, rows: [96, 208, 104, 120, 312].map((ms) => ({ interaction: 'home → help', worstEventMs: ms, machineBusyPct: 80 })) }));
  }
  // as GitHub runs it: stop at the first command that fails
  return execFileSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', script('summarise')], { env: { ...process.env, RUNNER_TEMP: path.join(root, latencyIn), GITHUB_WORKSPACE: process.cwd(), GITHUB_STEP_SUMMARY: path.join(root, latencyIn, 'page.md') }, encoding: 'utf8' });
}

describe("CI's report step", () => {
  const chromium = parts.filter((p) => p.project === 'chromium');
  it('finds the matrix', () => { expect(parts.length).toBeGreaterThan(5); expect(chromium.length).toBeGreaterThan(0); });
  it.each(chromium.map((p) => p.name))('reads the latency numbers when %s has them, and every part of the matrix', (name) => {
    const text = summary(name);
    expect(text).toContain('home to help 88 ms');
    for (const p of parts) expect(text).toMatch(new RegExp(`^${p.name} \\| install: +success$`, 'm'));
  });
  it('still prints every part when no latency numbers were written, as when that test never ran', () => {
    const text = summary('none');
    expect(text).toContain('interaction latency, by itself: NOT MEASURED');
    expect(text).toContain('busy machine: NOT MEASURED');
    expect(fs.readFileSync(path.join(root, 'none', 'page.md'), 'utf8')).toMatch(/by itself: NOT MEASURED[\s\S]*busy machine: NOT MEASURED/);
    expect(text).toContain('mobile-safari offline card');
  });
  it('L1016: says how often a page was quiet and the test tool never said so, and stops nothing', () => {
    const d = path.join(root, 'lost', 'ci-out', `ci-${parts.find((p) => p.project === 'firefox')?.name}`);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, '07-e2e-playwright.log'), '  ok 1\n\nQUIET, BUT NEVER SAID — /: loaded\n  ok 2\nQUIET, BUT NEVER SAID — /help: loaded\n');
    const text = summary('lost');
    expect(text).toContain('  quiet, but never said, firefox: 2 times');
    expect(text).toContain('  quiet, but never said, chromium: NOT KNOWN (no log)');
  });
  it('L892: over the limit beside other tests is written down, on the run\'s page too, and stops nothing', () => {
    const text = summary(chromium[0].name), line = 'busy machine | home → help: middle 120 ms, slowest 312 ms, 2 of 5 over 200 ms';
    expect(text).toContain(line);
    expect(fs.readFileSync(path.join(root, chromium[0].name, 'page.md'), 'utf8')).toContain(line);
    // the gate reads the summary for a step that did not succeed: none of these lines may look like one
    expect(text.split('\n').filter((l) => /busy machine|interaction latency/.test(l) && /:\s+(failure|cancelled|skipped|missing|success)$/.test(l))).toEqual([]);
  });
});
