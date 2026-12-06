#!/usr/bin/env node
/**
 * mutation-run — L82: StrykerJS mutation testing, one module at a time, against the tests that exercise it.
 *
 * WHY THE COMMAND RUNNER: Stryker 10's Vitest integration reported 0 tests per mutant with this project's
 * Vitest 5 (every mutant "survived", even `return {}`; probed with perTest, all and off coverage, and with
 * `related: false`). Stryker's runner-independent `command` runner works: for each mutant it runs a command and
 * reads its exit code. Running the WHOLE Tier-1 suite per mutant would take many hours, so each module names
 * the test files that exercise it — directly (import) or through another module (e.g. the lexicon via posts).
 * A module with too few tests listed would show up as survivors, never as a false pass.
 *
 * Usage:
 *   node tools/mutation-run.mjs <module>      one module (keys below), e.g. lexicon
 *   node tools/mutation-run.mjs --all         every module, in turn (hours; CI runs one module per job)
 *   node tools/mutation-run.mjs --report      rebuild docs/demo/stryker-report.md from reports/mutation/*.json
 * Needs the local/CI database env (the Tier-1 suites run against real PostgreSQL). Exit 1 if a module scores
 * below its baseline in config/mutation-baseline.v0.json (a ratchet: a baseline is a MEASURED score, never chosen).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const T = (f) => `tests/tier1/${f}.test.ts`;
const U = (f) => `tests/unit/${f}.test.ts`;
export const MODULES = {
  lexicon: { file: 'src/lib/lexicon.js', tests: [T('crisis-spine'), T('gbv'), T('ai-moderation'), T('rights-checkin'), U('clinical-rules')] },
  'ai-governance': { file: 'src/lib/ai-governance.js', tests: [U('ai-gate')] },
  'clinical-signature': { file: 'src/lib/clinical-signature.js', tests: [U('ai-gate'), U('clinical-rules'), U('clinical-gate-env')] },
  triage: { file: 'src/lib/server/triage.ts', tests: [T('crisis-spine'), T('claim-lease'), T('crisis-ticket-model'), T('sweep-backlog'), T('audit-failopen'), T('rights-checkin')] },
  checkin: { file: 'src/lib/server/checkin.ts', tests: [T('rights-checkin'), T('offline-queue'), T('identity-consent')] },
  crypto: { file: 'src/lib/server/crypto.ts', tests: [T('mcs2-format'), T('crisis-spine'), T('rights-checkin'), T('dm')] },
  authz: { file: 'src/lib/server/authz.ts', tests: [T('staff-authz'), T('mfa')] },
  auth: { file: 'src/lib/server/auth.ts', tests: [T('identity-consent'), T('mfa'), T('passkeys'), T('staff-authz'), T('recovery-feed')] },
  mfa: { file: 'src/lib/server/mfa.ts', tests: [T('mfa'), T('passkeys'), U('mfa-limit')] },
  passkeys: { file: 'src/lib/server/passkeys.ts', tests: [T('passkeys')] },
  identity: { file: 'src/lib/server/identity.ts', tests: [T('identity-consent'), T('rights-checkin'), T('recovery-feed'), T('crisis-spine'), T('staff-authz')] },
  'moderation-assist': { file: 'src/lib/server/ai/moderation-assist.ts', tests: [T('ai-moderation')] },
  // the privacy-and-wipe bundle (L436–L656), for the operator's 91% pre-gate score (6 Dec)
  'help-request': { file: 'src/lib/help-request.js', tests: [U('help-request-answers'), U('help-request-settled'), U('help-request-l656'), U('help-request-contract')] },
  'device-wipe': { file: 'src/lib/device-wipe.js', tests: [U('wipe-caches')] },
  'private-store': { file: 'src/lib/private-store.js', tests: [U('wipe-stale'), U('journal'), U('private-store-idb')] },
  grootman: { file: 'src/lib/server/grootman.ts', tests: [T('grootman'), T('grootman-deletion'), T('goals-privacy')] }
};

const BASELINE = path.join(ROOT, 'config', 'mutation-baseline.v0.json');
const OUT_DIR = path.join(ROOT, 'reports', 'mutation');

function score(json) {
  let killed = 0, timeout = 0, survived = 0, noCov = 0, errors = 0;
  for (const f of Object.values(json.files ?? {})) for (const m of f.mutants ?? []) {
    if (m.status === 'Killed') killed++; else if (m.status === 'Timeout') timeout++; else if (m.status === 'Survived') survived++;
    else if (m.status === 'NoCoverage') noCov++; else errors++;
  }
  const valid = killed + timeout + survived + noCov;
  return { killed, timeout, survived, noCov, errors, total: valid, score: valid ? Math.round(((killed + timeout) / valid) * 1000) / 10 : null };
}

function survivors(json) {
  const out = [];
  for (const [file, f] of Object.entries(json.files ?? {})) for (const m of f.mutants ?? []) if (m.status === 'Survived' || m.status === 'NoCoverage')
    out.push(`${file}:${m.location.start.line} ${m.mutatorName}${m.replacement ? ' → `' + String(m.replacement).replace(/\s+/g, ' ').slice(0, 60) + '`' : ''}`);
  return out;
}

function run(key) {
  const mod = MODULES[key];
  if (!mod) { console.error(`unknown module "${key}"; one of: ${Object.keys(MODULES).join(', ')}`); process.exit(2); }
  for (const t of mod.tests) if (!fs.existsSync(path.join(ROOT, t))) { console.error(`${key}: test file ${t} does not exist`); process.exit(2); }
  fs.mkdirSync(path.join(ROOT, '.stryker-tmp'), { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const cfgPath = path.join(ROOT, '.stryker-tmp', `${key}.config.json`);
  fs.writeFileSync(cfgPath, JSON.stringify({
    testRunner: 'command',
    commandRunner: { command: `npx vitest run ${mod.tests.join(' ')}` },
    mutate: [mod.file],
    coverageAnalysis: 'off',
    concurrency: 1, // the Tier-1 suites share one real database
    timeoutMS: 120000,
    reporters: ['clear-text', 'json'],
    jsonReporter: { fileName: `reports/mutation/${key}.json` },
    // L658: docs are left out of the sandbox except the approved policies some tests compare the code with
    ignorePatterns: ['build', 'docs/*', '!docs/gate0', '.svelte-kit', 'test-results', 'reports', '.certs'],
    tempDirName: '.stryker-tmp',
    cleanTempDir: 'always'
  }, null, 2));
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['stryker', 'run', cfgPath], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  return check(key);
}

function check(key) {
  const json = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${key}.json`), 'utf8'));
  const s = score(json);
  const base = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')).modules?.[key]?.score ?? null : null;
  const verdict = base === null ? 'no baseline yet (measured, not compared)' : s.score >= base ? `≥ baseline ${base}` : `BELOW baseline ${base}`;
  console.log(`mutation ${key}: ${s.score}% (${s.killed + s.timeout}/${s.total} killed; ${s.survived} survived, ${s.noCov} no coverage) — ${verdict}`);
  return base === null || s.score >= base;
}

function report() {
  const rows = [], gaps = [];
  for (const key of Object.keys(MODULES)) {
    const p = path.join(OUT_DIR, `${key}.json`);
    if (!fs.existsSync(p)) { rows.push(`| ${key} | \`${MODULES[key].file}\` | not run | — | — |`); continue; }
    const json = JSON.parse(fs.readFileSync(p, 'utf8'));
    const s = score(json);
    rows.push(`| ${key} | \`${MODULES[key].file}\` | **${s.score}%** | ${s.killed + s.timeout}/${s.total} | ${s.survived + s.noCov} |`);
    for (const sv of survivors(json)) gaps.push(`- ${sv}`);
  }
  const md = `# Mutation testing (StrykerJS) — measured scores

*Generated by \`node tools/mutation-run.mjs --report\` on ${new Date().toISOString().slice(0, 10)}. A score is the share of Stryker's mutants (small deliberate bugs) that the module's tests catch. A surviving mutant is a place where a real bug of that shape would pass the tests. Measured, never targeted: the baselines in \`config/mutation-baseline.v0.json\` are these measured numbers, and a later run may not fall below them.*

| Module | File | Score | Killed | Survived / no coverage |
|---|---|---|---|---|
${rows.join('\n')}

## Surviving mutants (each is a test that does not yet exist)
${gaps.join('\n') || '- none'}
`;
  fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'stryker-report.md'), md);
  console.log('mutation report: docs/demo/stryker-report.md');
}

const arg = process.argv[2];
if (arg === '--report') report();
else if (arg === '--all') { let ok = true; for (const k of Object.keys(MODULES)) ok = run(k) && ok; report(); process.exit(ok ? 0 : 1); }
else if (arg) { const ok = run(arg); report(); process.exit(ok ? 0 : 1); }
else { console.error('usage: node tools/mutation-run.mjs <module> | --all | --report'); process.exit(2); }
