import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ROLE_TIMEOUTS, ROLE_OVERRIDES } from '../../tools/role-timeouts.mjs';

/**
 * L925c / L927c (gate), with the REAL db.ts and ratelimit.ts (a pg.Pool connects only when used, so no database):
 *  - a role's statement_timeout override is not undercut by its pool's client-side query_timeout (a dead override:
 *    the monitor's 60 s chain check was cut at 8 s by the pool); the other pools keep their tighter 8 s cut;
 *  - after shutdown no pool is built again: getPool and probePool refuse, the rate limiter counts alone.
 */
const ROLE_OF = { operational: 'mcsa_op_role', clinical: 'mcsa_cl_role', analytics: 'mcsa_an_role', audit: 'mcsa_au_role', channel: 'mcsa_ch_role', monitor: 'mcsa_mon_role' } as const;
const ms = (v: string) => (v.endsWith('ms') ? parseInt(v, 10) : parseInt(v, 10) * 1000);

beforeEach(() => {
  vi.resetModules();
  const env: Record<string, string> = { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'unit-test-session-secret-32-chars-min-x' };
  for (const st of Object.keys(ROLE_OF)) env[`PG_URL_${st.toUpperCase()}`] = `postgres://u:p@127.0.0.1:1/never_${st}`;
  vi.doMock('$app/env/private', () => env); // L916: Kit 3's module, as tests/unit/clinical-gate-env.test.ts does
});

describe('pool timeouts and pools after shutdown (L925c, L927c)', () => {
  it("a role override of statement_timeout is honoured by its pool (the others keep their tighter client cut on purpose)", async () => {
    const db = await import('../../src/lib/server/db');
    const overrides = ROLE_OVERRIDES as Record<string, Record<string, string>>;
    for (const [store, role] of Object.entries(ROLE_OF)) {
      const pool = db.getPool(store as keyof typeof ROLE_OF) as unknown as { options: { query_timeout: number } };
      expect(db.queryTimeoutFor(store as keyof typeof ROLE_OF), store).toBe(pool.options.query_timeout);
      if (overrides[role]?.statement_timeout) {
        expect(pool.options.query_timeout, `${store}: its role's ${overrides[role].statement_timeout} must not be cut early`).toBeGreaterThan(ms(overrides[role].statement_timeout));
      } else {
        expect(pool.options.query_timeout, `${store}: the client gives up first, so the crisis path fails over fast`).toBeLessThanOrEqual(ms(ROLE_TIMEOUTS.statement_timeout));
      }
    }
    expect(Object.keys(overrides), 'the override this guards exists').toContain('mcsa_mon_role');
    await db.endPools();
  });

  it('after endPools, getPool and probePool refuse instead of building a pool nothing would close', async () => {
    const db = await import('../../src/lib/server/db');
    db.getPool('clinical');
    db.probePool('clinical', 500);
    await db.endPools();
    expect(() => db.getPool('clinical')).toThrow(/shutting down/);
    expect(() => db.getPool('audit'), 'a store never opened before shutdown too').toThrow(/shutting down/);
    expect(() => db.probePool('operational', 500)).toThrow(/shutting down/);
  });

  it('after endLimiterPools, the rate limiter counts alone and builds no pool', async () => {
    const rl = await import('../../src/lib/server/ratelimit');
    await rl.endLimiterPools();
    const before = rl._queriesIssued();
    await rl.count('k-after-shutdown', 60_000);
    expect(rl._poolStats().auth, 'no pool rebuilt').toBeNull();
    expect(rl._queriesIssued()).toBe(before);
  });

  it('L928c: the health status counts on the monitor pool are cut at 2 s, not at the pool\'s 65 s (a probe must not hold the tick\'s clients)', async () => {
    const db = await import('../../src/lib/server/db');
    const pool = db.getPool('monitor') as unknown as { query: (q: unknown) => Promise<unknown> };
    const seen: unknown[] = [];
    pool.query = async (q: unknown) => { seen.push(q); return { rows: [{ n: 0, oldest: null }] }; };
    const mon = await import('../../src/lib/server/monitor');
    await mon.monitorStatus();
    expect(seen.length).toBe(2);
    for (const q of seen) expect((q as { query_timeout?: number }).query_timeout).toBe(mon.STATUS_QUERY_TIMEOUT_MS);
    expect(mon.STATUS_QUERY_TIMEOUT_MS).toBeLessThanOrEqual(2_000);
    await db.endPools();
  });
});
