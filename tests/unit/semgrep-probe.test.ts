import { describe, it, expect, afterAll } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * L903g (gate minor 22): the probe's file safety, with a STUB semgrep in a temp copy (never the real src/). It must refuse
 * a probe path that already exists and leave that file untouched (L903c: the old guard deleted it), and remove exactly the
 * files it created, whatever semgrep does.
 */
const dirs: string[] = [];
afterAll(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });
const PROBE = fs.readFileSync('tools/semgrep-probe.mjs', 'utf8');
const targets = [...PROBE.matchAll(/to: '(src\/[^']+)'/g)].map((m) => m[1]);
const mapped = [...PROBE.matchAll(/\.\.\.\[([^\]]+)\]\.map\(\(m\) => \(\{ from: '[^']+', to: `([^`]+)`/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => m[2].replace('${m}', x[1])));
const ALL = [...targets, ...mapped];

function sandbox(stub: string) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'probe '));
  dirs.push(d);
  fs.mkdirSync(path.join(d, 'tools'), { recursive: true });
  fs.copyFileSync('tools/semgrep-probe.mjs', path.join(d, 'tools/semgrep-probe.mjs'));
  fs.cpSync('scripts/semgrep', path.join(d, 'scripts/semgrep'), { recursive: true });
  for (const t of ALL) fs.mkdirSync(path.join(d, path.dirname(t)), { recursive: true });
  const sg = path.join(d, 'stub-semgrep.cjs');
  fs.writeFileSync(sg, `#!${process.execPath}\n${stub}`);
  fs.chmodSync(sg, 0o755);
  return { d, sg };
}
// a stub that reports every rule as firing on every scanned probe/sentinel path, as real semgrep would on a healthy tree
const HEALTHY = `const ids=['mcsa-crisis-no-limiter','mcsa-hooks-no-limiter-call','mcsa-help-never-gated-by-consent','mcsa-crisis-response-carries-help','mcsa-consent-before-checkin-write','mcsa-consent-before-review-item-write','mcsa-no-raw-html-dom','mcsa-no-raw-html-dom-computed','mcsa-no-raw-html-svelte','mcsa-no-raw-html-svelte-bind'];
const fs=require('fs');const files=${JSON.stringify(ALL)}.filter((f)=>fs.existsSync(f)&&!f.includes('/api/posts/'));
const results=files.flatMap((p)=>ids.map((id)=>({check_id:id,path:p}))).concat([{check_id:'sentinel-checkins',path:'src/lib/server/checkin.ts'},{check_id:'sentinel-review_items',path:'src/lib/server/posts.ts'}]);
process.stdout.write(JSON.stringify({results,errors:[]}));process.exit(1);`;
const run = (d: string, sg: string) => spawnSync(process.execPath, ['tools/semgrep-probe.mjs', sg], { cwd: d, encoding: 'utf8', timeout: 30_000 });
const left = (d: string) => ALL.filter((t) => fs.existsSync(path.join(d, t)));

describe('semgrep-probe file safety', () => {
  it('finds every probe target in the source (the test is not vacuous)', () => {
    expect(ALL.length).toBeGreaterThanOrEqual(20);
  });
  it('a healthy run passes and leaves no probe file behind', () => {
    const { d, sg } = sandbox(HEALTHY);
    const r = run(d, sg);
    expect(r.stdout).toContain('PASS semgrep-probe');
    expect(left(d)).toEqual([]);
  });
  it('an existing file at a probe path is refused and kept, byte for byte; nothing else is left', () => {
    const { d, sg } = sandbox(HEALTHY);
    const keep = path.join(d, ALL[3]);
    fs.writeFileSync(keep, 'REAL FILE\n');
    const r = run(d, sg);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain(`refusing to overwrite an existing file: ${ALL[3]}`);
    expect(fs.readFileSync(keep, 'utf8')).toBe('REAL FILE\n');
    expect(left(d)).toEqual([ALL[3]]);
  });
  it('a semgrep crash fails the probe and still removes every probe it created', () => {
    const { d, sg } = sandbox("process.stderr.write('boom');process.exit(2);");
    const r = run(d, sg);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('semgrep failed (2)');
    expect(left(d)).toEqual([]);
  });
});
