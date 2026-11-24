import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * L636 (supervisor, 23 Nov; the ratchet RT1): a session restart orphaned the shared heavy lock twice (up to 64 min).
 * GUARD for scripts/dev/heavy-lock.sh: a lock whose holder PID is gone is REPORTED stale (loud line + log) and never
 * removed automatically (gate: auto-removal raced, and Windows children outlive a dead shell); a live holder's lock is
 * never reported or taken; release never removes another holder's lock; force-release needs the exact token.
 * Each case runs the real script in bash against a temporary lock file (MCSA_LOCK), the port check off.
 */
const SCRIPT = (process.env.HEAVY_LOCK_SH ?? 'scripts/dev/heavy-lock.sh').replace(/\\/g, '/');
const hasBash = spawnSync('bash', ['-c', 'echo ok'], { encoding: 'utf8' }).stdout?.trim() === 'ok';

function run(dir: string, body: string) {
  const lock = join(dir, 'heavy.lock').replace(/\\/g, '/');
  const r = spawnSync('bash', ['-c', `. "${SCRIPT}"; ${body}`], {
    encoding: 'utf8', env: { ...process.env, MCSA_LOCK: lock, MCSA_LOCK_LOG: lock + '.log', MCSA_LOCK_NETSTAT: 'true' }, timeout: 30_000
  });
  return { out: (r.stdout ?? '') + (r.stderr ?? ''), code: r.status, lock, log: lock + '.log' };
}

