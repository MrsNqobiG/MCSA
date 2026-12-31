#!/usr/bin/env node
/**
 * ci-pins — L64 (benchmark register §6/§7: OpenSSF Scorecard "pinned dependencies" and "token
 * permissions"; OWASP Top 10:2025 A03 supply chain). The CI evidence this build leans on is only as
 * trustworthy as the workflow that produces it (audit plan v3, U15). Fails if any workflow:
 *   1. uses an action by a movable tag or branch instead of a full 40-character commit SHA;
 *   2. grants anything but read at the WORKFLOW level (write belongs on the one job that needs it);
 *   3. drops the runtime dependency audit step, or the SBOM step (L73);
 *   4. drops the e2e skip gate (L77: scripts/audit/e2e-skips.mjs after the browser tests);
 *   5. (L79) grants write to any job but `report`, or drops a browser from the e2e matrix — every one of the five
 *      projects in playwright.config.ts must run in CI.
 *   7. (L717) has a job with continue-on-error steps and no gate step of its own that checks each of them;
 *   8. (GC16) leaves the Lighthouse step's server running into the Tier-1 suite;
 *   9. (L744) drops a check, moves it to another job, gives it a condition or removes its command line, without the STEPS list saying so;
 *  10. (L747) uploads a job's results without the try they are from, or has `report` read them before picking the newest try;
 *  11. (L748) installs a browser without the time limit of tools/install-browser.mjs;
 *   6. (L716) runs `npm ci` (workflows and the Dockerfile) without first installing an exact npm version.
 *  12. (L1014) cannot be read, or says a key twice; runs on pull_request_target or workflow_run; deploys; uses an image without its
 *      checksum; or grants write to anything but `report` in ci.yml. Read as YAML, so another way of writing it is no way past.
 * Rules 1 to 11 check the YAML text, so they catch what they grep for.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = path.join(ROOT, '.github', 'workflows');
const fails = [];
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f)) : [];
if (!files.length) { console.error('FAIL ci-pins: no workflow files found'); process.exit(1); }

for (const f of files) {
  const text = fs.readFileSync(path.join(DIR, f), 'utf8');
  let job = '';
  for (const [i, line] of text.split('\n').entries()) {
    job = line.match(/^  ([\w-]+):\s*(#.*)?$/)?.[1] ?? job;
    // L741: job logs are public and print the page a browser test failed on, so CI holds nothing real: no secret but the
    // run's own GitHub token in the two jobs that open no browser (scorecard, report), and only the throwaway local database.
    if (/\$\{\{[^}]*(\bsecrets\b|\bgithub\.token\b)|^\s*secrets:/.test(line) && !(job === 'scorecard' && /^\s*repo_token: \$\{\{ secrets\.GITHUB_TOKEN \}\}\s*$/.test(line)) && !(job === 'report' && /^\s*GH_TOKEN: \$\{\{ github\.token \}\}\s*$/.test(line))) fails.push(`${f}:${i + 1}: uses a repository secret; the public CI logs must not be able to print one (L741)`);
    if (/postgres(ql)?:\/\//.test(line) && !/@(localhost|127\.0\.0\.1)[:/]/.test(line)) fails.push(`${f}:${i + 1}: names a database that is not the job's own local one (L741)`);
    // L748: an install that stops answering holds its job until the job's own limit
    if (!/^\s*#/.test(line) && /playwright(@\S+)?\s+install/.test(line)) fails.push(`${f}:${i + 1}: installs a browser with no time limit; use node tools/install-browser.mjs (L748)`);
    const m = line.match(/^\s*-?\s*uses:\s*([^\s#]+)/);
    if (!m || m[1].startsWith('./') || m[1].startsWith('docker://')) continue;
    if (!/@[0-9a-f]{40}$/.test(m[1])) fails.push(`${f}:${i + 1}: action "${m[1]}" is not pinned to a full commit SHA`);
  }
  // the top-level permissions block: everything between "permissions:" at column 0 and the next top-level key
  const top = text.match(/^permissions:\s*\n((?:[ \t]+.*\n)+)/m);
  if (!top) fails.push(`${f}: no workflow-level permissions block (the default token may be broad)`);
  else if (/:\s*write\b/.test(top[1]) || /write-all/.test(top[0])) fails.push(`${f}: workflow-level permissions grant write; grant it on the one job that needs it`);
  if (f === 'ci.yml' && !/npm audit --omit=dev/.test(text)) fails.push(`${f}: the runtime dependency audit step (npm audit --omit=dev) is missing`);
  if (f === 'ci.yml' && !/npm sbom --sbom-format cyclonedx/.test(text)) fails.push(`${f}: the SBOM step (npm sbom --sbom-format cyclonedx) is missing (L73)`);
  if (f === 'ci.yml') {
    // each job's own block: from "  <name>:" at two spaces to the next job (the jobs section only)
    const jobsText = text.slice(text.indexOf('\njobs:\n'));
    const blocks = jobsText.split(/\n(?=  [a-z0-9-]+:\s*\n)/).slice(1);
    for (const b of blocks) {
      const name = b.match(/^  ([a-z0-9-]+):/)?.[1];
      if (name && name !== 'report' && /\n {4,6}[a-z-]+:\s*write\b/.test(b)) fails.push(`${f}: job "${name}" has write permission; only "report" may (L79)`);
    }
    const cfg = fs.readFileSync(path.join(ROOT, 'playwright.config.ts'), 'utf8');
    const projects = [...cfg.matchAll(/name: '([a-z-]+)', use:/g)].map((m) => m[1]);
    // L736: the matrix lists each engine's parts; every part from 1 to its own count must be there.
    const rows = [...text.matchAll(/^\s+- \{ project: ([a-z-]+), part: (\d+), parts: (\d+) \}$/gm)].map((m) => ({ project: m[1], part: Number(m[2]), parts: Number(m[3]) }));
    const matrix = rows.map((r) => r.project);
    for (const r of rows) for (let n = 1; n <= r.parts; n++) if (rows.filter((x) => x.project === r.project && x.part === n && x.parts === r.parts).length !== 1) fails.push(`${f}: browser project "${r.project}" does not have exactly one part ${n} of ${r.parts} (L736)`);
    for (const p of projects) if (!matrix.includes(p)) fails.push(`${f}: browser project "${p}" is not in the e2e matrix (L79)`);
  }
  if (f === 'ci.yml' && !text.includes('npm audit --audit-level=high')) fails.push(`${f}: the whole-tree audit (npm audit --audit-level=high) is missing (L81: shipped framework code is listed as dev)`);
  if (f === 'ci.yml' && !(/node tools\/fetch-pinned\.mjs "\$RUNNER_TEMP\/alloy\.jar" [0-9a-f]{64} [\s\S]*?\n          node tools\/alloy-check\.mjs "\$RUNNER_TEMP\/alloy\.jar"/.test(text) && text.includes('gen-alloy.mjs --check'))) fails.push(`${f}: the formal-model step (gen-alloy --check, a SHA-256-pinned Alloy jar, alloy-check) is missing or unpinned (L83)`);
  if (f === 'ci.yml' && !text.includes('node scripts/audit/e2e-skips.mjs')) fails.push(`${f}: the e2e skip gate (node scripts/audit/e2e-skips.mjs) is missing (L77)`);
}

// L1014: the same questions asked of the file as GitHub reads it. The YAML reader is the one Knip brings; it is no package of our own.
const yaml = createRequire(path.join(ROOT, 'node_modules', 'knip', 'index.js'))('yaml');
const DEPLOYS = /\b(?:vercel|netlify|flyctl|wrangler|kubectl|helm|terraform|heroku|railway|gcloud|npm publish|docker push|gh release)\b/;
for (const f of files) {
  const doc = yaml.parseDocument(fs.readFileSync(path.join(DIR, f), 'utf8'), { uniqueKeys: true });
  if (doc.errors.length) { fails.push(`${f}: GitHub could not read this file, so its checks would never run: ${doc.errors[0].message.split('\n')[0]}`); continue; }
  const w = doc.toJS();
  const on = typeof w.on === 'string' ? [w.on] : Array.isArray(w.on) ? w.on : Object.keys(w.on ?? {});
  for (const t of ['pull_request_target', 'workflow_run']) if (on.includes(t)) fails.push(`${f}: runs on ${t}, which hands a stranger's change our own rights`);
  const writes = (p) => (typeof p === 'string' ? (/^(read-all|none)$/.test(p) ? [] : [p]) : Object.entries(p ?? {}).filter(([, v]) => !/^(read|none)$/.test(v)).map(([k, v]) => `${k}: ${v}`));
  for (const x of writes(w.permissions)) fails.push(`${f}: the whole file is granted "${x}"`);
  for (const [name, job] of Object.entries(w.jobs ?? {})) {
    for (const x of writes(job?.permissions)) if (!(f === 'ci.yml' && name === 'report' && x === 'contents: write')) fails.push(`${f}: job "${name}" is granted "${x}"; only "report" in ci.yml may write, and only contents`);
    if (job?.environment) fails.push(`${f}: job "${name}" names a place to deploy to; nothing deploys without the operator (CLAUDE.md §12.2)`);
    for (const st of [job, ...(job?.steps ?? [])]) {
      const u = st?.uses;
      if (u && !String(u).startsWith('./') && !(String(u).startsWith('docker://') ? /@sha256:[0-9a-f]{64}$/ : /@[0-9a-f]{40}$/).test(u)) fails.push(`${f}: "${u}" in job "${name}" is not pinned`);
      const said = [u, String(st?.run ?? '').replace(/^\s*#.*$/gm, '')].join('\n');
      if (DEPLOYS.test(said) || /deploy/i.test(u ?? '')) fails.push(`${f}: job "${name}" deploys or publishes (${(said.match(DEPLOYS) ?? [u])[0]}); nothing does without the operator (CLAUDE.md §12.2)`);
    }
  }
}

// GC16: a server started in the background by one step outlives it and keeps working on the job's database (its timers
// take the same locks the Tier-1 suite tests). The Lighthouse step must stop its own server however the step ends.
{
  const ci = path.join(DIR, 'ci.yml');
  const step = fs.existsSync(ci) ? fs.readFileSync(ci, 'utf8').split(/\n(?=      - )/).find((st) => /- id: quality\b/.test(st)) : undefined;
  if (step && /node build\/index\.js/.test(step) && !(/^\s+LH_SERVER=\$!$/m.test(step) && /^\s+trap 'kill -9 "\$LH_SERVER"[^\n]*; wait "\$LH_SERVER"[^\n]*' EXIT$/m.test(step))) fails.push('ci.yml: the quality step starts a server and does not stop it for certain (kill -9, then wait) when the step ends (GC16, L738)');
}

// L717: a job whose steps may fail without stopping it (continue-on-error) must end with its own `gate` step that is
// not continue-on-error and reads every such step's outcome. Without it the job is green on red code — and
// build-audit-test is the REQUIRED check on main. The scorecard job is advisory (its outcome is gated in report).
// L719 (operator, 20 Dec 2026): ADVISORY steps of build-audit-test. They still run and report (OUTCOMES.txt), but the
// job's gate does not read them, so they cannot fail the required check. This list is the ONLY exemption: a step
// leaves the gate by being named here, in review, never by silently dropping it from the gate. Each must exist in the
// job and stay continue-on-error. Empty since L759 (operator, 25 Dec 2026): the image scan is read again.
// L744: every check CI makes, and the job it runs in. Moving a step between jobs, or dropping one, is a line changed here, in
// review. That the job then gates the step is the L717 check below; that main waits for the job is the L736 check.
/** @type {Record<string, string[]>} */
const STEPS = {
  'build-audit-test': ['install', 'depaudit', 'sbom', 'migrate', 'provision', 'seed', 'image', 'build', 'audits', 'formal', 'quality', 'trivy', 'trivy-image', 'tier1'],
  drills: ['install', 'fault', 'setup', 'load', 'gameday'],
  'e2e-browsers': ['install', 'setup', 'e2e'],
  scorecard: ['scorecard']
};
/** @type {Record<string, string[]>} */
const ADVISORY_STEPS = {};
{
  const ci = path.join(DIR, 'ci.yml');
  if (fs.existsSync(ci)) {
    const text = fs.readFileSync(ci, 'utf8');
    const jobsText = text.slice(text.indexOf('\njobs:\n'));
    for (const [job, ids] of Object.entries(STEPS)) {
      const steps = jobsText.split(/\n(?=  [a-z0-9-]+:\s*\n)/).find((x) => x.startsWith(`  ${job}:`))?.split(/\n(?=      - )/) ?? [];
      for (const id of ids) {
        const step = steps.find((x) => new RegExp(`^      - id: ${id}\\s*$`, 'm').test(x));
        if (!step) fails.push(`ci.yml: job "${job}" no longer has its "${id}" step (L744)`);
        else if (/^        if:/m.test(step)) fails.push(`ci.yml: job "${job}" step "${id}" has a condition, so it could be skipped (L744)`);
        else if (!/^        (run|uses): *\S/m.test(step)) fails.push(`ci.yml: job "${job}" step "${id}" does nothing (L744)`);
      }
    }
    for (const b of jobsText.split(/\n(?=  [a-z0-9-]+:\s*\n)/).slice(1)) {
      const name = b.match(/^  ([a-z0-9-]+):/)?.[1];
      if (!name || name === 'scorecard') continue;
      const steps = b.split(/\n(?=      - )/);
      const soft = steps.filter((st) => /\n\s+continue-on-error:\s*true/.test(st)).map((st) => st.match(/- id:\s*([a-z0-9-]+)/)?.[1]).filter(Boolean);
      if (!soft.length) continue;
      const gate = steps.find((st) => /^      - name: gate\b/.test(st));
      if (!gate) { fails.push(`ci.yml: job "${name}" lets steps fail (continue-on-error) but has no gate step of its own (L717)`); continue; }
      if (/continue-on-error:\s*true/.test(gate)) fails.push(`ci.yml: job "${name}" gate step is itself continue-on-error (L717)`);
      if (!/if:\s*always\(\)/.test(gate)) fails.push(`ci.yml: job "${name}" gate step does not run if: always() (L717)`);
      const advisory = ADVISORY_STEPS[name] ?? [];
      for (const id of advisory) if (!soft.includes(id)) fails.push(`ci.yml: job "${name}" advisory step "${id}" (ADVISORY_STEPS) is missing or not continue-on-error (L719)`);
      for (const id of soft) if (!advisory.includes(id) && !gate.includes(`steps.${id}.outcome`)) fails.push(`ci.yml: job "${name}" gate does not check step "${id}" (L717)`);
    }
  }
}

