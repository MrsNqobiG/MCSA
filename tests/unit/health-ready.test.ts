import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * L926 (backend audit gap 2): /api/health/ready is a real readiness check — every configured store must answer
 * `SELECT 1` within the budget, or the answer is 503 — while /api/health stays liveness (always 200, fail-open).
 */
type Behaviour = 'ok' | 'reject' | 'hang' | 'wrong';
let behaviour: Record<string, Behaviour> = {};
let configured: string[] = [];
let probeQueries = 0;
let appPoolUsed = 0;

vi.mock('$lib/server/db', () => ({
  storeConfigured: (s: string) => configured.includes(s),
  // L926b: the app pools must never be used by the probe
  getPool: () => { appPoolUsed++; throw new Error('the readiness probe used an app pool'); },
  probePool: (s: string) => ({
    query: () => {
      probeQueries++;
      const b = behaviour[s] ?? 'ok';
      if (b === 'reject') return Promise.reject(new Error('connection refused at 10.0.0.1'));
      if (b === 'hang') return new Promise(() => {});
      return Promise.resolve({ rows: [{ ok: b === 'ok' ? 1 : 0 }] });
    }
  })
}));

const call = async (fresh = true) => {
  const mod = await import('../../src/routes/api/health/ready/+server');
  if (fresh) mod._resetReady();
  const { GET } = mod;
  const res = await (GET as unknown as () => Promise<Response>)();
  return { status: res.status, body: await res.json(), cache: res.headers.get('cache-control') };
};

describe('/api/health/ready (L926)', () => {
  beforeEach(() => { behaviour = {}; probeQueries = 0; appPoolUsed = 0; configured = ['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor']; });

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

  it('the readiness path is never shed: the real load-shed decision, under maximum lag', async () => {
    const { decide, loadShedConfig } = await import('../../src/lib/server/load-shed.js');
    const cfg = loadShedConfig((await import('../../config/load-shed.v0.json')).default);
    expect(decide('/api/health/ready', 'GET', 60_000, cfg)).toBeNull();
    expect(decide('/api/rooms', 'GET', 60_000, cfg), 'the same lag does shed an ordinary path').not.toBeNull();
  });

  // L926b (gate): unauthenticated and never shed, so a flood must not become a flood of store queries
  it('a flood of 200 callers with a hanging store: one probe query per store, the app pools untouched', async () => {
    behaviour.clinical = 'hang';
    const mod = await import('../../src/routes/api/health/ready/+server');
    mod._resetReady();
    const res = await Promise.all(Array.from({ length: 200 }, () => (mod.GET as unknown as () => Promise<Response>)()));
    expect(res.every((r) => r.status === 503)).toBe(true);
    expect(probeQueries).toBe(configured.length);
    expect(appPoolUsed).toBe(0);
    // and for the next 2 s the answer is reused, not asked again
    await call(false);
    expect(probeQueries).toBe(configured.length);
  });
});

// L926b (gate): the readiness endpoint's own promise — liveness answers 200 with every store down
describe('/api/health stays liveness (fail-open)', () => {
  it('200 with ok:true when every store rejects', async () => {
    vi.doMock('$lib/server/monitor', () => ({ monitorStatus: () => Promise.reject(new Error('down')) }));
    vi.resetModules();
    const { GET } = await import('../../src/routes/api/health/+server');
    behaviour = { operational: 'reject', clinical: 'reject', analytics: 'reject', audit: 'reject', channel: 'reject', monitor: 'reject' };
    const res = await (GET as unknown as () => Promise<Response>)();
    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
  });
});
