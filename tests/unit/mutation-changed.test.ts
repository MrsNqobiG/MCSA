import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { plan, collectChanged, score, verdict, summary } from '../../tools/mutation-modules.mjs';

/**
 * Workflow v2 §5 (L902, L902a, L902b, L902c): mutation-test what a unit changed. plan() sorts changed paths into modules
 * to run and what cannot be proven; collectChanged() gathers them; score() refuses infrastructure crashes as kills;
 * verdict() and summary() never call a run "proven".
 */
const MODULES = {
  triage: { file: 'src/lib/server/triage.ts', tests: ['tests/tier1/crisis-spine.test.ts'] },
  lexicon: { file: 'src/lib/lexicon.js', tests: ['tests/tier1/crisis-spine.test.ts', 'tests/unit/clinical-rules.test.ts'] }
};

describe('plan()', () => {
  it('runs a module whose file changed, once', () => {
    expect(plan(['src/lib/server/triage.ts', 'src/lib/server/triage.ts'], MODULES)).toMatchObject({ modules: ['triage'], untested: [], sawBehaviour: true });
  });
  it('normalises Windows separators', () => {
    expect(plan(['src\\lib\\lexicon.js'], MODULES).modules).toEqual(['lexicon']);
  });
  it('runs every module that lists a changed test (a weakened test is what mutation testing catches)', () => {
    expect(plan(['tests\\tier1\\crisis-spine.test.ts'], MODULES)).toMatchObject({ modules: ['lexicon', 'triage'], unmappedTests: [], sawBehaviour: true });
  });
  it('lists behaviour no module covers, wherever it lives: other src, config, static, db, tools, scripts, workflows', () => {
    const p = plan(['src/lib/server/posts.ts', 'config/lexicon.v1.json', 'static/help-card.html', 'db/migrations/0001.sql', 'tools/x.mjs', 'scripts/audit/y.mjs', '.github/workflows/ci.yml'], MODULES);
    expect(p.modules).toEqual([]);
    expect(p.untested).toEqual(['.github/workflows/ci.yml', 'config/lexicon.v1.json', 'db/migrations/0001.sql', 'scripts/audit/y.mjs', 'src/lib/server/posts.ts', 'static/help-card.html', 'tools/x.mjs']);
  });
  it('lists a unit/Tier-1 test no module names, and browser/fixture files apart', () => {
    const p = plan(['tests/tier1/new.test.ts', 'tests/e2e/a.spec.ts', 'tests/screens/gallery.spec.ts'], MODULES);
    expect(p).toMatchObject({ unmappedTests: ['tests/tier1/new.test.ts'], browserTests: ['tests/e2e/a.spec.ts', 'tests/screens/gallery.spec.ts'], untested: [], sawBehaviour: true });
  });
  it('only docs, *.md, handoff, operator and reports are non-behavioural', () => {
    expect(plan(['BUILD_LEDGER.md', 'docs/a.txt', 'handoff/x.json', 'operator/y.md', 'reports/z.json', 'src/README.md'], MODULES)).toMatchObject({ sawBehaviour: false, untested: [] });
  });
});

