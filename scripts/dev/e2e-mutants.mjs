#!/usr/bin/env node
/**
 * e2e-mutants — browser specs proven able to fail (L323 re-gate, 28 Nov). Replaces scripts/dev/ff1-verify.sh, which
 * mutated the crisis worker in the shared tree (another commit landed mid-run), could report "ALL CHECKS HELD" after an
 * interrupt, could read a stale log, and judged a kill by a failure count.
 *
 *   node scripts/dev/e2e-mutants.mjs scripts/dev/mutants/<plan>.json
 *
 * What it does, in order, and it stops at the first thing that does not hold:
 *  1. Refuses to start unless src/, tests/ and config/ have no uncommitted change: it proves COMMITTED code only.
 *  2. Takes the shared heavy-work lock (Projects/mcsa-heavy.lock, the same exact-token format as heavy-lock.sh).
 *  3. Makes a throwaway worktree of HEAD (node_modules and .certs joined in, never copied). Every build, test run and
 *     mutation happens there: the shared tree's files are never edited.
 *  4. GREEN: every plan engine runs the plan's specs on the production build: every test must pass, none skipped, and
 *     scripts/audit/e2e-skips.mjs must pass on that run's own report.
 *  5. MUTANTS: for each, one exact text replacement in one file (it must occur exactly once), rebuilt, then run on the
 *     mutant engines. The run must fail EXACTLY the tests named by the mutant's title patterns, and pass the rest.
 *  6. The worktree is removed and the lock released at the end. Exit 0 only if every check held. L323 gate: the run is
 *     synchronous, so a signal handler does NOT run mid-run; an interrupted run simply never prints the final verdict (no
 *     verdict = no result), and may leave its worktree and lock behind (remove them by hand, as the handoff says).
 * Each run's Playwright JSON report and list log are kept under scripts/dev/mutants/out/<plan>/ (git-ignored logs).
 * Plan: { name, db, specs: [..], green: [engines], mutantEngines: [engines],
 *         mutants: [{ id, file, find, replace, killTitles: [regex source..] }] }
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const WIN = process.platform === 'win32';
const LOCK = process.env.MCSA_LOCK ?? (WIN ? 'C:/Users/nqobi/Projects/mcsa-heavy.lock' : path.join(os.tmpdir(), 'mcsa-heavy.lock'));
const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const plan = JSON.parse(fs.readFileSync(path.resolve(process.argv[2] ?? ''), 'utf8'));
const OUT = path.join(ROOT, 'scripts', 'dev', 'mutants', 'out', plan.name);
let ok = true;
const bad = (m) => { ok = false; console.log('CHECK BAD ' + m); };
const good = (m) => console.log('CHECK OK  ' + m);
const git = (args, cwd = ROOT) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

// 1. committed code only
const dirty = git(['status', '--porcelain', '--', 'src', 'tests', 'config', 'scripts/dev/e2e.sh', 'scripts/dev/env.sh']);
if (dirty) { console.log('REFUSED: uncommitted changes under src/tests/config (this proves committed code only):\n' + dirty); process.exit(1); }
const head = git(['rev-parse', '--short', 'HEAD']);

// 2. the lock (exact token, as heavy-lock.sh)
const token = `tok-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const held = () => { try { return fs.readFileSync(LOCK, 'utf8').includes(`[${token}]`); } catch { return false; } };
const deadline = Date.now() + 1800_000;
for (;;) {
  try { fs.writeFileSync(LOCK, `Crisis-sec WS (e2e-mutants ${plan.name}), ${new Date().toTimeString().slice(0, 5)} [${token}]\n`, { flag: 'wx' }); if (held()) break; } catch { /* busy */ }
  if (Date.now() > deadline) { console.log('NOT ACQUIRED: ' + (fs.existsSync(LOCK) ? fs.readFileSync(LOCK, 'utf8') : '')); process.exit(1); }
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);
}
console.log(`ACQUIRED ${new Date().toTimeString().slice(0, 5)} at HEAD ${head}`);

// 3. the throwaway worktree
const WT = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-mut-'));
fs.rmdirSync(WT);
let interrupted = false;
function cleanup() {
  try { git(['worktree', 'remove', '--force', WT]); } catch { /* already gone */ }
  if (held()) fs.rmSync(LOCK, { force: true });
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { interrupted = true; ok = false; cleanup(); console.log('INTERRUPTED: FAILED'); process.exit(1); });