// L720/L721/L731: Lighthouse budgets. Every collected page must be judged by exactly one assertMatrix entry, and every
// budget on every page is 'error' (SEO excepted: advisory since K2). A page may leave only by being named here, in review,
// at the operator's word. /help never may.
const LH_ADVISORY = {}; // L731: empty. Home's LCP and performance score are required again
{
  const rc = path.join(ROOT, 'lighthouserc.cjs');
  if (fs.existsSync(rc)) {
    const lh = createRequire(import.meta.url)(rc).ci;
    const matrix = lh.assert?.assertMatrix ?? [{ matchingUrlPattern: '.*', assertions: lh.assert?.assertions ?? {} }];
    const HARD = ['categories:performance', 'categories:accessibility', 'categories:best-practices', 'largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time'];
    for (const url of lh.collect.url) {
      const page = new URL(url).pathname;
      const hits = matrix.filter((m) => new RegExp(m.matchingUrlPattern).test(url));
      if (hits.length !== 1) { fails.push(`lighthouserc.cjs: ${page} is judged by ${hits.length} assertMatrix entries, not exactly 1 (L720)`); continue; }
      for (const id of HARD) {
        const level = hits[0].assertions[id]?.[0];
        const allowed = (LH_ADVISORY[page] ?? []).includes(id) ? ['error', 'warn'] : ['error'];
        if (!allowed.includes(level)) fails.push(`lighthouserc.cjs: ${page} ${id} is "${level ?? 'missing'}", must be error (L731: no advisory budgets; see LH_ADVISORY)`);
      }
    }
  }
}

