#!/usr/bin/env node
/**
 * migration-numbers — L931 (supervisor, 8 Dec, under the operator's "address all"): twice now two branches have each
 * written their own migration 0046 (Crisis and Screens), found only at merge time. The runner applies files in name
 * order and refuses a changed applied file, so a collision means a broken merge or a skipped migration.
 *
 *   1. In this tree: no two migration files share a number. FAIL.
 *   2. Across branches: every recently active remote branch (build/*, wip/*, claude/*; last commit within
 *      MIGRATION_NUMBERS_DAYS, default 21) is read with `git ls-tree`. A number used by two DIFFERENT file names is a
 *      collision. It FAILS only when one of the files is in this tree and NOT yet in the merge target (MIGRATION_TARGET,
 *      default origin/build/evidence): this branch brought the new number, so this branch renumbers. A collision with a
 *      file the target already has, seen from the target or from another branch, is a WARN (the other branch renumbers).
 *      With no remote branches
 *      fetched (a shallow checkout), part 2 is reported as not run, never as passed.
 * CI fetches every branch head first (.github/workflows/ci.yml, step "branch heads for migration-numbers").
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const DIR = 'db/migrations';
/** @param {string} f */
const num = (f) => /^(\d{4})_/.exec(f)?.[1] ?? null;

/** @param {Map<string, Set<string>>} where file name -> places it appears; @param {Set<string>} mine this tree's files
 * not yet in the merge target (the ones this branch brings) */
export function collisions(where, mine) {
  /** @type {Map<string, string[]>} */
  const byNum = new Map();
  for (const f of where.keys()) { const n = num(f); if (n) byNum.set(n, [...(byNum.get(n) ?? []), f]); }
  const out = [];
  for (const [n, files] of byNum) {
    if (files.length < 2) continue;
    out.push({ n, files: files.sort().map((f) => `${f} (${[...(where.get(f) ?? [])].sort().join(', ')})`), mine: files.some((f) => mine.has(f)) });
  }
  return out.sort((a, b) => a.n.localeCompare(b.n));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const mine = new Set(fs.readdirSync(DIR).filter((f) => f.endsWith('.sql')));
  let fail = 0;
  const local = new Map([...mine].map((f) => [f, new Set(['this tree'])]));
  for (const c of collisions(local, mine)) { console.error(`FAIL migration-numbers — two files share ${c.n} in this tree: ${c.files.join(' | ')}`); fail++; }

  const days = Number(process.env.MIGRATION_NUMBERS_DAYS ?? 21);
  const since = Date.now() / 1000 - days * 86400;
  const refs = execFileSync('git', ['for-each-ref', '--format=%(refname:short) %(committerdate:unix)', 'refs/remotes/origin'], { encoding: 'utf8' })
    .split('\n').filter(Boolean).map((l) => l.split(' ')).filter(([r, t]) => /^origin\/(build|wip|claude)\//.test(r) && Number(t) >= since).map(([r]) => r);
  if (!refs.length) {
    console.log(`migration-numbers — this tree: ${mine.size} files, no shared number. Across branches: NOT RUN (no remote branch heads fetched)`);
  } else {
    const target = process.env.MIGRATION_TARGET ?? 'origin/build/evidence';
    let settled = new Set();
    try { settled = new Set(execFileSync('git', ['ls-tree', '--name-only', `${target}:${DIR}`], { encoding: 'utf8' }).split('\n').filter(Boolean)); } catch { /* no target: every file of this tree counts as new */ }
    const brought = new Set([...mine].filter((f) => !settled.has(f)));
    const where = new Map(local);
    for (const r of refs) {
      let files = [];
      try { files = execFileSync('git', ['ls-tree', '--name-only', `${r}:${DIR}`], { encoding: 'utf8' }).split('\n').filter((f) => f.endsWith('.sql')); } catch { continue; }
      for (const f of files) where.set(f, new Set([...(where.get(f) ?? []), r.replace(/^origin\//, '')]));
    }
    for (const c of collisions(where, brought)) {
      if (c.mine) { console.error(`FAIL migration-numbers — ${c.n} is used by different files: ${c.files.join(' | ')}`); fail++; }
      else console.log(`WARN migration-numbers — ${c.n} is used by different files on two other branches: ${c.files.join(' | ')}`);
    }
    if (!fail) console.log(`PASS migration-numbers — the ${brought.size} file(s) this tree brings over ${target} collide with none of ${refs.length} active branches (last ${days} days)`);
  }
  process.exit(fail ? 1 : 0);
}
