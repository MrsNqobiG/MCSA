import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkOutcomes, fromWorkflow, MUST } from '../../scripts/audit/ci-outcomes.mjs';

/** L786: each way a step could fail or go unrun must turn the last gate red, and say which step. */
const ci = fs.readFileSync('.github/workflows/ci.yml', 'utf8');
const made: string[] = [];
afterAll(() => { for (const d of made) fs.rmSync(d, { recursive: true }); });

/** what a green run leaves behind: the lines come from ci.yml's own "record" steps */
function run(change: (dir: string) => void = () => {}, yml = ci) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-outcomes-'));
  made.push(dir);
  const write = (folder: string, job: string) => {
    const body = ci.slice(ci.indexOf(`\n  ${job}:\n`) + 1).split(/\n {2}(?=[\w-]+:\n)/)[0];
    fs.mkdirSync(path.join(dir, folder));
    fs.writeFileSync(path.join(dir, folder, 'OUTCOMES.txt'), [...body.matchAll(/echo "([\w-]+: *)\$\{\{ steps\.[\w-]+\.outcome \}\}"/g)].map((m) => `${m[1]}success\n`).join(''));
  };
  for (const [job, { dir: d }] of Object.entries(MUST)) for (const f of d ? [d] : fromWorkflow(ci).parts.map((p) => p.dir)) write(f, job);
  change(dir);
  return checkOutcomes(dir, yml);
}
const edit = (folder: string, a: RegExp, b: string) => (dir: string) => { const f = path.join(dir, folder, 'OUTCOMES.txt'), was = fs.readFileSync(f, 'utf8'); expect(was).toMatch(a); fs.writeFileSync(f, was.replace(a, b)); };
const said = (r: { fails: string[] }) => r.fails.join('\n');

describe('the last gate knows every step by name', () => {
  it('passes a green run, and asks for no less than the count it replaces', () => {
    const r = run();
    expect(said(r)).toBe('');
    expect(r.steps).toBeGreaterThanOrEqual(56);
  });
  it.each(['failure', 'cancelled', 'skipped', ''])('fails on a step that ended in "%s"', (end) => { expect(said(run(edit('ci-main', /tier1: *success/, `tier1:     ${end}`)))).toBe(`ci-main: tier1 ended in "${end || 'nothing'}"`); });
  it('names one single step that is not reported (the old count let one go)', () => { expect(said(run(edit('ci-drills', /gameday:.*\n/, '')))).toBe('ci-drills: gameday is not reported'); });
  it('fails when a step is reported twice', () => { expect(said(run(edit('ci-main', /^/, 'build: success\n')))).toContain('build is reported 2 times'); });
  it('fails when a browser part, or a whole job, left nothing', () => {
    expect(said(run((d) => fs.rmSync(path.join(d, 'ci-firefox-2-of-3'), { recursive: true })))).toContain('ci-firefox-2-of-3: no OUTCOMES.txt');
    expect(said(run((d) => fs.rmSync(path.join(d, 'ci-main'), { recursive: true })))).toContain('ci-main: no OUTCOMES.txt');
    expect(checkOutcomes('/nowhere-at-all', ci).fails.length).toBeGreaterThan(10);
  });
  it('fails when a step is taken out of ci.yml but not out of the list', () => {
    const less = ci.replace(/ {6}- id: tier1\n[\s\S]*?(?= {6}- name: record)/, '');
    expect(less).not.toBe(ci);
    expect(said(run(edit('ci-main', /tier1:.*\n/, ''), less))).toContain('tier1 is not reported');
  });
  it('fails when a new step holds back its failure and nobody records it', () => {
    const more = ci.replace('      - id: tier1\n', '      - id: brandnew\n        continue-on-error: true\n        run: "true"\n      - id: tier1\n');
    expect(said(run(undefined, more))).toBe('ci-main: brandnew is not reported');
    expect(said(run(undefined, more.replace('- id: brandnew\n        continue', '- continue')))).toContain('no id before it');
  });
  it('fails when a new job holds back a failure, or a job or an engine is gone', () => {
    expect(said(run(undefined, `${ci}\n  extra:\n    steps:\n      - id: x\n        continue-on-error: true\n`))).toContain('extra: holds back the failure of x');
    expect(said(run(undefined, ci.replace('\n  drills:\n', '\n  drillz:\n')))).toContain('drills: ci.yml has no such job');
    expect(said(run(undefined, ci.replace(/ +- \{ project: webkit,.*\n/g, '')))).toContain('webkit: ci.yml has no browser part');
  });
  it('is the gate that CI runs', () => { expect(ci).toMatch(/node scripts\/audit\/ci-outcomes\.mjs "\$RUNNER_TEMP\/ci-out" \|\| bad=1/); });
});
