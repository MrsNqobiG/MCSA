import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { plan, collectChanged, verdict } from '../../tools/mutation-modules.mjs';

/**
 * Workflow v2 §5 (L902, L902a, L902b): mutation-test only the files a unit changed. plan() maps changed paths to the
 * curated modules and names every changed source file it can NOT test; collectChanged() gathers the changed paths;
 * verdict() never calls a run "proven" when a file was untested or a module has no measured baseline.
 */
const MODULES = {
  triage: { file: 'src/lib/server/triage.ts', tests: [] },
  lexicon: { file: 'src/lib/lexicon.js', tests: [] }
};

describe('plan()', () => {
  it('maps a changed module file to its module key, once', () => {
    expect(plan(['src/lib/server/triage.ts', 'src/lib/server/triage.ts'], MODULES)).toEqual({ modules: ['triage'], untested: [], sawSrc: true });
  });
  it('normalises Windows separators', () => {
    expect(plan(['src\\lib\\lexicon.js'], MODULES).modules).toEqual(['lexicon']);
  });
  it('lists changed source files with no module as untested, never drops them', () => {
    const p = plan(['src/lib/server/posts.ts', 'src/routes/+page.svelte', 'src/lib/lexicon.js'], MODULES);
    expect(p.modules).toEqual(['lexicon']);
    expect(p.untested).toEqual(['src/lib/server/posts.ts', 'src/routes/+page.svelte']);
  });
  it('ignores non-source changes (tests, docs, config, ledger)', () => {
    expect(plan(['tests/unit/x.test.ts', 'BUILD_LEDGER.md', 'config/a.json', 'src/lib/x.d.ts', 'src/lib/y.test.ts'], MODULES)).toEqual({ modules: [], untested: [], sawSrc: false });
  });
});

describe('collectChanged() (L902b)', () => {
  it('asks git for committed, uncommitted and untracked paths, deleted ones excluded, NUL-separated and unquoted', () => {
    const calls: string[][] = [];
    const out: Record<string, string> = { 'merge-base': 'abc123\n', 'abc123...HEAD': 'src/a.ts\0', HEAD: 'src/b c.ts\0', 'ls-files': 'src/new.ts\0' };
    const git = (a: string[]) => { calls.push(a); const k = a[0] === 'merge-base' ? 'merge-base' : a.includes('ls-files') ? 'ls-files' : a[a.length - 1]; return out[k] ?? ''; };
    expect(collectChanged(git, 'origin/x')).toEqual({ mergeBase: 'abc123', changed: ['src/a.ts', 'src/b c.ts', 'src/new.ts'] });
    expect(calls).toEqual([
      ['merge-base', 'origin/x', 'HEAD'],
      ['-c', 'core.quotePath=false', 'diff', '--name-only', '-z', '--diff-filter=d', 'abc123...HEAD'],
      ['-c', 'core.quotePath=false', 'diff', '--name-only', '-z', '--diff-filter=d', 'HEAD'],
      ['-c', 'core.quotePath=false', 'ls-files', '-z', '--others', '--exclude-standard']
    ]);
  });
});

describe('verdict() (L902b): never "proven" when nothing was proven', () => {
  const p = (modules: string[], untested: string[] = []) => ({ modules, untested, sawSrc: modules.length + untested.length > 0 });
  it('0 when every changed file ran against a measured baseline and passed', () => expect(verdict(p(['lexicon']), { runOk: true, unrated: [] })).toBe(0));
  it('0 when no source file changed at all (said plainly by the CLI)', () => expect(verdict(p([]), { runOk: true, unrated: [] })).toBe(0));
  it('1 when a module fell below its baseline or its run failed', () => expect(verdict(p(['lexicon']), { runOk: false, unrated: [] })).toBe(1));
  it('3 when a changed source file has no module', () => expect(verdict(p([], ['src/lib/server/posts.ts']), { runOk: true, unrated: [] })).toBe(3));
  it('3 when a module has no measured baseline (UNRATED)', () => expect(verdict(p(['triage']), { runOk: true, unrated: ['triage'] })).toBe(3));
});

describe('the CLIs, run from a folder whose path has a space (L902a, L902b)', () => {
  let dir = '';
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('PG_URL'))); // a dry run must need no database
  const g = (...a: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: dir, encoding: 'utf8' });
  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mc space '));
    for (const f of ['tools/mutation-run.mjs', 'tools/mutation-modules.mjs', 'tools/mutation-changed.mjs', 'config/mutation-baseline.v0.json']) {
      fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true });
      fs.copyFileSync(f, path.join(dir, f));
    }
    fs.mkdirSync(path.join(dir, 'src/lib/server'), { recursive: true });
    for (const f of ['src/lib/lexicon.js', 'src/lib/server/triage.ts', 'src/lib/gone.ts']) fs.writeFileSync(path.join(dir, f), '// v1\n');
    g('init', '-q'); g('add', '-A'); g('commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'src/lib/lexicon.js'), '// v2\n'); // uncommitted edit, mapped, baseline measured
    fs.writeFileSync(path.join(dir, 'src/lib/server/triage.ts'), '// v2\n'); // uncommitted edit, mapped, no baseline
    fs.writeFileSync(path.join(dir, 'src/lib/new file.ts'), '// new\n'); // untracked, unmapped, a space in its name
    fs.rmSync(path.join(dir, 'src/lib/gone.ts')); // deleted: never "untested"
  }, 60_000);
  afterAll(() => { if (dir) fs.rmSync(dir, { recursive: true, force: true }); });

  it('mutation-run with no module prints its usage and exits 2 (never a silent exit 0)', () => {
    const r = spawnSync(process.execPath, ['tools/mutation-run.mjs'], { cwd: dir, encoding: 'utf8', env });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/^usage: node tools\/mutation-run\.mjs/);
  });
  it('mutation-changed refuses to run without --base', () => {
    const r = spawnSync(process.execPath, ['tools/mutation-changed.mjs'], { cwd: dir, encoding: 'utf8', env });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/^usage: node tools\/mutation-changed\.mjs --base <ref>/);
  });
  it('a dry run prints the full plan, runs nothing and needs no database', () => {
    const r = spawnSync(process.execPath, ['tools/mutation-changed.mjs', '--base', 'HEAD', '--dry-run'], { cwd: dir, encoding: 'utf8', env, timeout: 30_000 });
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/modules to run: lexicon, triage\n/);
    expect(r.stdout).toContain('NOT mutation-tested (no module in tools/mutation-modules.mjs): src/lib/new file.ts');
    expect(r.stdout).toContain('UNRATED (no measured baseline yet, so a run measures but cannot pass): triage');
    expect(r.stdout).not.toContain('gone.ts');
    expect(r.stdout).not.toMatch(/^mutation (lexicon|triage):/m); // mutation-run's result line: nothing ran
  });
});
