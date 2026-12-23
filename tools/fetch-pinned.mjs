#!/usr/bin/env node
/**
 * fetch-pinned — L737: download one file for CI, whose exact SHA-256 is written in the workflow. Tries each source in turn,
 * then waits and tries them all again, so one busy server (Maven Central's 429, PR 21) does not turn the check red in seconds.
 * The checksum is checked on EVERY download, whatever the source. A file that does not match stops at once and is deleted:
 * another source is never tried to hide it. Nothing fetched, or a wrong file: exit 1, so the step that needs it fails.
 *
 * Usage: node tools/fetch-pinned.mjs <file to write> <sha256> <url> [<url> ...]
 * FETCH_WAITS (seconds before each new round, comma-separated) exists for the test.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const [out, sha, ...urls] = process.argv.slice(2);
if (!out || !/^[0-9a-f]{64}$/.test(sha ?? '') || !urls.length) { console.error('usage: fetch-pinned.mjs <file> <sha256> <url> [<url> ...]'); process.exit(2); }
const waits = [0, ...(process.env.FETCH_WAITS ?? '15,30,60,120').split(',').map(Number)];
fs.rmSync(out, { force: true });
for (const [i, wait] of waits.entries()) {
  if (wait) { console.log(`waiting ${wait} s before round ${i + 1} of ${waits.length}`); await new Promise((r) => setTimeout(r, wait * 1000)); }
  for (const url of urls) {
    // curl, not fetch: it follows the runner's own proxy and certificate settings
    const r = spawnSync('curl', ['-sSfL', '--connect-timeout', '20', '--max-time', '120', '-o', out, url], { encoding: 'utf8' });
    if (r.status !== 0) { console.log(`not fetched from ${new URL(url).host}: ${(r.stderr || String(r.error ?? '')).trim()}`); fs.rmSync(out, { force: true }); continue; }
    const got = createHash('sha256').update(fs.readFileSync(out)).digest('hex');
    if (got !== sha) { fs.rmSync(out, { force: true }); console.error(`FAIL fetch-pinned — WRONG FILE from ${new URL(url).host}: expected ${sha}, got ${got}`); process.exit(1); }
    console.log(`PASS fetch-pinned — ${new URL(url).host}, checksum matches`);
    process.exit(0);
  }
}
console.error(`FAIL fetch-pinned — no source gave the file in ${waits.length} rounds`);
process.exit(1);
