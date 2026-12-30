#!/usr/bin/env node
/**
 * latency-busy — L892 (operator, 27 Dec 2026: "Keep recording the busy-machine time as well, without failing on it").
 * Prints how fast the three taps on the way to the help numbers were BESIDE other tests, from the
 * interaction-latency-busy.json one Chromium part wrote. It never fails a run: the limit is held by
 * interaction-latency.spec.ts, by itself (L890). A round with no figure is said, never left out.
 * Usage: node scripts/audit/latency-busy.mjs <folder of artifacts>
 */
import fs from 'node:fs';
import path from 'node:path';

export const FILE = 'interaction-latency-busy.json';
export const ROUNDS = 5;
export const TAPS = ['A7 not-safe → numbers', 'A7 not-safe → numbers, after warm-up', 'home → help'];

/** @param {string} dir @returns {string[]} lines for the summary */
export function busyLines(dir) {
  const folders = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.startsWith('ci-chromium-')).sort() : [];
  const at = folders.map((n) => path.join(dir, n, FILE)).find((f) => fs.existsSync(f));
  /** @type {any} */
  let r = null;
  try { if (at) r = JSON.parse(fs.readFileSync(at, 'utf8')); } catch { /* cut off half-way: said below */ }
  if (!Array.isArray(r?.rows)) return ['busy machine: NOT MEASURED (no figures were written)'];
  const limit = r.budgetMs;
  const load = r.rows.map((/** @type {any} */ x) => x.machineBusyPct).filter((/** @type {unknown} */ n) => typeof n === 'number');
  const share = load.length ? `processors ${Math.min(...load)} to ${Math.max(...load)}% busy, this test included` : 'how busy the machine was: not measured';
  return [`busy machine, written down only (${r.cpuSlowdown}x CPU, beside other tests, ${share}):`, ...TAPS.map((tap) => {
    const ms = r.rows.filter((/** @type {any} */ x) => x.interaction === tap && x.worstEventMs > 0).map((/** @type {any} */ x) => x.worstEventMs).sort((/** @type {number} */ a, /** @type {number} */ b) => a - b);
    if (!ms.length) return `busy machine | ${tap}: NOT MEASURED (0 of ${ROUNDS} rounds gave a figure)`;
    const gone = ms.length < ROUNDS ? `; ${ROUNDS - ms.length} of ${ROUNDS} rounds NOT MEASURED` : '';
    return `busy machine | ${tap}: middle ${ms[Math.floor(ms.length / 2)]} ms, slowest ${ms.at(-1)} ms, ${ms.filter((/** @type {number} */ x) => x > limit).length} of ${ms.length} over ${limit} ms${gone}`;
  })];
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  for (const l of busyLines(process.argv[2] ?? '.')) console.log('  ' + l);
}
