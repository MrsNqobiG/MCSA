#!/usr/bin/env node
/**
 * e2e-skips — L77 (operator, 1 Oct: "i need all tests to pass"). Reads Playwright's JSON report
 * (test-results/e2e-report.json, written by playwright.config.ts) and FAILS unless every test that ran
 * passed. A skipped test is a test that did not run, so it fails too, unless it is listed, with a reason,
 * in config/e2e-skips.v0.json — a list that starts empty and that the operator reviews.
 *
 * Why it exists: our specs skip LOUDLY ("this leg DID NOT RUN") when a precondition is missing, which is
 * right on a laptop with no database and wrong in CI, where a skip printed in a log of 100+ lines was easy
 * to miss (and in the cross-browser run, a sign-in race on WebKit turned two passkey tests into silent skips).
 *
 * Usage: node scripts/audit/e2e-skips.mjs [path/to/report.json]. Exit 0 = PASS, 1 = FAIL, 2 = no report (SKIP,
 * which CI never counts as a pass).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const reportPath = path.resolve(process.argv[2] ?? path.join(ROOT, 'test-results', 'e2e-report.json'));
if (!fs.existsSync(reportPath)) {
  console.log(`SKIP e2e-skips — no Playwright report at ${path.relative(ROOT, reportPath)} (the e2e step did not run)`);
  process.exit(2);
}
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const allowed = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'e2e-skips.v0.json'), 'utf8')).allowed ?? [];
for (const a of allowed) {
  if (!a.file || !a.title || !a.reason || a.reason.length < 20) {
    console.log(`FAIL e2e-skips — config/e2e-skips.v0.json entry ${JSON.stringify(a)} needs file, title and a real reason`);
    process.exit(1);
  }
}

/** @type {{ file: string, title: string, project: string, status: string }[]} */
const tests = [];
const walk = (suite, titles) => {
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      tests.push({ file: spec.file ?? suite.file, title: [...titles, spec.title].filter(Boolean).join(' › '), project: t.projectName, status: t.status });
    }
  }
  for (const s of suite.suites ?? []) walk(s, s.file && s.title === s.file ? titles : [...titles, s.title]);
};
for (const s of report.suites ?? []) walk(s, []);

// GC16: Playwright reports a file relative to its testDir ("x.spec.ts"); the list names it from the repo root
// ("tests/e2e/x.spec.ts"). Compared as they were, no entry ever matched and every listed skip failed the gate.
const fromRoot = (f) => 'tests/e2e/' + String(f).replace(/\\/g, '/').replace(/^.*tests\/e2e\//, '');
const isAllowed = (t) => allowed.some((a) => fromRoot(t.file) === fromRoot(a.file) && t.title.includes(a.title) && (!a.project || a.project === t.project));
const bad = [];
for (const t of tests) {
  if (t.status === 'expected') continue;
  if (t.status === 'skipped' && isAllowed(t)) continue;
  bad.push(t);
}
const projects = [...new Set(tests.map((t) => t.project))].join(', ');
if (!tests.length) {
  console.log(`FAIL e2e-skips — the report lists no tests at all`);
  process.exit(1);
}
if (bad.length) {
  console.log(`FAIL e2e-skips — ${bad.length} of ${tests.length} tests did not pass (${projects}):`);
  for (const t of bad) console.log(`  ${t.status.padEnd(10)} [${t.project}] ${t.file} › ${t.title}`);
  process.exit(1);
}
const skippedAllowed = tests.filter((t) => t.status === 'skipped').length;
console.log(`PASS e2e-skips — ${tests.length} tests (${projects}): every one passed${skippedAllowed ? `; ${skippedAllowed} listed skips` : ''}, none flaky, none silently skipped`);
