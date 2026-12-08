import { describe, it, expect, vi } from 'vitest';

/** L930c: the write-free spoof probe — enrolled admins only; a keyed bucket, never the address. */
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
  it('L930d: the bucket key comes from SESSION_SECRET, so a fresh process gives the same bucket', async () => {
    process.env.SESSION_SECRET = 'synthetic-test-secret-not-real';
    try {
      vi.resetModules();
      const a = (await import('../../src/routes/api/staff/address-probe/+server')).GET;
      vi.resetModules();
      const b = (await import('../../src/routes/api/staff/address-probe/+server')).GET;
      const ask = async (G: typeof GET) => (await (await G({ locals: { session: session('admin') }, getClientAddress: ip('198.51.100.7'), setHeaders: () => {} } as unknown as Ev)).json()).bucket;
      expect(await ask(a)).toBe(await ask(b));
    } finally {
      delete process.env.SESSION_SECRET;
    }
  });
});