describe('collectChanged()', () => {
  it('L902d: a DELETED unit/Tier-1 test is returned (it weakens the module that lists it); other deleted files are not', () => {
    const out: Record<string, string> = { 'merge-base': 'm\n', 'D m...HEAD': 'tests/tier1/crisis-spine.test.ts\0src/old.ts\0', 'D HEAD': 'tests/e2e/x.spec.ts\0' };
    const git = (a: string[]) => { const k = a[0] === 'merge-base' ? 'merge-base' : a.includes('ls-files') ? 'ls-files' : (a.includes('--diff-filter=D') ? 'D ' : '') + a[a.length - 1]; return out[k] ?? ''; };
    const r = collectChanged(git, 'origin/x', () => false);
    expect(r.changed).toEqual(['tests/tier1/crisis-spine.test.ts']);
    expect(plan(r.changed, MODULES).modules).toEqual(['lexicon', 'triage']);
  });
  it('asks git for committed, uncommitted and untracked (repo-relative) paths, NUL-separated, unquoted; drops vanished files', () => {
    const calls: string[][] = [];
    const out: Record<string, string> = { 'merge-base': 'abc123\n', 'abc123...HEAD': 'src/a.ts\0src/gone.ts\0', HEAD: 'src/b c.ts\0src/a.ts\0', 'ls-files': 'src/new.ts\0' };
    const git = (a: string[]) => { calls.push(a); const k = a[0] === 'merge-base' ? 'merge-base' : a.includes('ls-files') ? 'ls-files' : (a.includes('--diff-filter=D') ? 'D ' : '') + a[a.length - 1]; return out[k] ?? ''; };
    expect(collectChanged(git, 'origin/x', (f) => f !== 'src/gone.ts')).toEqual({ mergeBase: 'abc123', changed: ['src/a.ts', 'src/b c.ts', 'src/new.ts'] });
    expect(calls).toEqual([
      ['merge-base', 'origin/x', 'HEAD'],
      ['-c', 'core.quotePath=false', 'diff', '--name-only', '-z', '--diff-filter=d', 'abc123...HEAD'],
      ['-c', 'core.quotePath=false', 'diff', '--name-only', '-z', '--diff-filter=d', 'HEAD'],
      ['-c', 'core.quotePath=false', 'ls-files', '-z', '--full-name', '--others', '--exclude-standard'],
      ['-c', 'core.quotePath=false', 'diff', '--name-only', '-z', '--diff-filter=D', 'abc123...HEAD'],
      ['-c', 'core.quotePath=false', 'diff', '--name-only', '-z', '--diff-filter=D', 'HEAD'],
    ]);
  });
});

describe('score(): a crash is not a kill', () => {
  const rep = (...ms: { status: string; statusReason?: string }[]) => ({ files: { 'a.ts': { mutants: ms } } });
  it('counts killed and timed-out mutants as caught', () => expect(score(rep({ status: 'Killed' }, { status: 'Timeout' }, { status: 'Survived' }, { status: 'NoCoverage' })).score).toBe(50));
  it('a "kill" by a database or infrastructure failure is not caught', () => {
    const s = score(rep({ status: 'Killed', statusReason: 'Error: connect ECONNREFUSED 127.0.0.1:5432' }, { status: 'Killed' }));
    expect(s).toMatchObject({ infra: 1, killed: 1, score: 50 });
  });
});

describe('verdict() and summary(): never "proven"', () => {
  const p = (o: Partial<{ untested: string[]; unmappedTests: string[]; sawBehaviour: boolean }> = {}) => ({ untested: [], unmappedTests: [], sawBehaviour: true, ...o });
  it('0 when every changed path ran against a measured baseline and passed', () => expect(verdict(p(), { runOk: true, unrated: [] })).toBe(0));
  it('0 when only non-behavioural files changed', () => expect(verdict(p({ sawBehaviour: false }), { runOk: true, unrated: [] })).toBe(0));
  it('1 when a module fell below its baseline or its run failed', () => expect(verdict(p(), { runOk: false, unrated: [] })).toBe(1));
  it('3 for behaviour no module covers', () => expect(verdict(p({ untested: ['config/lexicon.v1.json'] }), { runOk: true, unrated: [] })).toBe(3));
  it('3 for a unit/Tier-1 test no module lists', () => expect(verdict(p({ unmappedTests: ['tests/tier1/new.test.ts'] }), { runOk: true, unrated: [] })).toBe(3));
  it('3 for an UNRATED module', () => expect(verdict(p(), { runOk: true, unrated: ['triage'] })).toBe(3));
  it('no outcome is ever labelled proven', () => {
    for (const [pp, c] of [[p({ sawBehaviour: false }), 0], [p(), 0], [p(), 1], [p(), 3]] as const) expect(summary(pp, c)).not.toMatch(/(?<!NOT )\bPROVEN\b/i);
    expect(summary(p({ sawBehaviour: false }), 0)).toMatch(/^NOTHING TO MUTATION-TEST/);
    expect(summary(p(), 0)).toMatch(/^AT OR ABOVE BASELINE.*not isolated/);
  });
});

