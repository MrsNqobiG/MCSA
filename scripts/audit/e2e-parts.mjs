#!/usr/bin/env node
/**
 * e2e-parts — L736 (operator, 23 Dec 2026: "Split browser jobs"). The browser suites run in parallel parts (Playwright
 * --shard). This proves the parts add up to the whole: for every engine, the tests its parts ran are exactly the tests
 * `playwright test --list` names, each once. Each part's artifact is a folder ci-<engine>-<part>-of-<parts> holding
 *   expected-tests.json  the engine's FULL list, unsharded, written before the tests start
 *   e2e-report.json      what this part ran (written by Playwright only when the run ends, so a cut-off part has none)
 *   e2e-speed-report.json  only in the part that has the speed test, which runs first and by itself (L890)
 * FAILS on: a speed test that did not run by itself (L890), an engine with no part, a missing or repeated part, parts that disagree on how many there are, a part with no
 * list or no report, a part that ran nothing, a test in no part, a test in two parts, a test nobody listed.
 * It counts what ran, not what passed: a failed or skipped test is e2e-skips' job, inside each part.
 * Usage: node scripts/audit/e2e-parts.mjs <folder of artifacts>. Exit 0 = PASS, 1 = FAIL.
 */
import fs from 'node:fs';
import path from 'node:path';

export const ENGINES = ['chromium', 'firefox', 'webkit', 'mobile-chrome', 'mobile-safari'];
/** L890: how fast the way to the help numbers answers a tap. Only Chromium can slow the processor down for it. */
export const SPEED = { engine: 'chromium', file: 'interaction-latency.spec.ts', report: 'e2e-speed-report.json' };

/** @typedef {{ specs?: { id: string, file: string, title: string, tests?: { projectName: string }[] }[], suites?: Suite[] }} Suite */

/**
 * Every test in a Playwright JSON report for one engine: id → "file › title".
 * @param {string} file
 * @param {string} engine
 * @returns {Map<string, string>}
 */
function testsIn(file, engine) {
  /** @type {Map<string, string>} */
  const out = new Map();
  /** @param {Suite} s */
  const walk = (s) => {
    for (const spec of s.specs ?? []) if ((spec.tests ?? []).some((t) => t.projectName === engine)) out.set(spec.id, `${spec.file} › ${spec.title}`);
    for (const c of s.suites ?? []) walk(c);
  };
  for (const s of JSON.parse(fs.readFileSync(file, 'utf8')).suites ?? []) walk(s);
  return out;
}

/** @param {string} dir a folder of artifacts */
export function checkParts(dir) {
  /** @type {string[]} */
  const fails = [];
  /** @type {string[]} */
  const lines = [];
  const folders = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  for (const engine of ENGINES) {
    const before = fails.length;
    const parts = folders.flatMap((name) => {
      const m = name.match(/^ci-(.+)-(\d+)-of-(\d+)$/);
      return m?.[1] === engine ? [{ name, part: Number(m[2]), of: Number(m[3]) }] : [];
    });
    if (!parts.length) { fails.push(`${engine}: no part reported`); continue; }
    const of = parts[0].of;
    if (parts.some((p) => p.of !== of)) fails.push(`${engine}: its parts disagree on how many there are (${parts.map((p) => p.name).join(', ')})`);
    for (let n = 1; n <= of; n++) if (!parts.some((p) => p.part === n)) fails.push(`${engine}: part ${n} of ${of} is missing`);
    /** @type {Map<string, string> | null} */
    let expected = null;
    /** @type {Map<string, string>} */
    const ran = new Map();
    let speed = 0;
    for (const p of parts) {
      /** @param {string} file */
      const read = (file) => {
        try { return testsIn(path.join(dir, p.name, file), engine); } catch { fails.push(`${engine}: part ${p.part} has no readable ${file}`); return null; }
      };
      const list = read('expected-tests.json'), mine = read('e2e-report.json');
      const alone = fs.existsSync(path.join(dir, p.name, SPEED.report)) ? read(SPEED.report) : null;
      for (const [id, name] of alone ?? []) { if (mine?.has(id)) fails.push(`${engine}: ran twice in part ${p.part}: ${name}`); mine?.set(id, name); if (name.startsWith(`${SPEED.file} › `)) speed++; }
      if (list) {
        if (!list.size) fails.push(`${engine}: part ${p.part}'s full list is empty`);
        const known = expected;
        if (known && (known.size !== list.size || [...list.keys()].some((id) => !known.has(id)))) fails.push(`${engine}: part ${p.part} lists different tests from the other parts`);
        expected ??= list;
      }
      if (mine && !mine.size) fails.push(`${engine}: part ${p.part} ran no tests`);
      for (const [id, name] of mine ?? []) {
        if (ran.has(id)) fails.push(`${engine}: in two parts: ${name}`);
        ran.set(id, name);
      }
    }
    /** @param {string[]} list */
    const some = (list) => list.slice(0, 5).join('; ') + (list.length > 5 ? `; and ${list.length - 5} more` : '');
    const left = [...(expected ?? [])].filter(([id]) => !ran.has(id)).map(([, name]) => name);
    const full = expected;
    const extra = full ? [...ran].filter(([id]) => !full.has(id)).map(([, name]) => name) : [];
    if (engine === SPEED.engine && !speed) fails.push(`${engine}: the speed test on the way to the help numbers (${SPEED.file}) did not run by itself`);
    if (left.length) fails.push(`${engine}: ${left.length} listed test(s) ran in no part: ${some(left)}`);
    if (extra.length) fails.push(`${engine}: ${extra.length} test(s) ran that the full list does not name: ${some(extra)}`);
    if (fails.length === before) lines.push(`${engine}: ${ran.size} of ${full?.size} tests in ${of} part(s)`);
  }
  return { fails, lines };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const { fails, lines } = checkParts(process.argv[2] ?? '.');
  if (fails.length) { console.log('FAIL e2e-parts'); for (const f of fails) console.log('  ' + f); process.exit(1); }
  console.log(`PASS e2e-parts — every listed browser test ran in exactly one part. ${lines.join('; ')}`);
}
