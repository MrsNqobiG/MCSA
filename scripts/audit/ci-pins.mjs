#!/usr/bin/env node
/**
 * ci-pins — L64 (benchmark register §6/§7: OpenSSF Scorecard "pinned dependencies" and "token
 * permissions"; OWASP Top 10:2025 A03 supply chain). The CI evidence this build leans on is only as
 * trustworthy as the workflow that produces it (audit plan v3, U15). Fails if any workflow:
 *   1. uses an action by a movable tag or branch instead of a full 40-character commit SHA;
 *   2. grants anything but read at the WORKFLOW level (write belongs on the one job that needs it);
 *   3. drops the runtime dependency audit step, or the SBOM step (L73);
 *   4. drops the e2e skip gate (L77: scripts/audit/e2e-skips.mjs after the browser tests).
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
  if (f === 'ci.yml' && !text.includes('node scripts/audit/e2e-skips.mjs')) fails.push(`${f}: the e2e skip gate (node scripts/audit/e2e-skips.mjs) is missing (L77)`);
}

if (fails.length) { console.error('FAIL ci-pins\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS ci-pins — ${files.length} workflow file(s): every action pinned to a commit, read-only by default, dependency audit, SBOM and the e2e skip gate present`);
