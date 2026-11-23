import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * L636 (supervisor, 23 Nov; the ratchet RT1): a session restart orphaned the shared heavy lock twice (up to 64 min).
 * GUARD for scripts/dev/heavy-lock.sh: a lock whose holder PID is gone is stale and removed (and logged); a lock whose
 * holder is alive is never taken; a lock with someone else's token is never released.
 * Each case runs the real script in bash against a temporary lock file (MCSA_LOCK), the port check off.
 */
const SCRIPT = (process.env.HEAVY_LOCK_SH ?? 'scripts/dev/heavy-lock.sh').replace(/\\/g, '/');
const hasBash = spawnSync('bash', ['-c', 'echo ok'], { encoding: 'utf8' }).stdout?.trim() === 'ok';

function run(dir: string, body: string) {
  const lock = join(dir, 'heavy.lock').replace(/\\/g, '/');
  const r = spawnSync('bash', ['-c', `. "${SCRIPT}"; ${body}`], {
    encoding: 'utf8', env: { ...process.env, MCSA_LOCK: lock, MCSA_LOCK_LOG: lock + '.log', MCSA_LOCK_PORT_CHECK: '' }, timeout: 30_000
  });
  return { out: (r.stdout ?? '') + (r.stderr ?? ''), code: r.status, lock, log: lock + '.log' };
}

describe.skipIf(!hasBash)('heavy-lock.sh: stale locks (L636)', () => {
  it('a dead holder PID: the lock is stale, removed, logged, and the waiter acquires at once', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    // a real PID that has exited: start a short process, wait for it, then write a lock naming it
    const r = run(dir, `sleep 0.1 & dead=$!; wait $dead; printf 'session X, 21:44 [tok-x] pid=%s start=1\\n' "$dead" > "$LOCKFILE"; lock_acquire "session T, test" 0; echo "rc=$?"; cat "$LOCKFILE"; lock_release`);
    expect(r.out).toMatch(/stale lock removed: session X/);
    expect(r.out).toMatch(/ACQUIRED/);
    expect(r.out).toMatch(/rc=0/);
    expect(r.out).toMatch(/session T, test, .* \[tok-\d+-\d+-\d+\] pid=\d+ start=\d+/);
    expect(readFileSync(r.log, 'utf8')).toMatch(/STALE lock removed by pid \d+ \(holder pid gone\): session X/);
  });

  it('a live holder PID: never stale, never taken, left exactly as it was', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `sleep 20 & live=$!; printf 'session Y, 21:44 [tok-y] pid=%s start=1\\n' "$live" > "$LOCKFILE"; cp "$LOCKFILE" "$LOCKFILE.before"; lock_acquire "session T, test" 0; echo "rc=$?"; kill $live; cmp -s "$LOCKFILE" "$LOCKFILE.before" && echo SAME`);
    expect(r.out).toMatch(/NOT ACQUIRED/);
    expect(r.out).toMatch(/rc=1/);
    expect(r.out).toMatch(/SAME/);
    expect(existsSync(r.log)).toBe(false);
  });

  it('an old-format lock with no pid=: never judged stale', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `printf 'session Z, 21:44 [tok-z]\\n' > "$LOCKFILE"; lock_acquire "session T, test" 0; echo "rc=$?"`);
    expect(r.out).toMatch(/rc=1/);
    expect(readFileSync(r.lock, 'utf8')).toMatch(/session Z/);
  });

  it('a token mismatch: release never removes a lock held by another session, even one naming this shell PID', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `printf 'session W, 21:44 [tok-w] pid=%s start=1\\n' "$$" > "$LOCKFILE"; LOCK_TOKEN=tok-mine; lock_release; echo "rc=$?"`);
    expect(r.out).toMatch(/not ours, left alone: session W/);
    expect(r.out).toMatch(/rc=1/);
    expect(readFileSync(r.lock, 'utf8')).toMatch(/\[tok-w\]/);
  });

  it('acquire then release in one shell: the lock is gone and nothing is logged', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `lock_acquire "session T, test" 0 && lock_release; test -e "$LOCKFILE" && echo LEFT || echo GONE`);
    expect(r.out).toMatch(/ACQUIRED[\s\S]*released[\s\S]*GONE/);
    expect(existsSync(r.log)).toBe(false);
  });
});
