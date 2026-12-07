import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * L926 (backend audit gap 2): /api/health/ready is a real readiness check — every configured store must answer
 * `SELECT 1` within the budget, or the answer is 503 — while /api/health stays liveness (always 200, fail-open).
 */
type Behaviour = 'ok' | 'reject' | 'hang' | 'wrong';
let behaviour: Record<string, Behaviour> = {};
let configured: string[] = [];

vi.mock('$lib/server/db', () => ({
  storeConfigured: (s: string) => configured.includes(s),
  getPool: (s: string) => ({
    query: () => {
      const b = behaviour[s] ?? 'ok';
      if (b === 'reject') return Promise.reject(new Error('connection refused at 10.0.0.1'));
      if (b === 'hang') return new Promise(() => {});
      return Promise.resolve({ rows: [{ ok: b === 'ok' ? 1 : 0 }] });
    }
  })
}));

const call = async () => {
  const { GET } = await import('../../src/routes/api/health/ready/+server');
  const res = await (GET as unknown as () => Promise<Response>)();
  return { status: res.status, body: await res.json(), cache: res.headers.get('cache-control') };
};

describe('/api/health/ready (L926)', () => {
  beforeEach(() => { behaviour = {}; configured = ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor']; });

  it('200 when every configured store answers', async () => {
    const r = await call();
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ready: true, stores: { operational: true, clinical: true, analytics: true, audit: true, channel: true, monitor: true } });
    expect(r.cache).toBe('no-store');
  });

  it('503 when one store refuses, names it with a boolean only (no error text)', async () => {
    behaviour.clinical = 'reject';
    const r = await call();
    expect(r.status).toBe(503);
    expect(r.body.stores.clinical).toBe(false);
    expect(r.body.stores.operational).toBe(true);
    expect(JSON.stringify(r.body)).not.toMatch(/refused|10\.0\.0\.1/);
  });

  it('a store that hangs counts as down after the budget, not after the query timeout', async () => {
    behaviour.audit = 'hang';
    const t0 = Date.now();
    const r = await call();
    expect(Date.now() - t0).toBeLessThan(2500);
    expect(r.status).toBe(503);
    expect(r.body.stores.audit).toBe(false);
  });

  it('a wrong answer is not an answer; nothing configured is not ready', async () => {
    behaviour.channel = 'wrong';
    expect((await call()).status).toBe(503);
    configured = [];
    expect(await call()).toMatchObject({ status: 503, body: { ready: false, stores: {} } });
  });

  it('the readiness path is never shed (it sits under /api/health)', async () => {
    const { NEVER_SHED } = await import('../../src/lib/server/load-shed.js');
    expect(NEVER_SHED.some((p: string) => '/api/health/ready'.startsWith(p))).toBe(true);
  });
});