// L747: a re-run job's results must never be mistaken for its first try's. Every upload says its try, and `report` picks
// the newest (tools/latest-try.mjs) straight after the download, before anything reads them.
{
  const ci = path.join(DIR, 'ci.yml');
  if (fs.existsSync(ci)) {
    const text = fs.readFileSync(ci, 'utf8');
    for (const st of text.split(/\n(?=      - )/)) if (/uses: actions\/upload-artifact@/.test(st) && !/name: '[^']+-try\$\{\{ github\.run_attempt \}\}'/.test(st)) fails.push(`ci.yml: an upload does not name its try (-try\${{ github.run_attempt }}): ${st.match(/with: .*/)?.[0].slice(0, 60) ?? '?'} (L747)`);
    const steps = text.slice(text.indexOf('\n  report:\n')).split(/\n(?=      - )/);
    const at = steps.findIndex((st) => /uses: actions\/download-artifact@/.test(st));
    if (at < 0 || !/^        run: node tools\/latest-try\.mjs "\$RUNNER_TEMP\/ci-out"$/m.test(steps[at + 1] ?? '') || /continue-on-error|^        if:/m.test(steps[at + 1])) fails.push('ci.yml: report does not pick the newest try of each job straight after the download (L747)');
  }
}

// L735: build/** branches get no push run, so the pull_request trigger is the only thing that checks work on its way into
// main. It must be there with no filter at all (a branches/paths/types filter is a way past it), and main's own push run too.
{
  const ci = path.join(DIR, 'ci.yml');
  if (fs.existsSync(ci)) {
    const on = fs.readFileSync(ci, 'utf8').match(/^on:\n((?:[ #].*\n|\n)*)/m)?.[1].replace(/^\s*#.*\n/gm, '') ?? '';
    if (!/^  pull_request:[ \t]*(#.*)?\n(?! {3,}\S)/m.test(on + '\n')) fails.push('ci.yml: "pull_request:" is missing, or has a filter, so a pull request could reach main unchecked (L735)');
    if (!/^  push:\n    branches: \[[^\]]*\bmain\b[^\]]*\]/m.test(on)) fails.push('ci.yml: pushes to main no longer run CI (L735)');
  }
}

// L736: `report` is the one job that reads every other. It must always run (a skipped job counts as passed on GitHub), wait
// for every other job, read their results and the browser parts, and never be allowed to fail quietly.
{
  const ci = path.join(DIR, 'ci.yml');
  if (fs.existsSync(ci)) {
    const text = fs.readFileSync(ci, 'utf8');
    const jobs = text.slice(text.indexOf('\njobs:\n')).split(/\n(?=  [a-z0-9-]+:\s*\n)/).slice(1).map((b) => [b.match(/^  ([a-z0-9-]+):/)?.[1], b]);
    // Main requires these two checks BY NAME (23 Dec): renamed, or split by a matrix, the check never reports and every merge is blocked.
    for (const name of ['build-audit-test', 'report']) {
      const job = jobs.find(([n]) => n === name)?.[1];
      if (!job) fails.push(`ci.yml: the job "${name}" is gone or renamed; main requires a check with that exact name (L736)`);
      else if (/^    (name|strategy):/m.test(job)) fails.push(`ci.yml: job "${name}" has a name: or strategy: line, which changes the name of the check main requires (L736)`);
    }
    const report = jobs.find(([n]) => n === 'report')?.[1];
    if (report) {
      const needs = (report.match(/^    needs: \[([^\]]*)\]/m)?.[1] ?? '').split(',').map((x) => x.trim());
      for (const [n] of jobs) if (n !== 'report' && !needs.includes(n)) fails.push(`ci.yml: report does not wait for "${n}" (L736)`);
      if (!/^    if: always\(\)\s*$/m.test(report)) fails.push('ci.yml: report must run with if: always(), or a skipped report counts as passed (L736)');
      if (/continue-on-error:\s*true/.test(report)) fails.push('ci.yml: report must not continue on error (L736)');
      if (!report.includes("join(needs.*.result, ' ')")) fails.push("ci.yml: report's gate does not read every job's result (L736)");
      if (!/e2e-parts\.mjs "\$RUNNER_TEMP\/ci-out" \|\| bad=1/.test(report)) fails.push("ci.yml: report's gate does not count the browser parts (L736)");
      if (!/ci-outcomes\.mjs "\$RUNNER_TEMP\/ci-out" \|\| bad=1/.test(report)) fails.push("ci.yml: report's gate does not check every step by name (L786)");
    }
  }
}

// L737: a raw download gives up in seconds on a busy server, or can skip its checksum. tools/fetch-pinned.mjs does neither.
for (const f of fs.readdirSync(DIR).filter((x) => /\.ya?ml$/.test(x))) {
  for (const line of fs.readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
    if (!/^\s*#/.test(line) && /\b(curl|wget)\b.*https:\/\//.test(line)) fails.push(`${f}: download files with tools/fetch-pinned.mjs, not ${line.trim().slice(0, 60)} (L737)`);
  }
}

// L716: npm 10 (the npm inside Node 22) refuses this lockfile (joi/@hapi peers) and npm 11 installs it, so every
// `npm ci` in a workflow or the Dockerfile must run after `npm install -g npm@<exact x.y.z>` on the same line.
// An install that falls back to whatever npm the image ships fails red at its first step, or drifts silently.
{
  const targets = [...files.map((f) => [f, path.join(DIR, f)]), ['Dockerfile', path.join(ROOT, 'Dockerfile')]];
  for (const [name, p] of targets) {
    if (!fs.existsSync(p)) continue;
    for (const [i, line] of fs.readFileSync(p, 'utf8').split('\n').entries()) {
      if (/^\s*#/.test(line) || !/\bnpm ci\b/.test(line)) continue;
      const pin = line.match(/npm install -g npm@(\S+)/);
      if (!pin || line.indexOf(pin[0]) > line.search(/\bnpm ci\b/)) fails.push(`${name}:${i + 1}: "npm ci" without "npm install -g npm@<x.y.z>" before it on the same line (L716: npm 10 refuses the lockfile)`);
      else if (!/^\d+\.\d+\.\d+$/.test(pin[1])) fails.push(`${name}:${i + 1}: npm@${pin[1]} is not an exact version (L716)`);
    }
  }
}

// L124: every run: block must be valid shell. A step that cannot parse fails in a way nobody reads: the CI report gate
// was broken this way from 2 Oct (e3942a1) until 8 Nov — "$'" in a JavaScript replacement STRING means "the text after
// the match", and it spliced a later line into a grep pattern. Each block (GitHub ${{ }} expressions replaced by a
// placeholder) goes through `bash -n`. With no bash on the machine the check says so instead of passing silently.
{
  const { spawnSync } = await import('node:child_process');
  const os = await import('node:os');
  const probe = spawnSync('bash', ['-c', 'true'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) fails.push('no bash on this machine: the run: block syntax check could not run');
  else for (const wf of files) {
    const lines = fs.readFileSync(path.join(DIR, wf), 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*)(?:- )?run:\s*(.*)$/);
      if (!m) continue;
      let body;
      if (/^[|>][-+]?\s*$/.test(m[2])) {
        const ind = ((lines[i + 1] ?? '').match(/^\s*/) ?? [''])[0].length;
        const block = [];
        for (let j = i + 1; j < lines.length && (lines[j].trim() === '' || (lines[j].match(/^\s*/) ?? [''])[0].length >= ind); j++) block.push(lines[j].slice(ind));
        body = block.join('\n');
      } else body = m[2];
      const tmp = path.join(os.tmpdir(), `ci-run-${process.pid}-${wf}-${i}.sh`);
      fs.writeFileSync(tmp, body.replace(/\$\{\{[^}]*\}\}/g, 'X'));
      const r = spawnSync('bash', ['-n', tmp], { encoding: 'utf8' });
      fs.rmSync(tmp, { force: true });
      if (r.status !== 0) fails.push(`${wf}:${i + 1}: this run: block is not valid shell — ${(r.stderr || '').trim().split('\n')[0]}`);
    }
  }
}

if (fails.length) { console.error('FAIL ci-pins\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS ci-pins — ${files.length} workflow file(s): every action pinned to a commit, read-only by default, dependency audit, SBOM and the e2e skip gate present; npm pinned before every npm ci; every job gates its own steps; every run: block parses as shell`);
