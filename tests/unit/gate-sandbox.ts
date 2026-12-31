// L1007: runs one safety check on planted faults, in a throwaway folder. The checks read files beside themselves, so
// the real tree is never touched. Everything planted is made up.
import { expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(__dirname, '..', '..');
export type Run = { status: number | null; out: string };

/** @param copy paths of the real repository the check also needs; @param git the check asks git which files are tracked */
export function sandbox(audit: string, files: Record<string, string>, { git = false, copy = [] as string[] } = {}): Run {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `gate-${audit}-`));
  try {
    for (const rel of ['scripts/audit', ...copy]) fs.cpSync(path.join(root, rel), path.join(dir, rel), { recursive: true });
    for (const [rel, text] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), text);
    }
    if (git) for (const a of [['init', '-q'], ['add', '-A', '-f']]) spawnSync('git', a, { cwd: dir });
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules')); // after git add: never tracked
    const r = spawnSync(process.execPath, [path.join(dir, 'scripts', 'audit', `${audit}.mjs`)], { cwd: dir, encoding: 'utf8' });
    return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true }); // removes the link, never what it points at
  }
}

/** The check itself said FAIL and named the planted fault. A crash also exits 1, and proves nothing. */
export function caught(r: Run, ...names: string[]) {
  expect(r.status, r.out).toBe(1);
  expect(r.out, 'a crash is not a verdict').not.toMatch(/^\s+at .+:\d+:\d+\)?$|node:internal\//m);
  expect(r.out).toMatch(/FAIL/);
  for (const n of names) expect(r.out).toContain(n);
}
export const clean = (r: Run) => expect(r.status, r.out).toBe(0);
