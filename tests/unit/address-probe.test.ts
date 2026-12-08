import { describe, it, expect, vi } from 'vitest';

/** L930c: the write-free spoof probe — enrolled admins only; a keyed bucket, never the address. */
const writes = vi.fn();
vi.mock('$lib/server/db', () => ({ getPool: () => { writes(); throw new Error('the probe must not touch a store'); } }));
const { GET } = await import('../../src/routes/api/staff/address-probe/+server');
type Ev = Parameters<typeof GET>[0];
const session = (role: string, mfaEnrolled = true) => ({ id: 's', accountId: 'a', handle: 'h', role, expertStatus: 'none', mfaEnrolled });
const call = async (s: unknown, addr: () => string) => {
  const r = await GET({ locals: { session: s }, getClientAddress: addr, setHeaders: () => {} } as unknown as Ev);
  return { status: r.status, body: await r.json() };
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
  it('a missing header answers known: false with no bucket, and writes nothing', async () => {
    const r = await call(session('admin'), () => { throw new Error('absent'); });
    expect(r.body).toEqual({ ok: true, known: false, bucket: null });
    expect(writes).not.toHaveBeenCalled();
  });
});
