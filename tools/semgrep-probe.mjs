#!/usr/bin/env node
/**
 * semgrep-probe — L903b positive control. `semgrep --test` ignores each rule's `paths:` filter, so the fixtures alone
 * cannot show that a rule's globs match the REAL files; a clean scan of src/ could just mean "the rule never looked".
 * This copies each fixture to a real path the rule must cover, scans ALL of src as CI does (--no-git-ignore, since the
 * probes are git-ignored), reads results only at the probe paths, and fails unless every (rule, path) pair below produces
 * a finding. The probes it created are removed on normal exit, on an error and on SIGINT/SIGTERM/SIGHUP — not on SIGKILL
 * (.gitignore keeps a leftover out of a commit). A sentinel then checks the consent rules still see the real INSERTs;
 * L903c: a file that already exists at a probe path is never touched (refused, and never deleted), and the scan runs with
 * --strict (a parse error fails) and --disable-nosem (an inline `nosemgrep` cannot hide a probe), as the CI scan does.
 *
 *   node tools/semgrep-probe.mjs <path-to-semgrep>
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SG = process.argv[2];
if (!SG) { console.error('usage: node tools/semgrep-probe.mjs <path-to-semgrep>'); process.exit(2); }

/** fixture → probe path, and the rule ids that must fire there */
const PROBES = [
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/api/crisis/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/help/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/expert/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/api/checkin/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  // L906b: the check-in module that raises the ticket
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/lib/server/checkin__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  // L903d (gate): the modules a crisis request runs through, the global hook, and the innerHTML binding
  ...['triage', 'alert-outbox', 'queued-by', 'expert-stream', 'crisis-consent'].map((m) => ({ from: 'scripts/semgrep/crisis-no-limiter.ts', to: `src/lib/server/${m}__semgrep_probe_limiter.ts`, rules: ['mcsa-crisis-no-limiter'] })),
  { from: 'scripts/semgrep/hooks-no-limiter.ts', to: 'src/hooks__semgrep_probe_limiter.ts', rules: ['mcsa-hooks-no-limiter-call'] },
  { from: 'scripts/semgrep/no-raw-html-computed.ts', to: 'src/lib/__semgrep_probe_computed.ts', rules: ['mcsa-no-raw-html-dom-computed'] },
  { from: 'scripts/semgrep/no-raw-html-bind.svelte', to: 'src/lib/__semgrep_probe_bind.svelte', rules: ['mcsa-no-raw-html-svelte-bind'] },
  // L903c: the service worker's glob ("/src/service-worker*") had no probe
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/service-worker__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/help-never-gated.ts', to: 'src/routes/api/crisis/__semgrep_probe_help.ts', rules: ['mcsa-help-never-gated-by-consent', 'mcsa-crisis-response-carries-help'] },
  { from: 'scripts/semgrep/help-never-gated.ts', to: 'src/routes/help/__semgrep_probe_help.ts', rules: ['mcsa-help-never-gated-by-consent'] },
  { from: 'scripts/semgrep/consent-before-special-write.ts', to: 'src/lib/server/__semgrep_probe_consent.ts', rules: ['mcsa-consent-before-checkin-write', 'mcsa-consent-before-review-item-write'] },
  { from: 'scripts/semgrep/no-raw-html.ts', to: 'src/lib/__semgrep_probe_html.ts', rules: ['mcsa-no-raw-html-dom'] },
  { from: 'scripts/semgrep/no-raw-html.svelte', to: 'src/lib/__semgrep_probe_html.svelte', rules: ['mcsa-no-raw-html-svelte'] },
  // and the negative: the limiter rule must NOT fire outside the crisis paths (an ordinary route may limit)
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/api/posts/__semgrep_probe_limiter.ts', rules: [], none: ['mcsa-crisis-no-limiter'] }
];

const fails = [];
/** only the files this run created are removed (L903c: the old guard threw, and the finally then deleted the real file) */
const created = [];
const cleanup = () => { for (const f of created.splice(0)) fs.rmSync(f, { force: true }); };
// L903g (gate minors 8/21): Ctrl-C or a CI cancel used to skip `finally` and leave probe files in src/. The scan now runs
// asynchronously, so these handlers can run while semgrep works.
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });

/** @param {string[]} args */
const sg = (args) => new Promise((resolve, reject) => execFile(SG, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, SEMGREP_SEND_METRICS: 'off' } }, (err, stdout, stderr) => {
  // semgrep exits 1 when it has findings; anything else, or output that is not JSON, is a failure
  if (err && err.code !== 1) return reject(new Error(`semgrep failed (${err.code}): ${String(stderr).split('\n').slice(-3).join(' ')}`));
  try { resolve(JSON.parse(stdout)); } catch { reject(new Error('semgrep printed no JSON')); }
}));

try {
  for (const p of PROBES) {
    // COPYFILE_EXCL: atomic "create only if absent", so an existing file is refused, never overwritten
    try { fs.copyFileSync(p.from, p.to, fs.constants.COPYFILE_EXCL); } catch (e) {
      if (e.code === 'EEXIST') throw new Error(`refusing to overwrite an existing file: ${p.to}`);
      throw e;
    }
    created.push(p.to);
  }
  // L903g (gate minor 20): scan the DIRECTORY src as CI does (so a .semgrepignore would hide a probe and fail here), with
  // --no-git-ignore only because the probe files themselves are git-ignored; then read the probe files' results
  /** @type {{ results: { check_id: string, path: string }[], errors: unknown[] }} */
  const json = await sg(['scan', '--metrics=off', '--disable-version-check', '--strict', '--disable-nosem', '--no-git-ignore', '--config', 'scripts/semgrep', '--json', 'src']);
  const seen = new Set(json.results.map((r) => `${r.check_id.split('.').pop()}@${r.path.replace(/\\/g, '/')}`));
  for (const p of PROBES) {
    for (const r of p.rules) if (!seen.has(`${r}@${p.to}`)) fails.push(`${r} did not fire on ${p.to}: its paths filter or patterns miss the real file`);
    for (const r of p.none ?? []) if (seen.has(`${r}@${p.to}`)) fails.push(`${r} fired on ${p.to}, which is outside its scope`);
  }
  if (json.errors?.length) fails.push(`semgrep reported ${json.errors.length} error(s)`);
} catch (e) {
  fails.push(/** @type {Error} */ (e).message);
} finally {
  cleanup();
}

// L903g (gate minor 23): a sentinel — the consent rules' own SQL regexes, with no guard exclusions, must still SEE the
// real special-data INSERT sites. If the SQL moves somewhere the rules cannot read, this fails instead of a silent 0.
const SENTINEL_SITES = { checkins: 'src/lib/server/checkin.ts', review_items: 'src/lib/server/posts.ts' };
if (!fails.length) {
  const yml = fs.readFileSync('scripts/semgrep/consent-before-special-write.yml', 'utf8');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sg-sentinel-'));
  try {
    const rules = Object.keys(SENTINEL_SITES).map((t) => {
      const re = [...yml.matchAll(/regex: '([^']+)'/g)].map((m) => m[1]).find((r) => r.endsWith(`${t}\\b`));
      if (!re) throw new Error(`no SQL regex for ${t} in the consent rules`);
      return `  - id: sentinel-${t}\n    message: s\n    severity: INFO\n    languages: [typescript, javascript]\n    patterns:\n      - pattern: $F($SQL, ...)\n      - metavariable-regex:\n          metavariable: $SQL\n          regex: '${re}'\n          constant-propagation: true\n`;
    });
    fs.writeFileSync(path.join(tmp, 'sentinel.yml'), `rules:\n${rules.join('')}`);
    const json = await sg(['scan', '--metrics=off', '--disable-version-check', '--strict', '--config', path.join(tmp, 'sentinel.yml'), '--json', 'src/lib/server']);
    const hit = new Set(json.results.map((r) => `${r.check_id.split('.').pop()}@${r.path.replace(/\\/g, '/')}`));
    for (const [t, f] of Object.entries(SENTINEL_SITES)) if (!hit.has(`sentinel-${t}@${f}`)) fails.push(`the consent rules' SQL match no longer sees the ${t} INSERT in ${f}: the rule would pass by not looking`);
  } catch (e) {
    fails.push(/** @type {Error} */ (e).message);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
if (fails.length) { console.log(`FAIL semgrep-probe\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log(`PASS semgrep-probe — ${PROBES.length} probes at real paths (scanned as CI scans src): every rule fires where it must, the limiter rule stays out of ordinary routes, and the consent rules still see the real INSERT sites`);