// ── the CLIs, each scenario in its own temp repo whose path has a space (the L902a failure condition) ──
const repos: string[] = [];
afterAll(() => { for (const d of repos) fs.rmSync(d, { recursive: true, force: true }); });
const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('PG_URL') && k !== 'CLINICAL_FIELD_KEY'));
const testDbEnv = { ...baseEnv, CLINICAL_FIELD_KEY: 'x', ...Object.fromEntries(['OWNER', 'OPERATIONAL', 'CLINICAL', 'AUDIT', 'MONITOR'].map((k) => [`PG_URL_${k}`, 'postgres://u:p@localhost:5432/mcsa_stub_test'])) };
/** a stub runner: writes a Stryker-shaped report for the module from STUB_MUTANTS, as the real one would */
const STUB = `import fs from 'node:fs';const k=process.argv[2];if(process.env.STUB_FAIL)process.exit(1);fs.mkdirSync('reports/mutation',{recursive:true});fs.writeFileSync('reports/mutation/'+k+'.json',JSON.stringify({files:{'x':{mutants:JSON.parse(process.env.STUB_MUTANTS||'[]')}}}));`;

function makeRepo(opts: { runner: 'real' | 'stub'; baseline: object; change: (dir: string) => void }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mc space '));
  repos.push(dir);
  const g = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: dir, encoding: 'utf8' });
  for (const f of ['tools/mutation-modules.mjs', 'tools/mutation-changed.mjs']) { fs.mkdirSync(path.join(dir, 'tools'), { recursive: true }); fs.copyFileSync(f, path.join(dir, f)); }
  if (opts.runner === 'real') fs.copyFileSync('tools/mutation-run.mjs', path.join(dir, 'tools/mutation-run.mjs'));
  else fs.writeFileSync(path.join(dir, 'tools/mutation-run.mjs'), STUB);
  fs.mkdirSync(path.join(dir, 'config'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'config/mutation-baseline.v0.json'), JSON.stringify(opts.baseline)); // a fixture, never the live file
  fs.mkdirSync(path.join(dir, 'src/lib/server'), { recursive: true });
  for (const f of ['src/lib/lexicon.js', 'src/lib/server/triage.ts', 'src/lib/gone.ts', 'README.md']) fs.writeFileSync(path.join(dir, f), '// v1\n');
  fs.writeFileSync(path.join(dir, '.gitignore'), 'reports/\n');
  g('init', '-q'); g('add', '-A'); g('commit', '-qm', 'base');
  opts.change(dir);
  return dir;
}
const run = (dir: string, args: string[], env: NodeJS.ProcessEnv = baseEnv) => spawnSync(process.execPath, ['tools/mutation-changed.mjs', ...args], { cwd: dir, encoding: 'utf8', env, timeout: 30_000 });
const BASELINE = { modules: { lexicon: { score: 84 }, triage: { score: null } } };

describe('mutation-run CLI', () => {
  it('with no module prints its usage and exits 2 (never a silent exit 0)', () => {
    const dir = makeRepo({ runner: 'real', baseline: BASELINE, change: () => {} });
    const r = spawnSync(process.execPath, ['tools/mutation-run.mjs'], { cwd: dir, encoding: 'utf8', env: baseEnv });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/^usage: node tools\/mutation-run\.mjs/);
  });
});