try {
  git(['worktree', 'add', '--detach', WT, 'HEAD']);
  for (const d of ['node_modules', '.certs']) {
    if (!WIN) { fs.mkdirSync(path.join(ROOT, d), { recursive: true }); fs.symlinkSync(path.join(ROOT, d), path.join(WT, d), 'dir'); continue; }
    const r = spawnSync('cmd', ['/c', 'mklink', '/J', path.join(WT, d), path.join(ROOT, d)], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`could not join ${d}: ${r.stderr || r.stdout}`);
  }
  fs.mkdirSync(OUT, { recursive: true });

  /** Run the plan's specs on one engine; returns the per-test results, or null when Playwright never reported. */
  function run(label, engine, build) {
    const report = path.join(WT, 'test-results', 'e2e-report.json');
    const log = path.join(OUT, `${label}-${engine}.log`);
    fs.rmSync(report, { force: true });
    fs.rmSync(log, { force: true });
    const r = spawnSync('sh', ['scripts/dev/e2e.sh', ...plan.specs, `--project=${engine}`, '--workers=1'], {
      cwd: WT, encoding: 'utf8', env: { ...process.env, DB: plan.db, S_LOG: log, ...(build ? {} : { NOBUILD: '1' }) }
    });
    fs.writeFileSync(path.join(OUT, `${label}-${engine}.run.txt`), `HEAD ${head}\n${r.stdout ?? ''}\n${r.stderr ?? ''}`);
    if (!fs.existsSync(report)) return null; // reset or build failed before Playwright: never read an old result
    const kept = path.join(OUT, `${label}-${engine}.json`);
    fs.copyFileSync(report, kept);
    const acc = [];
    const walk = (s) => { (s.specs ?? []).forEach((sp) => sp.tests.forEach((t) => acc.push({ title: sp.title, status: t.status }))); (s.suites ?? []).forEach(walk); };
    JSON.parse(fs.readFileSync(report, 'utf8')).suites.forEach(walk);
    return { tests: acc, kept };
  }

  // 4. green
  let first = true;
  for (const e of plan.green) {
    const res = run('green', e, first); first = false;
    if (!res) { bad(`green ${e}: Playwright never reported (reset or build failed)`); continue; }
    const notPassed = res.tests.filter((t) => t.status !== 'expected');
    if (res.tests.length === 0) bad(`green ${e}: no tests ran`);
    else if (notPassed.length) bad(`green ${e}: ${notPassed.map((t) => `${t.status}: ${t.title}`).join(' | ')}`);
    else good(`green ${e}: ${res.tests.length} passed, none skipped`);
    const audit = spawnSync('node', ['scripts/audit/e2e-skips.mjs', res.kept], { cwd: WT, encoding: 'utf8' });
    if (audit.status !== 0) bad(`green ${e}: e2e-skips ${audit.stdout.trim().split('\n')[0]}`); else good(`green ${e}: e2e-skips PASS`);
  }

  // 5. mutants, each judged by WHICH tests failed
  if (!plan.mutantEngines?.length) bad('no engine for mutants');
  for (const m of plan.mutants) {
    const file = path.join(WT, m.file);
    const src = fs.readFileSync(file, 'utf8');
    const count = src.split(m.find).length - 1;
    if (count !== 1) { bad(`${m.id}: the text to mutate occurs ${count} times in ${m.file} (must be 1)`); continue; }
    fs.writeFileSync(file, src.replace(m.find, m.replace));
    let firstM = true;
    // engines: [..] on a mutant limits it to the engines where the fault can show at all (say why in the plan's notes)
    for (const e of m.engines ?? plan.mutantEngines) {
      // killTitlesBy: { engine: [..] } where one engine honestly differs (say why in the plan's notes); else killTitles
      const want = (m.killTitlesBy?.[e] ?? m.killTitles).map((s) => new RegExp(s));
      const res = run(m.id, e, firstM); firstM = false;
      if (!res) { bad(`${m.id} ${e}: Playwright never reported (reset or build failed)`); continue; }
      const failed = res.tests.filter((t) => t.status === 'unexpected').map((t) => t.title);
      const odd = res.tests.filter((t) => t.status !== 'unexpected' && t.status !== 'expected');
      const wrong = failed.filter((t) => !want.some((w) => w.test(t)));
      const missed = res.tests.filter((t) => t.status === 'expected' && want.some((w) => w.test(t.title))).map((t) => t.title);
      const unmatched = want.filter((w) => !failed.some((t) => w.test(t)));
      if (odd.length || wrong.length || missed.length || unmatched.length || !failed.length)
        bad(`${m.id} ${e}: failed ${failed.length}; not expected to fail: [${wrong.join(' | ')}]; expected but passed: [${missed.join(' | ')}]; patterns matching nothing: [${unmatched.map(String).join(' ')}]; skipped/flaky: ${odd.length}`);
      else good(`${m.id} ${e}: killed exactly the ${failed.length} expected tests`);
    }
    fs.writeFileSync(file, src);
  }
} catch (e) {
  bad('error: ' + (e instanceof Error ? e.message : String(e)));
} finally {
  if (!interrupted) cleanup();
}
// the shared tree was never edited: prove it
if (git(['status', '--porcelain', '--', 'src', 'tests', 'config'])) bad('the shared tree changed during the run (another session?): result not trusted');
if (git(['rev-parse', '--short', 'HEAD']) !== head) bad(`HEAD moved during the run (${head} -> ${git(['rev-parse', '--short', 'HEAD'])}): result is for ${head} only`);
console.log(ok ? `E2E MUTANTS ${plan.name}: ALL CHECKS HELD at ${head}` : `E2E MUTANTS ${plan.name}: FAILED`);
process.exit(ok ? 0 : 1);
