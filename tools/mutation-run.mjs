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
 *   node tools/mutation-run.mjs <module> --workers N   the same run, N mutants at a time, each worker on its own copy
 *                                             of the seeded test database (tools/mutation-worker.mjs); same scores, faster
 *   node tools/mutation-run.mjs --report      rebuild docs/demo/stryker-report.md from reports/mutation/*.json
 * Needs the local/CI database env (the Tier-1 suites run against real PostgreSQL). Exit 1 if a module scores
 * below its baseline in config/mutation-baseline.v0.json (a ratchet: a baseline is a MEASURED score, never chosen).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { TEST_NAME } from './disposable-database.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const T = (f) => `tests/tier1/${f}.test.ts`;
const U = (f) => `tests/unit/${f}.test.ts`;
export const MODULES = {
  lexicon: { file: 'src/lib/lexicon.js', tests: [T('crisis-spine'), T('gbv'), T('ai-moderation'), T('rights-checkin'), U('clinical-rules')] },
  'ai-governance': { file: 'src/lib/ai-governance.js', tests: [U('ai-gate')] },
  'clinical-signature': { file: 'src/lib/clinical-signature.js', tests: [U('ai-gate'), U('clinical-rules'), U('clinical-gate-env')] },
  triage: { file: 'src/lib/server/triage.ts', tests: [T('crisis-spine'), T('claim-lease'), T('crisis-ticket-model'), T('sweep-backlog'), T('audit-failopen'), T('rights-checkin'),
    T('claim-repeat'), T('dg1-idempotency'), T('held-handback'), T('triage-routing'), U('triage-routing'), U('triage-log-hangs'), T('no-key-help'), T('request-status'), T('shared-phone-help'), U('run-once-hang')] }, // L756: the tests written since this list was made
  checkin: { file: 'src/lib/server/checkin.ts', tests: [T('rights-checkin'), T('offline-queue'), T('identity-consent'), T('dg1-idempotency'), T('map-count'), T('no-key-help'), U('checkin-store'), U('run-once-hang')] },
  crypto: { file: 'src/lib/server/crypto.ts', tests: [T('mcs2-format'), T('crisis-spine'), T('rights-checkin'), T('dm'), T('ask-expert'), T('care-conversation'), T('no-key-help'), T('words-not-readable'), T('decrypt-guard'), U('key-problems'), U('code-step-page'), U('lost-words-answers'), U('verify-says-why')] },
  authz: { file: 'src/lib/server/authz.ts', tests: [T('staff-authz'), T('mfa')] },
  auth: { file: 'src/lib/server/auth.ts', tests: [T('identity-consent'), T('mfa'), T('passkeys'), T('staff-authz'), T('recovery-feed'), T('signin-step'), T('my-sessions'), T('expert-live'), T('session-life')] },
  mfa: { file: 'src/lib/server/mfa.ts', tests: [T('mfa'), T('passkeys'), U('mfa-limit')] },
  passkeys: { file: 'src/lib/server/passkeys.ts', tests: [T('passkeys')] },
  identity: { file: 'src/lib/server/identity.ts', tests: [T('identity-consent'), T('rights-checkin'), T('recovery-feed'), T('crisis-spine'), T('staff-authz'), T('consent-integrity'), T('consent-receipts'), T('crisis-ask-now'), T('session-life'), T('consent-trail'), T('recovery-trail')] },
  'moderation-assist': { file: 'src/lib/server/ai/moderation-assist.ts', tests: [T('ai-moderation'), T('ai-suggestion-record')] },
  dm: { file: 'src/lib/server/dm.ts', tests: [T('dm')] }, // F17, F18
  talk: { file: 'src/lib/server/talk.ts', tests: [T('dm')] },
  mutes: { file: 'src/lib/server/mutes.ts', tests: [T('mutes')] }, // F19
  // L778
  audit: { file: 'src/lib/server/audit.ts', tests: [T('audit-failopen'), T('audit-queue'), T('identity-consent'), T('access-log'), T('audit-unwritten')] },
  'chain-check': { file: 'src/lib/server/chain-check.ts', tests: [T('chain-check'), T('audit-unwritten')] },
  'consent-wording': { file: 'src/lib/server/consent-wording.ts', tests: [T('consent-integrity'), T('consent-receipts'), T('identity-consent'), T('crisis-ask-now'), T('receipts'), T('firesides'), U('consent-notice'), U('consent-said-exactly')] },
  'crisis-consent': { file: 'src/lib/server/crisis-consent.ts', tests: [T('crisis-ask-now'), U('consent-said-exactly')] },
  care: { file: 'src/lib/server/care.ts', tests: [T('care-conversation'), T('care-thread'), T('shared-phone-help'), T('rights-checkin'), T('care-edges'), T('words-not-readable'), U('care-post-steps')] },
  reports: { file: 'src/lib/server/reports.ts', tests: [T('reports'), T('report-decisions'), T('ai-moderation'), T('notices'), T('gh-harvest-adversarial'), T('walls'), T('own-post'), T('access-log'), T('reports-edges')] }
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

async function run(key, workers = 1) {
  const mod = MODULES[key];
  if (!mod) { console.error(`unknown module "${key}"; one of: ${Object.keys(MODULES).join(', ')}`); process.exit(2); }
  for (const t of mod.tests) if (!fs.existsSync(path.join(ROOT, t))) { console.error(`${key}: test file ${t} does not exist`); process.exit(2); }
  fs.mkdirSync(path.join(ROOT, '.stryker-tmp'), { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const cfgPath = path.join(ROOT, '.stryker-tmp', `${key}.config.json`);
  const db = process.env.DB ?? '';
  if (workers > 1) await workerDbs(db, workers, 'create');
  fs.writeFileSync(cfgPath, JSON.stringify({
    testRunner: 'command',
    commandRunner: { command: workers > 1 ? `node tools/mutation-worker.mjs ${db} ${workers} ${mod.tests.join(' ')}` : `npx vitest run ${mod.tests.join(' ')}` },
    mutate: [mod.file],
    coverageAnalysis: 'off',
    concurrency: workers, // 1 by default: the Tier-1 suites share one real database; --workers gives each worker its own
    timeoutMS: 120000,
    reporters: ['clear-text', 'json'],
    jsonReporter: { fileName: `reports/mutation/${key}.json` },
    ignorePatterns: ['build', 'docs', '.svelte-kit', 'test-results', 'reports', '.certs'],
    tempDirName: '.stryker-tmp',
    cleanTempDir: 'always'
  }, null, 2));
  try { execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['stryker', 'run', cfgPath], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' }); }
  finally { if (workers > 1) await workerDbs(db, workers, 'drop'); }
  return check(key);
}

/** Copies of the seeded test database, one per worker (<db>_mw<i>); only ever a database whose name says "test". */
async function workerDbs(db, workers, op) {
  if (!TEST_NAME.test(db)) { console.error(`--workers needs DB set to a test database (got "${db}"); see scripts/dev/env.sh`); process.exit(2); }
  const pg = (await import('pg')).default;
  const owner = new URL(process.env.PG_URL_OWNER); owner.pathname = '/postgres';
  const c = new pg.Client({ connectionString: owner.toString() });
  await c.connect();
  try {
    for (let i = 0; i < workers; i++) {
      const name = `${db}_mw${i}`;
      await c.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
      if (op === 'create') await c.query(`CREATE DATABASE "${name}" TEMPLATE "${db}" OWNER mcsa_owner`);
    }
  } finally { await c.end(); }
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
if (arg === '--report') { report(); process.exit(0); }
const wi = process.argv.indexOf('--workers');
const workers = wi > 0 ? Number(process.argv[wi + 1]) : 1;
if (!Number.isInteger(workers) || workers < 1 || workers > 8) { console.error('--workers takes a whole number from 1 to 8'); process.exit(2); }
if (arg === '--all') { let ok = true; for (const k of Object.keys(MODULES)) ok = (await run(k, workers)) && ok; report(); process.exit(ok ? 0 : 1); }
else if (arg) { const ok = await run(arg, workers); report(); process.exit(ok ? 0 : 1); }
else { console.error('usage: node tools/mutation-run.mjs <module> | --all | --report'); process.exit(2); }