describe('mutation-changed CLI', () => {
  it('refuses without --base, and with a --base git cannot resolve (exit 2, not "below baseline")', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: () => {} });
    expect(run(dir, []).status).toBe(2);
    const r = run(dir, ['--base', 'no-such-ref']);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('cannot resolve --base no-such-ref');
  });
  it('a dry run prints the full plan, runs nothing and needs no database', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: (d) => {
      fs.writeFileSync(path.join(d, 'src/lib/lexicon.js'), '// v2\n');
      fs.writeFileSync(path.join(d, 'src/lib/server/triage.ts'), '// v2\n');
      fs.writeFileSync(path.join(d, 'src/lib/new file.ts'), '// new\n');
      fs.rmSync(path.join(d, 'src/lib/gone.ts'));
    } });
    const r = run(dir, ['--base', 'HEAD', '--dry-run']);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/modules to run: lexicon, triage\n/);
    expect(r.stdout).toContain('NOT mutation-tested (behaviour no module covers): src/lib/new file.ts');
    expect(r.stdout).toContain('UNRATED (no measured baseline at the merge-base, so a run measures but cannot pass): triage');
    expect(r.stdout).not.toContain('UNRATED (no measured baseline at the merge-base, so a run measures but cannot pass): lexicon');
    expect(r.stdout).not.toContain('gone.ts');
    expect(fs.existsSync(path.join(dir, 'reports'))).toBe(false); // nothing ran
  });
  it('only non-behavioural files changed: says so, exit 0, never "proven"', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: (d) => fs.writeFileSync(path.join(d, 'README.md'), '// v2\n') });
    const r = run(dir, ['--base', 'HEAD']);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('NOTHING TO MUTATION-TEST');
    expect(r.stdout).not.toMatch(/\bPROVEN\b/);
  });
  it('refuses a real run against a database that is not a test database (exit 2)', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: (d) => fs.writeFileSync(path.join(d, 'src/lib/lexicon.js'), '// v2\n') });
    const r = run(dir, ['--base', 'HEAD'], { ...testDbEnv, PG_URL_OWNER: 'postgres://u:p@localhost:5432/mcsa' });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('not a test database');
    expect(run(dir, ['--base', 'HEAD'], baseEnv).status).toBe(2); // and without the Tier-1 env at all
  });
  it('a real run at or above the merge-base baseline exits 0 with the honest label', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: (d) => fs.writeFileSync(path.join(d, 'src/lib/lexicon.js'), '// v2\n') });
    const r = run(dir, ['--base', 'HEAD'], { ...testDbEnv, STUB_MUTANTS: JSON.stringify(Array(9).fill({ status: 'Killed' }).concat([{ status: 'Survived' }])) });
    expect(r.stdout).toContain('AT OR ABOVE BASELINE');
    expect(r.status).toBe(0);
  });
  it('L902d: a run that fails writes nothing, and an OLD report left on disk is never scored as this run (exit 1)', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: (d) => fs.writeFileSync(path.join(d, 'src/lib/lexicon.js'), '// v2\n') });
    fs.mkdirSync(path.join(dir, 'reports/mutation'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'reports/mutation/lexicon.json'), JSON.stringify({ files: { x: { mutants: Array(10).fill({ status: 'Killed' }) } } })); // last week's 100%
    const r = run(dir, ['--base', 'HEAD'], { ...testDbEnv, STUB_FAIL: '1' });
    expect(r.stdout).toContain('no report written (the run failed)');
    expect(r.stdout).not.toContain('AT OR ABOVE BASELINE');
    expect(r.status).not.toBe(0);
  });
  it('a "kill" that was an infrastructure crash fails the run (exit 1)', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: (d) => fs.writeFileSync(path.join(d, 'src/lib/lexicon.js'), '// v2\n') });
    const r = run(dir, ['--base', 'HEAD'], { ...testDbEnv, STUB_MUTANTS: JSON.stringify(Array(10).fill({ status: 'Killed', statusReason: 'connect ECONNREFUSED' })) });
    expect(r.stdout).toContain('infrastructure crashes');
    expect(r.status).toBe(1);
  });
  it('lowering the baseline in the working tree does not lower the bar (merge-base baseline wins)', () => {
    const dir = makeRepo({ runner: 'stub', baseline: BASELINE, change: (d) => {
      fs.writeFileSync(path.join(d, 'src/lib/lexicon.js'), '// v2\n');
      fs.writeFileSync(path.join(d, 'config/mutation-baseline.v0.json'), JSON.stringify({ modules: { lexicon: { score: 10 } } }));
    } });
    const r = run(dir, ['--base', 'HEAD'], { ...testDbEnv, STUB_MUTANTS: JSON.stringify(Array(5).fill({ status: 'Killed' }).concat(Array(5).fill({ status: 'Survived' }))) });
    expect(r.stdout).toContain('BELOW the merge-base baseline 84%');
    expect(r.status).toBe(1);
  });
});
