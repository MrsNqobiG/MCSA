#!/usr/bin/env node
/**
 * ci-cancel-stuck.mjs — operator tool (L46). Cancels in-progress / queued CI runs on this repo that
 * the website's Cancel button will not stop, using GitHub's documented force-cancel endpoint.
 * It NEVER touches the run for the newest commit on the branch (that one is the run we want).
 *
 * Needs GH_TOKEN in the environment: a fine-grained token YOU create for MrsNqobiG/MCSA with
 * "Actions: Read and write". The token is read from the environment only — never printed, never
 * written to a file, never sent anywhere but api.github.com.
 *
 *   node tools/ci-cancel-stuck.mjs            (lists what it would cancel)
 *   node tools/ci-cancel-stuck.mjs --cancel   (cancels them)
 */
import { execSync } from 'node:child_process';

const REPO = 'MrsNqobiG/MCSA';
const BRANCH = 'build/25sep';
const token = process.env.GH_TOKEN;
if (!token) { console.error('Set GH_TOKEN first (see the comment at the top of this file).'); process.exit(2); }
const H = { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
const api = async (path, method = 'GET') => {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, { method, headers: H, signal: AbortSignal.timeout(20000) });
  if (r.status === 401 || r.status === 403) { console.error(`GitHub refused the token (${r.status}). It needs "Actions: Read and write" on ${REPO}.`); process.exit(3); }
  return r;
};

let keep = '';
try { execSync(`git fetch -q origin ${BRANCH}`); keep = execSync(`git rev-parse origin/${BRANCH}`).toString().trim(); } catch { /* fall back to newest run below */ }

const runs = [];
for (const status of ['in_progress', 'queued']) {
  const r = await api(`/actions/runs?status=${status}&per_page=100`);
  runs.push(...((await r.json()).workflow_runs ?? []));
}
runs.sort((a, b) => b.run_number - a.run_number);
if (!keep && runs.length) keep = runs[0].head_sha; // keep the newest if git could not tell us
const targets = runs.filter((r) => r.head_sha !== keep);

console.log(`Keeping the run for ${keep.slice(0, 7)} (newest commit on ${BRANCH}).`);
if (!targets.length) { console.log('Nothing stuck. All clear.'); process.exit(0); }
for (const r of targets) console.log(`  #${r.run_number}  ${r.status.padEnd(11)}  ${r.head_sha.slice(0, 7)}  ${r.display_title.slice(0, 60)}`);
if (!process.argv.includes('--cancel')) { console.log(`\n${targets.length} run(s) would be cancelled. Run again with --cancel to do it.`); process.exit(0); }

for (const r of targets) {
  const soft = await api(`/actions/runs/${r.id}/cancel`, 'POST');
  const hard = await api(`/actions/runs/${r.id}/force-cancel`, 'POST');
  console.log(`  #${r.run_number}: cancel ${soft.status}, force-cancel ${hard.status}`);
}
console.log('\nDone. Refresh the Actions page in a minute — force-cancelled runs show as cancelled.');
