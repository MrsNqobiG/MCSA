import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * L313 incident (20 Nov): a session decided it held the shared heavy lock by a PREFIX match ("session A"), which another
 * session's lock text also matched, and ran a DB reset during that session's final regression. scripts/dev/heavy-lock.sh
 * decides ownership by an exact, unique token. These run the real script in bash against a temporary lock file.
 */
const SCRIPT = path.resolve('scripts/dev/heavy-lock.sh').replace(/\\/g, '/');
const bash = (lock: string, body: string) =>
  execFileSync('bash', ['-c', `export MCSA_LOCK='${lock}'; . '${SCRIPT}'; ${body}`], { encoding: 'utf8' }).trim();
const tmpLock = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hl-')), 'heavy.lock').replace(/\\/g, '/');

describe('heavy-lock.sh — ownership is an exact token, never a prefix', () => {
  it('a lock another session holds, whose text starts the same, is NOT ours: no acquire, not held, not released', () => {
    const lock = tmpLock();
    fs.writeFileSync(lock, 'session A (WS6), touched specs + FINAL REGRESSION, 22:54\n');
    const out = bash(lock, `lock_acquire "session A (WS1), test" 0; echo "held=$(lock_held && echo yes || echo no)"; lock_release; echo "rc=$?"`);
    expect(out).toContain('NOT ACQUIRED');
    expect(out).toContain('held=no');
    expect(out).toContain('not ours, left alone');
    expect(fs.readFileSync(lock, 'utf8')).toContain('session A (WS6)'); // untouched
  });

  it('a free lock is taken, held by its token, and released', () => {
    const lock = tmpLock();
    const out = bash(lock, `lock_acquire "session A (WS1), test" 0 && echo "held=$(lock_held && echo yes || echo no)" && lock_release`);
    expect(out).toContain('ACQUIRED');
    expect(out).toContain('held=yes');
    expect(out).toContain('released');
    expect(fs.existsSync(lock)).toBe(false);
  });

  it('a second acquirer never takes a held lock, and cannot release it', () => {
    const lock = tmpLock();
    bash(lock, `lock_acquire "first" 0`); // the first holder's shell exits; its token stays in the file
    const out = bash(lock, `lock_acquire "second" 0; lock_release; true`);
    expect(out).toContain('NOT ACQUIRED');
    expect(out).toContain('not ours, left alone');
    expect(fs.readFileSync(lock, 'utf8')).toContain('first');
  });
});
