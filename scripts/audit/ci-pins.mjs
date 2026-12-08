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
 *   6. (L908) runs the browser matrix nightly and on manual run, skips it ONLY on a push to build/**, and lowers the
 *      report gate's floor only when that matrix was skipped by design (never when it failed or was cancelled).
 *   7. (L918) runs the Chromium e2e as three shards on every push, each through the skip gate, and the report waits for all.
 * Static: it checks the YAML text, so it catches what it greps for.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = path.join(ROOT, '.github', 'workflows');
const fails = [];
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f)) : [];
if (!files.length) { console.error('FAIL ci-pins: no workflow files found'); process.exit(1); }

for (const f of files) {
  const text = fs.readFileSync(path.join(DIR, f), 'utf8');
  for (const [i, line] of text.split('\n').entries()) {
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
    const matrix = (text.match(/project: \[([^\]]*)\]/) ?? [null, ''])[1].split(',').map((s) => s.trim()).filter(Boolean);
    for (const p of projects) if (p !== 'chromium' && !matrix.includes(p)) fails.push(`${f}: browser project "${p}" is not in the e2e matrix (L79)`);
    // L903g (gate minor 18): scripts/semgrep/requirements.lock is hash-pinned for CPython 3.12 / manylinux; ubuntu-latest moves
    // to a new image (and Python) without notice, so the job that installs it runs on a fixed image
    if (!/\n  build-audit-test:\n(?:\s+#.*\n)*\s+runs-on: ubuntu-24\.04\b/.test(jobsText)) fails.push(`${f}: build-audit-test must run on the fixed ubuntu-24.04 image (its Python matches the Semgrep lock) (L903g)`);
    if (!text.includes('--project=chromium')) fails.push(`${f}: the main job no longer runs the chromium project (L79)`);
    // L918: the Chromium e2e runs as three shards on EVERY push (no condition), and the report waits for all of them
    const shardJob = jobsText.match(/\n  e2e-chromium:\n([\s\S]*?)(?=\n  [a-z0-9-]+:\s*\n|$)/)?.[1] ?? '';
    if (!shardJob) fails.push(`${f}: the e2e-chromium shard job is missing (L918)`);
    else {
      if (/^ {4}if:/m.test(shardJob)) fails.push(`${f}: the e2e-chromium job must run on every event, with no condition (L918)`);
      if (!/\n\s+shard: \[1, 2, 3\]\n/.test(shardJob) || !shardJob.includes('npx playwright test --project=chromium --shard=${{ matrix.shard }}/3 ')) fails.push(`${f}: e2e-chromium must run shards 1, 2 and 3 of 3 of the chromium project (L918)`);
      if (!shardJob.includes('node scripts/audit/e2e-skips.mjs')) fails.push(`${f}: e2e-chromium dropped the skip gate (L77/L918)`);
    }
    if (!text.includes('needs: [build-audit-test, e2e-chromium, e2e-browsers, scorecard]') || !text.includes('for s in 1 2 3; do')) fails.push(`${f}: the report must wait for and list every Chromium shard (L918)`);
    // L908: Chromium-only on build/** pushes; all five nightly and on manual run
    if (!/^  schedule:\s*\n\s+- cron: '[^']+'/m.test(text) || !/^  workflow_dispatch:/m.test(text)) fails.push(`${f}: the nightly schedule or the manual (workflow_dispatch) trigger is missing; the four other browsers run only there (L908)`);
    const bIf = jobsText.match(/\n  e2e-browsers:\n(?:\s+#.*\n)*\s+if: (.*)\n/)?.[1];
    if (bIf === undefined) fails.push(`${f}: the e2e-browsers job must open with its condition (L908a: an if: elsewhere, or none, is not checked)`);
    else if (bIf.trim() !== "github.event_name != 'push' || !startsWith(github.ref, 'refs/heads/build/')") fails.push(`${f}: the e2e-browsers condition may skip only a push to build/** (L908), found: ${bIf}`);
    const CHROMIUM_ONLY = `CHROMIUM_ONLY: "${'${{'} github.event_name == 'push' && startsWith(github.ref, 'refs/heads/build/') && needs.e2e-browsers.result == 'skipped' && '1' || '0' }}"`;
    if (text.split(CHROMIUM_ONLY).length - 1 < 2 || !text.includes('\n  group: ci-${{ github.event_name }}-${{ github.ref }}\n') || !text.includes('floor=40; [ "$CHROMIUM_ONLY" = 1 ] && floor=28')) fails.push(`${f}: the report must lower its floor only when the browser matrix was skipped by design (needs.e2e-browsers.result == 'skipped') (L908)`);
  }
  if (f === 'ci.yml' && !text.includes('npm audit --audit-level=high')) fails.push(`${f}: the whole-tree audit (npm audit --audit-level=high) is missing (L81: shipped framework code is listed as dev)`);
  if (f === 'ci.yml' && !(text.includes('node tools/alloy-check.mjs') && text.includes('sha256sum -c') && text.includes('gen-alloy.mjs --check'))) fails.push(`${f}: the formal-model step (gen-alloy --check, a SHA-256-pinned Alloy jar, alloy-check) is missing or unpinned (L83)`);
  // workflow v2 §5 + operator §12.3: Semgrep CE runs MCSA's own rules (scripts/semgrep/) with their fixtures, pinned, metrics off,
  // local rules only — a registry pack or --config auto would send code-derived requests to semgrep.dev
  // L903d (gate): the Semgrep pins read the workflow with YAML and shell comment lines removed (a commented-out scan still
  // "included" the text), and no line of the semgrep step may swallow its failure with || true, || : or ; true
  const nc = text.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  if (f === 'ci.yml') {
    // L903h (critic): the step ends at the NEXT step, whatever its name
    const from = nc.indexOf('- id: semgrep');
    const next = nc.indexOf('\n      - ', from + 1);
    const step = nc.slice(from, next === -1 ? undefined : next);
    if (/\|\|\s*(?:true\b|:(?=\s|$)|exit\b|echo\b)|;\s*true\b|\bset\s+\+e\b/m.test(step)) fails.push(`${f}: a line of the semgrep step swallows its failure (|| true, || :, || exit, || echo, ; true or set +e) (L903d/L903h)`);
    if (/--exclude\b|--exclude-rule\b|--include\b/.test(step)) fails.push(`${f}: the semgrep step narrows what is scanned (--exclude, --exclude-rule or --include) (L903h)`);
    // the failing scan line, exactly (a flag appended after `src` used to pass the substring pin)
    const want = '"$SG" scan --metrics=off --disable-version-check --strict --disable-nosem --severity ERROR --config scripts/semgrep --error src 2>&1 | tee -a "$RUNNER_TEMP/ci-out/05c-semgrep.log"';
    if (!step.split('\n').some((l) => l.trim() === want)) fails.push(`${f}: the failing Semgrep scan line is not exactly: ${want} (L903h)`);
    // L903h (critic, major): the scan fails on ERROR only, so a rule's severity IS its enforcement. Every rule is ERROR
    // except the one operator-approved INFO rule (⟦CLINICIAN-UNSIGNED⟧, 29 Nov); WARNING would appear in neither scan.
    const INFO_OK = ['mcsa-consent-before-review-item-write'];
    const sgDir = path.join(ROOT, 'scripts', 'semgrep');
    for (const y of fs.readdirSync(sgDir).filter((x) => x.endsWith('.yml'))) {
      for (const rule of fs.readFileSync(path.join(sgDir, y), 'utf8').split(/\n(?=  - id: )/).slice(1)) {
        const id = rule.match(/^  - id: (\S+)/)?.[1];
        const sev = rule.match(/\n    severity: (\S+)/)?.[1];
        const expect = INFO_OK.includes(id ?? '') ? 'INFO' : 'ERROR';
        if (sev !== expect) fails.push(`scripts/semgrep/${y}: rule ${id} has severity ${sev ?? '(none)'}; it must be ${expect} (L903h: only ERROR fails the CI scan)`);
      }
    }
  }
  if (f === 'ci.yml' && !(nc.includes('--require-hashes --only-binary=:all: -r scripts/semgrep/requirements.lock') && nc.includes('--test --metrics=off --disable-version-check scripts/semgrep') && nc.includes('All tests passed" "$RUNNER_TEMP/ci-out/05c-semgrep.log"') && nc.includes('^${N}/${N}: ') && nc.includes('--metrics=off --disable-version-check --strict --disable-nosem --severity ERROR --config scripts/semgrep --error src') && nc.includes('node tools/semgrep-probe.mjs')))
    fails.push(`${f}: the Semgrep step (hash-pinned install from scripts/semgrep/requirements.lock, --test on scripts/semgrep with N/N demanded, scan --strict --disable-nosem --severity ERROR --config scripts/semgrep --error src, the semgrep-probe positive control, --metrics=off) is missing or changed`);
  // L903c: the probe must scan as CI does, or a nosemgrep comment / parse failure passes it silently
  if (f === 'ci.yml' && !/sg\(\['scan',[^\]]*'--strict', '--disable-nosem'/.test(fs.readFileSync(path.join(ROOT, 'tools/semgrep-probe.mjs'), 'utf8'))) fails.push('tools/semgrep-probe.mjs: the probe scan must pass --strict and --disable-nosem (L903c)');
  if (f === 'ci.yml' && !/^semgrep==\d+\.\d+\.\d+ \\$/m.test(fs.readFileSync(path.join(ROOT, 'scripts/semgrep/requirements.lock'), 'utf8'))) fails.push('scripts/semgrep/requirements.lock: semgrep is not pinned to an exact version with hashes');
  // L903b: ANY registry rule source, in any form (long or short flag, quoted, SEMGREP_RULES, `semgrep ci`), never only on a line naming semgrep
  // (YAML comment lines are left out: they may name what is forbidden)
  const code = text.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n');
  // L903g (gate minor 7): -f is semgrep's alias of --config, and a flag may sit on a backslash-continued line. The short
  // flags are checked only on lines that run semgrep ("$SG" or semgrep), because `git push -f "https://..."` is not one.
  const joined = code.replace(/\\\n\s*/g, ' ');
  const sgLines = joined.split('\n').filter((l) => /"\$SG"|\bsemgrep\b|\$SG\b/.test(l)).join('\n');
  if (/--config[ =]['"]?(auto|p\/|r\/|https?:)|SEMGREP_RULES|\bsemgrep\s+ci\b/.test(joined) || /(?:^|\s)-[cf](?:\s+|=)['"]?(auto|p\/|r\/|https?:)/m.test(sgLines)) fails.push(`${f}: Semgrep may use local rules only (operator §12.3), never --config auto, -c auto, a registry pack, SEMGREP_RULES or semgrep ci`);
  // L902c: the weekly mutation matrix is hand-typed; it must list exactly the shared module map, or a new module is never measured
  if (f === 'mutation.yml') {
    const { MODULES } = await import('../../tools/mutation-modules.mjs');
    const matrix = (text.match(/^\s*module:\s*\[([^\]]*)\]/m) ?? [null, ''])[1].split(',').map((x) => x.trim()).filter(Boolean).sort();
    const keys = Object.keys(MODULES).sort();
    if (matrix.join(',') !== keys.join(',')) fails.push(`${f}: the module matrix (${matrix.join(', ')}) is not tools/mutation-modules.mjs MODULES (${keys.join(', ')}) (L902c)`);
  }
  // L919: OSV-Scanner over the lockfile, the binary pinned by version and SHA-256, its outcome in the report
  if (f === 'ci.yml' && !(nc.includes('/releases/download/v2.7.1/osv-scanner_linux_amd64') && /echo "[0-9a-f]{64}  \$RUNNER_TEMP\/osv-scanner" \| sha256sum -c -/.test(nc) && nc.includes('"$RUNNER_TEMP/osv-scanner" scan source --lockfile package-lock.json') && nc.includes('echo "osv:       ${{ steps.osv.outcome }}"'))) fails.push(`${f}: the OSV-Scanner step (pinned release, SHA-256 check, lockfile scan, outcome reported) is missing or changed (L919)`);
  // L920 (operator, 8 Dec: macOS "manual only", 10x minutes): never on push or schedule, a fixed macOS image
  if (/runs-on: macos/.test(text) && (!/^on:\n  workflow_dispatch:\n\n/m.test(text) || /runs-on: macos-latest/.test(text))) fails.push(`${f}: a macOS job may run on manual dispatch only, on a fixed image (L920)`);
  // L921 (operator, 8 Dec: "Android nightly"): the emulator job runs nightly and on manual dispatch only, and checks both legs
  if (f === 'android-nightly.yml' && (!/^on:\n  schedule:\n    - cron: '[^']+'.*\n  workflow_dispatch:\n\n/m.test(text) || !text.includes('node tools/android-card-check.mjs online') || !text.includes('node tools/android-card-check.mjs offline'))) fails.push(`${f}: the Android crisis-card job must run nightly and on manual dispatch only, online and offline (L921)`);
  if (f === 'ci.yml' && !text.includes('node scripts/audit/e2e-skips.mjs')) fails.push(`${f}: the e2e skip gate (node scripts/audit/e2e-skips.mjs) is missing (L77)`);
  if (f === 'ci.yml' && !text.includes('node scripts/audit/tier1-skips.mjs "$RUNNER_TEMP/ci-out/06-tier1-vitest.log"')) fails.push(`${f}: the Tier-1 skip gate (scripts/audit/tier1-skips.mjs on the vitest log) is missing (L925b)`);
  // L904b: an outcome line with no value (a renamed or deleted step id) must fail the report gate, whatever the floor
  if (f === 'ci.yml' && !text.includes('outcome lines with no value')) fails.push(`${f}: the report gate no longer refuses outcome lines with no value (L904b)`);
  // L904b: the screen pictures run after e2e; Playwright empties its outputDir at the start, so it must never be test-results
  if (f === 'ci.yml' && text.includes('playwright.screens.config.ts')) {
    const sc = fs.readFileSync(path.join(ROOT, 'playwright.screens.config.ts'), 'utf8');
    const out = sc.match(/outputDir:\s*'([^']+)'/)?.[1];
    if (!out || out === 'test-results' || out.startsWith('test-results/')) fails.push(`playwright.screens.config.ts: needs its own outputDir (not test-results), or it wipes the e2e failure context before CI collects it (L904b)`);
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
console.log(`PASS ci-pins — ${files.length} workflow file(s): every action pinned to a commit, read-only by default, dependency audit, SBOM and the e2e skip gate present; every run: block parses as shell`);
