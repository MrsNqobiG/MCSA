import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { keepLatest } from '../../tools/latest-try.mjs';

/** L747: when a job is re-run, `report` must read the re-run's results, never the first try's. */
const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });
const folder = (results: Record<string, string>) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'latest-try-'));
  dirs.push(dir);
  for (const [name, says] of Object.entries(results)) { fs.mkdirSync(path.join(dir, name)); fs.writeFileSync(path.join(dir, name, 'OUTCOMES.txt'), says); }
  return dir;
};
const read = (dir: string) => Object.fromEntries(fs.readdirSync(dir).sort().map((n) => [n, fs.readFileSync(path.join(dir, n, 'OUTCOMES.txt'), 'utf8')]));

describe('report reads the newest try of each job', () => {
  it('23 Dec: the cancelled WebKit part was re-run green, and the re-run is what counts', () => {
    const dir = folder({ 'ci-main-try1': 'success', 'ci-webkit-1-of-2-try1': 'cancelled', 'ci-webkit-1-of-2-try2': 'success' });
    expect(keepLatest(dir)).toEqual(['ci-main: try 1', 'ci-webkit-1-of-2: try 2 (not 1)']);
    expect(read(dir)).toEqual({ 'ci-main': 'success', 'ci-webkit-1-of-2': 'success' });
  });
  it('a re-run that went red counts too, and try 10 is newer than try 9', () => {
    const dir = folder({ 'ci-main-try9': 'success', 'ci-main-try10': 'failure', 'ci-main-try2': 'success' });
    keepLatest(dir);
    expect(read(dir)).toEqual({ 'ci-main': 'failure' });
  });
  it('fails, as a command too, on results that do not say their try, on none, and on no folder', () => {
    const cmd = (dir: string) => spawnSync(process.execPath, ['tools/latest-try.mjs', dir], { encoding: 'utf8' });
    for (const dir of [folder({ 'ci-main': 'success' }), folder({}), '/nowhere-at-all']) {
      expect(() => keepLatest(dir)).toThrow();
      expect(cmd(dir).status).toBe(1);
    }
    expect(cmd(folder({ 'ci-main-try1': 'success' })).status).toBe(0);
  });
});
