#!/usr/bin/env node
/**
 * latest-try — L747. A re-run job uploads its results again. With one name for both, the `report` job was handed the OLD
 * ones (23 Dec, run 51369041975: a cancelled WebKit part, re-run green, still counted as cancelled): the download action
 * keeps the highest artifact id of a name, and ids do not follow time. So every job's results are named by the run's
 * attempt, `<name>-try<N>`, and this keeps the highest N of each name, as `<name>`.
 * It cannot make a red run green: a job re-run that died before uploading leaves its older results here, and the report
 * gate reads the job's own result as well.
 * FAILS on: no folder, nothing in it, or anything in it not named that way.
 * Usage: node tools/latest-try.mjs <folder of artifacts>. Changes that folder: older tries are removed from it.
 */
import fs from 'node:fs';
import path from 'node:path';

/**
 * @param {string} dir
 * @returns {string[]} what was used, one line a name
 */
export function keepLatest(dir) {
  /** @type {Map<string, number[]>} */
  const tries = new Map();
  for (const folder of fs.readdirSync(dir)) {
    const m = folder.match(/^(.+)-try([1-9]\d*)$/);
    if (!m) throw new Error(`"${folder}" does not say which try it is from`);
    tries.set(m[1], [...(tries.get(m[1]) ?? []), Number(m[2])]);
  }
  if (!tries.size) throw new Error('no results at all');
  return [...tries].sort(([a], [b]) => a.localeCompare(b)).map(([name, all]) => {
    const [latest, ...older] = all.sort((a, b) => b - a);
    fs.renameSync(path.join(dir, `${name}-try${latest}`), path.join(dir, name));
    for (const n of older) fs.rmSync(path.join(dir, `${name}-try${n}`), { recursive: true });
    return `${name}: try ${latest}${older.length ? ` (not ${older.join(', ')})` : ''}`;
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  try { console.log(keepLatest(process.argv[2] ?? '').join('\n')); } catch (e) { console.error(`FAIL latest-try: ${e instanceof Error ? e.message : e}`); process.exit(1); }
}
