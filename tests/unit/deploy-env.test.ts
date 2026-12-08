import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';

/** L930b: deploy-env --render takes the host and database only; it never asks for, nor prints, an owner credential. */
const run = (args: string[]) => new Promise<{ code: number; out: string; err: string }>((resolve) => {
  execFile(process.execPath, ['tools/deploy-env.mjs', ...args], { timeout: 15_000 }, (e, so, se) =>
    resolve({ code: e ? (typeof e.code === 'number' ? e.code : -1) : 0, out: so, err: se }));
});

describe('tools/deploy-env.mjs (L930b)', () => {
  it('--render with host and database prints the store URLs and secrets, no owner URL, no AGE_POLICY', async () => {
    const r = await run(['--render', 'db.internal', 'mcsa']);
    expect(r.code, r.err).toBe(0);
    for (const k of ['SESSION_SECRET', 'CLINICAL_FIELD_KEY', 'PG_URL_OPERATIONAL', 'PG_URL_CLINICAL', 'PG_URL_ANALYTICS', 'PG_URL_AUDIT', 'PG_URL_CHANNEL', 'PG_URL_MONITOR']) expect(r.out).toMatch(new RegExp(`^${k}=`, 'm'));
    expect(r.out).not.toMatch(/PG_URL_OWNER|AGE_POLICY=/);
    expect(r.out.match(/@db\.internal:5432\/mcsa\?sslmode=require/g)?.length).toBe(6);
  });
  it('--render refuses an owner credential, a missing database, or an unknown flag', async () => {
    for (const a of [['--render', 'h', 'd', 'owner', 'pass'], ['--render', 'h'], ['--render', '--verbose', 'h', 'd'], ['--fly', 'h', 'd', 'u', 'p'], ['--render', 'h', '-x'], ['h', 'd', '--render', 'x'], ['h', '-d', 'u', 'p']]) {
      const r = await run(a);
      expect(r.code, a.join(' ')).toBe(2);
      expect(r.out).toBe('');
    }
  });
  it('the Fly form still needs all four and prints the owner URL inside one command', async () => {
    const r = await run(['h', 'd', 'owner', 'pass']);
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/^fly secrets set /m);
    expect(r.out).toContain("PG_URL_OWNER='postgres://owner:pass@h:5432/d?sslmode=require'");
    expect((await run(['h', 'd', 'owner'])).code).toBe(2);
  });
  it('L930c: an owner user or password that starts with "-" is a value, not a flag', async () => {
    const r = await run(['h', 'd', '-owner', '-abc_9']);
    expect(r.code, r.err).toBe(0);
    expect(r.out).toContain("PG_URL_OWNER='postgres://-owner:-abc_9@h:5432/d?sslmode=require'");
  });
});
