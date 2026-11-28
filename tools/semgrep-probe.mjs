#!/usr/bin/env node
/**
 * semgrep-probe — L903b positive control. `semgrep --test` ignores each rule's `paths:` filter, so the fixtures alone
 * cannot show that a rule's globs match the REAL files; a clean scan of src/ could just mean "the rule never looked".
 * This copies each fixture to a real path the rule must cover, scans exactly those probe files, and fails unless every
 * (rule, path) pair below produces a finding. The probes are always removed (finally), and are git-ignored.
 *
 *   node tools/semgrep-probe.mjs <path-to-semgrep>
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const SG = process.argv[2];
if (!SG) { console.error('usage: node tools/semgrep-probe.mjs <path-to-semgrep>'); process.exit(2); }

/** fixture → probe path, and the rule ids that must fire there */
const PROBES = [
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/api/crisis/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/help/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/expert/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/api/checkin/__semgrep_probe_limiter.ts', rules: ['mcsa-crisis-no-limiter'] },
  { from: 'scripts/semgrep/help-never-gated.ts', to: 'src/routes/api/crisis/__semgrep_probe_help.ts', rules: ['mcsa-help-never-gated-by-consent', 'mcsa-crisis-response-carries-help'] },
  { from: 'scripts/semgrep/help-never-gated.ts', to: 'src/routes/help/__semgrep_probe_help.ts', rules: ['mcsa-help-never-gated-by-consent'] },
  { from: 'scripts/semgrep/consent-before-special-write.ts', to: 'src/lib/server/__semgrep_probe_consent.ts', rules: ['mcsa-consent-before-checkin-write', 'mcsa-consent-before-review-item-write'] },
  { from: 'scripts/semgrep/no-raw-html.ts', to: 'src/lib/__semgrep_probe_html.ts', rules: ['mcsa-no-raw-html-dom'] },
  { from: 'scripts/semgrep/no-raw-html.svelte', to: 'src/lib/__semgrep_probe_html.svelte', rules: ['mcsa-no-raw-html-svelte'] },
  // and the negative: the limiter rule must NOT fire outside the crisis paths (an ordinary route may limit)
  { from: 'scripts/semgrep/crisis-no-limiter.ts', to: 'src/routes/api/posts/__semgrep_probe_limiter.ts', rules: [], none: ['mcsa-crisis-no-limiter'] }
];

const fails = [];
try {
  for (const p of PROBES) {
    if (fs.existsSync(p.to)) throw new Error(`refusing to overwrite an existing file: ${p.to}`);
    fs.copyFileSync(p.from, p.to);
  }
  const out = execFileSync(SG, ['scan', '--metrics=off', '--disable-version-check', '--no-git-ignore', '--config', 'scripts/semgrep', '--json', ...PROBES.map((p) => p.to)], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, SEMGREP_SEND_METRICS: 'off' }
  });
  /** @type {{ results: { check_id: string, path: string }[], errors: unknown[] }} */
  const json = JSON.parse(out);
  const seen = new Set(json.results.map((r) => `${r.check_id.split('.').pop()}@${r.path.replace(/\\/g, '/')}`));
  for (const p of PROBES) {
    for (const r of p.rules) if (!seen.has(`${r}@${p.to}`)) fails.push(`${r} did not fire on ${p.to}: its paths filter or patterns miss the real file`);
    for (const r of p.none ?? []) if (seen.has(`${r}@${p.to}`)) fails.push(`${r} fired on ${p.to}, which is outside its scope`);
  }
  if (json.errors?.length) fails.push(`semgrep reported ${json.errors.length} error(s)`);
} finally {
  for (const p of PROBES) fs.rmSync(p.to, { force: true });
}
if (fails.length) { console.log(`FAIL semgrep-probe\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log(`PASS semgrep-probe — ${PROBES.length} probes at real paths: every rule fires where it must, and the limiter rule stays out of ordinary routes`);
