import { describe, it, expect, afterAll } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { only } from '../../tools/e2e-part.mjs';
import { SPEED } from '../../scripts/audit/e2e-parts.mjs';

/** L890: CI runs the speed test by itself, then the rest. Here the step's own script runs with stand-ins for npx and node. */
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8').split('\n');
const at = ci.findIndex((l) => l.trim() === 'speed=0; ' + `alone='${only(SPEED.file)}'`), end = ci.findIndex((l, i) => i > at && l.trim() === 'exit $speed');
const step = ci.slice(at, end + 1).join('\n').replace(/\$\{\{ matrix\.project \}\}/g, 'chromium');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-speed-'));
afterAll(() => fs.rmSync(root, { recursive: true }));

let n = 0;
function run(files: string[], fails: 'speed' | 'rest' | 'none') {
  const dir = path.join(root, String(++n)), out = path.join(dir, 'ci-out');
  fs.mkdirSync(path.join(dir, 'test-results'), { recursive: true }); fs.mkdirSync(out);
  // as Playwright does: each run empties test-results; only the speed test writes the figures
  const stubs = `ran="$PWD/ran"; node() { :; }
npx() { rm -rf test-results; mkdir test-results; printf '%s\\n' "$*" >> "$ran"
  case "$*" in *--workers=1*) echo '{}' > test-results/interaction-latency.json; echo '{}' > "$PLAYWRIGHT_JSON_OUTPUT_FILE"; echo '  4 passed'; [ ${fails} != speed ] ;; *) echo '  9 passed'; [ ${fails} != rest ] ;; esac; }
files='${files.map(only).join(' ')}'\n`;
  const r = spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', stubs + step], { cwd: dir, env: { ...process.env, RUNNER_TEMP: dir }, encoding: 'utf8' });
  return { status: r.status, ran: fs.readFileSync(path.join(dir, 'ran'), 'utf8').trim().split('\n'), out: fs.readdirSync(out).sort(), log: fs.readFileSync(path.join(out, '07-e2e-playwright.log'), 'utf8') };
}
const speed = `playwright test --project=chromium --workers=1 ${only(SPEED.file)}`, rest = `playwright test --project=chromium ${only('a.spec.ts')} ${only('b.spec.ts')}`;

describe('the speed test on the way to the help numbers runs by itself', () => {
  it('finds the step', () => { expect(at).toBeGreaterThan(0); expect(end).toBeGreaterThan(at); });
  it.each([[[SPEED.file, 'a.spec.ts', 'b.spec.ts']], [['a.spec.ts', SPEED.file, 'b.spec.ts']], [['a.spec.ts', 'b.spec.ts', SPEED.file]]])('first, with one worker, then the others without it: %j', (files) => {
    const r = run(files, 'none');
    expect(r.ran).toEqual([speed, rest]);
    expect(r.status).toBe(0);
    expect(r.out).toEqual(expect.arrayContaining([SPEED.report, 'interaction-latency.json'])); // kept, though the second run empties test-results
    expect(r.log).toMatch(/4 passed[\s\S]*9 passed/);
  });
  it('over its limit, the rest still runs, and the step fails', () => { const r = run(['a.spec.ts', SPEED.file, 'b.spec.ts'], 'speed'); expect(r.ran).toEqual([speed, rest]); expect(r.status).toBe(1); });
  it('a failure among the others fails the step', () => { expect(run(['a.spec.ts', SPEED.file, 'b.spec.ts'], 'rest').status).not.toBe(0); });
  it('a part without it runs its files once', () => { const r = run(['a.spec.ts', 'b.spec.ts'], 'none'); expect(r.ran).toEqual([rest]); expect(r.out).not.toContain(SPEED.report); expect(r.status).toBe(0); });
  it('its limit, its slowdown and every step are what they were', () => {
    const spec = fs.readFileSync(`tests/e2e/${SPEED.file}`, 'utf8');
expect(spec).toContain('const BUDGET_MS = 200;'); expect(spec).toContain('const CPU_SLOWDOWN = 4;');
    expect(spec.match(/^test\(/gm)).toHaveLength(3); expect(spec.match(/expect\(ms\)\.toBeLessThanOrEqual\(BUDGET_MS\);/g)).toHaveLength(3);
    expect(spec.match(/record\(\{ interaction: '([^']+)'/g)).toEqual(["record({ interaction: 'A7 not-safe → numbers'", "record({ interaction: 'A7 not-safe → numbers, after warm-up'", "record({ interaction: 'home → help'"]);
    // L892: the taps themselves are shared with the busy-machine record: what is waited for and tapped, and what is timed
    const taps = fs.readFileSync('tests/e2e/latency-taps.ts', 'utf8');
    expect([...taps.matchAll(/waitForTimeout\((\d+)\)/g)].map((m) => m[1])).toEqual(['300', '500', '300', '500']); // the first is reported()'s own, after each tap
    expect(taps.match(/toBeVisible\(\);\n {2}await reported\(page\);\n {2}return worst\(page\);/g), 'L850: each tap is waited for until the browser has reported it').toHaveLength(3);
    expect(taps).toMatch(/const reported = async \(page: Page\) => \{ await page\.waitForTimeout\(300\); await expect\.poll\(async \(\) => \(await worst\(page\)\)\.ms, .*\.toBeGreaterThan\(0\); \};/);
    expect(taps.match(/await observe\(page\);\n {2}await (button|help)\.click\(\);\n {2}await expect\(page\.locator\(`a\[href="\$\{FIRST_TEL\}"\]`\)\.first\(\)\)\.toBeVisible\(\);/g)).toHaveLength(3);
    expect(taps).toContain("ms: e.duration"); expect(taps).toContain('b.duration > a.duration');
  });
});
