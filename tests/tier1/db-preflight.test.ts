import { describe, it, expect } from 'vitest';
import { execFile } from 'node:child_process';

/** L930: the Render pre-deploy check, against the real local database (it only reads; it creates and changes nothing). */
const OWNER = process.env.PG_URL_OWNER;
const OP = process.env.PG_URL_OPERATIONAL;
if (!OWNER || !OP) console.error('TIER-1 db-preflight SKIPPED: database not configured. Not closable on a skip.');
// L930c: in CI the database is always configured, so a missing one there is a broken job, not a skip
if ((!OWNER || !OP) && process.env.CI === 'true') throw new Error('TIER-1 db-preflight: CI=true but PG_URL_OWNER/PG_URL_OPERATIONAL are not set');
const run = (env: Record<string, string | undefined>) => new Promise<{ code: number; out: string }>((resolve) => {
  execFile(process.execPath, ['tools/db-preflight.mjs'], { env: { ...process.env, MCSA_ALLOW_PLAINTEXT_DB: undefined, ...env }, timeout: 30_000 }, (err, so, se) =>
    resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, out: so + se }));
});

describe.skipIf(!OWNER || !OP)('db-preflight (L930)', () => {
  it('an unencrypted owner connection stops the deploy unless plaintext is allowed on purpose', async () => {
    const u = new URL(OWNER!); u.searchParams.set('sslmode', 'disable'); // L930b: forced plaintext, so this never passes vacuously
    const plain = await run({ PG_URL_OWNER: u.toString() });
    expect(plain.out).toContain('encrypted: false');
    expect(plain.code).toBe(1);
    expect(plain.out).toContain('STOP — the owner connection is not encrypted');
    const allowed = await run({ PG_URL_OWNER: u.toString(), MCSA_ALLOW_PLAINTEXT_DB: '1' });
    expect(allowed.code, allowed.out).toBe(0);
    expect(allowed.out).toContain('db-preflight: ok');
  });

  it('a wrong password prints the error code, never the user or the password', async () => {
    const u = new URL(OWNER!); u.password = 'wr0ng-Pass-xyz'; u.searchParams.set('sslmode', 'disable');
    const r = await run({ PG_URL_OWNER: u.toString() });
    expect(r.code).toBe(1);
    expect(r.out).toContain('db-preflight: STOP — could not check');
    expect(r.out).not.toContain('wr0ng-Pass-xyz');
    expect(r.out).not.toContain(decodeURIComponent(u.username));
  });

  it('a user that cannot create roles stops the deploy before any migration runs', async () => {
    const r = await run({ PG_URL_OWNER: OP, MCSA_ALLOW_PLAINTEXT_DB: '1' });
    expect(r.code).toBe(1);
    expect(r.out).toContain('STOP — the owner cannot create roles');
  });

  it('prints no credentials, even when it cannot connect', async () => {
    const r = await run({ PG_URL_OWNER: 'postgres://someone:s3cret-pass@127.0.0.1:1/x' });
    expect(r.code).toBe(1);
    expect(r.out).not.toContain('s3cret-pass');
    expect(r.out).not.toContain('someone');
  });

  it('L930c: with no PG_URL_OWNER it stops before connecting to anything', async () => {
    const r = await run({ PG_URL_OWNER: '' });
    expect(r.code).toBe(1);
    expect(r.out).toContain('db-preflight: PG_URL_OWNER not set');
  });
});
