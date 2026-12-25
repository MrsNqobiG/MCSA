#!/usr/bin/env node
/**
 * e2e-part — L764. Which browser test files one CI part runs, shared out by how long each took (config/e2e-times.v0.json),
 * longest first, always to the part with the least work so far. Every part works out the same plan from the same list, so
 * each file lands in exactly one part; scripts/audit/e2e-parts.mjs then proves that from what really ran.
 * A file with no measured time (a new test) counts as the middle one. Playwright reads the names as patterns, so they are
 * written to match one file only.
 * Usage: node tools/e2e-part.mjs <Playwright --list JSON> <browser> <part> <parts>
 */
import fs from 'node:fs';
import path from 'node:path';

const times = JSON.parse(fs.readFileSync(new URL('../config/e2e-times.v0.json', import.meta.url), 'utf8'));

/**
 * @param {string[]} files
 * @param {string} browser
 * @param {number} parts
 * @returns {{ files: string[], seconds: number }[]}
 */
export function plan(files, browser, parts) {
  const col = times.browsers.indexOf(browser);
  if (col < 0) throw new Error(`no times for browser "${browser}"`);
  /** @type {number[]} */
  const known = Object.values(times.seconds).map((r) => r[col]).filter((s) => s !== null).sort((a, b) => a - b);
  const middle = known[Math.floor(known.length / 2)];
  const timed = [...new Set(files)].map((f) => ({ f, s: times.seconds[f]?.[col] ?? middle })).sort((a, b) => b.s - a.s || (a.f < b.f ? -1 : 1));
  const out = Array.from({ length: parts }, () => ({ files: /** @type {string[]} */ ([]), seconds: 0 }));
  for (const { f, s } of timed) {
    const least = out.reduce((a, b) => (b.seconds < a.seconds ? b : a));
    least.files.push(f); least.seconds += s;
  }
  return out;
}

/** @param {string} file */
export const only = (file) => `/tests/e2e/${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const [list, browser, part, parts] = process.argv.slice(2);
  /** @type {{ file: string }[]} */
  const suites = JSON.parse(fs.readFileSync(list, 'utf8')).suites ?? [];
  const mine = plan(suites.map((s) => s.file), browser, Number(parts))[Number(part) - 1];
  // no files would mean Playwright runs everything: stop instead
  if (!mine?.files.length) { console.error(`e2e-part: no files for ${browser} part ${part} of ${parts}`); process.exit(1); }
  console.error(`e2e-part: ${browser} part ${part} of ${parts}: ${mine.files.length} of ${suites.length} files, about ${Math.round(mine.seconds / 60)} min of tests`);
  console.log(mine.files.map(only).join(' '));
}