describe.skipIf(!hasBash)('heavy-lock.sh: stale locks (L636)', () => {
  it('a dead holder PID: reported STALE (once, and logged), but never removed: the waiter does not acquire', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    // a real PID that has exited: start a short process, wait for it, then write a lock naming it
    const r = run(dir, `sleep 0.1 & dead=$!; wait $dead; printf 'session X, 21:44 [tok-x] pid=%s start=1\\n' "$dead" > "$LOCKFILE"; lock_acquire "session T, test" 5; echo "rc=$?"`);
    expect(r.out).toMatch(/STALE LOCK \(holder pid gone; not removed automatically\): session X/);
    expect(r.out.match(/STALE LOCK/g)?.length).toBe(1); // once, not every poll
    expect(r.out).toMatch(/NOT ACQUIRED/);
    expect(r.out).toMatch(/rc=1/);
    expect(readFileSync(r.lock, 'utf8')).toMatch(/session X, 21:44 \[tok-x\]/); // untouched
    expect(readFileSync(r.log, 'utf8')).toMatch(/STALE lock seen by pid \d+ \(holder pid gone; NOT removed\): session X/);
  });

  it('force-release needs the exact token: a wrong token leaves it; the right one removes it and logs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `printf 'session X, 21:44 [tok-x] pid=1 start=1\\n' > "$LOCKFILE"; lock_force_release tok-; echo "a=$?"; lock_force_release tok-x; echo "b=$?"; test -e "$LOCKFILE" && echo LEFT || echo GONE; lock_acquire "session T, test" 0 && lock_release`);
    expect(r.out).toMatch(/token not in the lock[\s\S]*a=1/);
    expect(r.out).toMatch(/force-released tok-x[\s\S]*b=0[\s\S]*GONE[\s\S]*ACQUIRED/);
    expect(readFileSync(r.log, 'utf8')).toMatch(/FORCE-RELEASED by pid \d+ \(token tok-x\)/);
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
    const r = run(dir, `printf 'session Z, 21:44 [tok-z]\\n' > "$LOCKFILE"; lock_acquire "session T, test" 5; echo "rc=$?"`);
    expect(r.out).toMatch(/rc=1/);
    expect(readFileSync(r.lock, 'utf8')).toMatch(/session Z/);
    expect(r.out).not.toMatch(/STALE/); // L640 (gate): never judged stale, provably
    expect(existsSync(r.log)).toBe(false);
    expect(r.out.match(/NOTE: this lock has no pid=/g)?.length).toBe(1); // said once, plainly
  });

  it('a token mismatch: release never removes a lock held by another session, even one naming this shell PID', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `printf 'session W, 21:44 [tok-w] pid=%s start=1\\n' "$$" > "$LOCKFILE"; LOCK_TOKEN=tok-mine; lock_release; echo "rc=$?"`);
    expect(r.out).toMatch(/not ours, left alone: session W/);
    expect(r.out).toMatch(/rc=1/);
    expect(readFileSync(r.lock, 'utf8')).toMatch(/\[tok-w\]/);
  });

  it('acquire then release in one shell: the lock records pid and start, then is gone, and nothing is logged', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `lock_acquire "session T, test" 0 && cat "$LOCKFILE" && lock_release; test -e "$LOCKFILE" && echo LEFT || echo GONE`);
    expect(r.out).toMatch(/session T, test, .* \[tok-\d+-\d+-\d+\] pid=\d+ start=\d+/);
    expect(r.out).toMatch(/ACQUIRED[\s\S]*released[\s\S]*GONE/);
    expect(existsSync(r.log)).toBe(false);
  });
  it('L640: a dead holder whose test server still listens on 4173 is STILL reported, with the port named', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const fake = join(dir, 'netstat.sh').replace(/\\/g, '/');
    writeFileSync(fake, '#!/bin/sh\necho "  TCP    127.0.0.1:4173   0.0.0.0:0   LISTENING   1234"\n');
    const r = run(dir, `chmod +x "${fake}"; export MCSA_LOCK_NETSTAT="${fake}"; sleep 0.1 & dead=$!; wait $dead; printf 'session X, 21:44 [tok-x] pid=%s start=1\\n' "$dead" > "$LOCKFILE"; lock_acquire "session T, test" 0; echo "rc=$?"`);
    expect(r.out).toMatch(/STALE LOCK \(holder pid gone; not removed automatically\): session X.*Port 4173 is still listening/);
    expect(r.out).toMatch(/rc=1/);
    expect(readFileSync(r.log, 'utf8')).toMatch(/Port 4173 is still listening/);
  });
  it('L643: an empty lock file is reported once, plainly, and never as STALE', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `: > "$LOCKFILE"; lock_acquire "session T, test" 5; echo "rc=$?"`);
    expect(r.out.match(/NOTE: the lock file is empty/g)?.length).toBe(1);
    expect(r.out).not.toMatch(/STALE/);
    expect(r.out).toMatch(/rc=1/);
  });

  it('L643: a wrong-token force-release puts the lock back byte for byte (taken aside and checked, never removed)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `printf 'session Y, 21:44 [tok-y] pid=1 start=1\\n' > "$LOCKFILE"; cp "$LOCKFILE" "$LOCKFILE.before"; lock_force_release tok-other; echo "rc=$?"; cmp -s "$LOCKFILE" "$LOCKFILE.before" && echo SAME; ls "$LOCKFILE".rel.* 2>/dev/null | wc -l`);
    expect(r.out).toMatch(/token not in the lock[\s\S]*rc=1[\s\S]*SAME\s+0/);
  });
  it('L644: a wrong token never moves a live holder\'s lock (mv is never called)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hl-'));
    const r = run(dir, `sleep 20 & live=$!; printf 'session H, 21:44 [tok-H] pid=%s start=1\\n' "$live" > "$LOCKFILE"; cp "$LOCKFILE" "$LOCKFILE.before"; mv() { echo MV-CALLED; command mv "$@"; }; lock_force_release tok-Hx; echo "rc=$?"; kill $live; cmp -s "$LOCKFILE" "$LOCKFILE.before" && echo SAME`);
    expect(r.out).not.toMatch(/MV-CALLED/);
    expect(r.out).toMatch(/token not in the lock, left alone: session H[\s\S]*rc=1[\s\S]*SAME/);
  });
});
