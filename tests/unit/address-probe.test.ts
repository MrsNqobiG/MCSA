import { describe, it, expect, vi } from 'vitest';

/** L930c: the write-free spoof probe — enrolled admins only; a keyed bucket, never the address. */
// env() reads $app/env/private once per module load; the getter hands each fresh load the secret a test set
const secret = vi.hoisted(() => ({ v: 'synthetic-test-secret-not-real-0123456789' }));
vi.mock('$app/env/private', () => ({ AGE_POLICY: '18_PLUS', get SESSION_SECRET() { return secret.v; } }));
const writes = vi.fn();
vi.mock('$lib/server/db', () => ({ getPool: () => { writes(); throw new Error('the probe must not touch a store'); } }));
const { snapshotAndReset } = await import('../../src/lib/server/metrics');
const { GET } = await import('../../src/routes/api/staff/address-probe/+server');
type Ev = Parameters<typeof GET>[0];
const session = (role: string, mfaEnrolled = true) => ({ id: 's', accountId: 'a', handle: 'h', role, expertStatus: 'none', mfaEnrolled });
const call = async (s: unknown, addr: () => string) => {
  const headers: Record<string, string>[] = [];
  const r = await GET({ locals: { session: s }, getClientAddress: addr, setHeaders: (h: Record<string, string>) => { headers.push(h); } } as unknown as Ev);
  return { status: r.status, body: await r.json(), headers };
};
const ip = (v: string) => () => v;

describe('GET /api/staff/address-probe (L930c)', () => {
  it('refuses anyone but an MFA-enrolled admin', async () => {
    expect((await call(null, ip('198.51.100.7'))).status).toBe(401);
    for (const role of ['member', 'expert', 'moderator']) expect((await call(session(role), ip('198.51.100.7'))).status, role).toBe(403);
    expect((await call(session('admin', false), ip('198.51.100.7'))).status).toBe(403);
  });
  it('same address, same bucket; another address, another bucket; never the address itself', async () => {
    const a1 = await call(session('admin'), ip('198.51.100.7'));
    const a2 = await call(session('admin'), ip('198.51.100.7'));
    const b = await call(session('admin'), ip('203.0.113.9'));
    expect(a1.status).toBe(200);
    expect(a1.body).toMatchObject({ ok: true, known: true });
    expect(a1.body.bucket).toMatch(/^[0-9a-f]{12}$/);
    expect(a2.body.bucket).toBe(a1.body.bucket);
    expect(b.body.bucket).not.toBe(a1.body.bucket);
    expect(JSON.stringify([a1.body, b.body])).not.toMatch(/198\.51|203\.0/);
  });
  it('a missing header or a non-IP value answers known: false with no bucket, writes nothing and counts nothing', async () => {
    snapshotAndReset();
    const r = await call(session('admin'), () => { throw new Error('absent'); });
    const g = await call(session('admin'), () => 'forged-value');
    expect(r.body).toEqual({ ok: true, known: false, bucket: null });
    expect(g.body).toEqual({ ok: true, known: false, bucket: null });
    expect(writes).not.toHaveBeenCalled();
    expect(snapshotAndReset().failOpen.client_address_unknown).toBe(0);
  });
  it('every answer, allowed or refused, is no-store', async () => {
    for (const s of [null, session('member'), session('admin')]) {
      const r = await call(s, ip('198.51.100.7'));
      expect(r.headers, String(r.status)).toContainEqual({ 'cache-control': 'no-store' });
    }
  });
  it('L930d/e: the bucket key comes from SESSION_SECRET (via env()): a fresh process with the same secret gives the same bucket, another secret another', async () => {
    const before = secret.v;
    const load = async (value: string) => {
      secret.v = value;
      vi.resetModules();
      const G = (await import('../../src/routes/api/staff/address-probe/+server')).GET;
      return (await (await G({ locals: { session: session('admin') }, getClientAddress: ip('198.51.100.7'), setHeaders: () => {} } as unknown as Ev)).json()).bucket;
    };
    try {
      const a = await load('synthetic-secret-one-not-real-0123456789');
      const b = await load('synthetic-secret-one-not-real-0123456789');
      const c = await load('synthetic-secret-two-not-real-0123456789');
      expect(a).toBe(b);
      expect(c).not.toBe(a);
    } finally {
      secret.v = before;
      vi.resetModules();
    }
  });
});
