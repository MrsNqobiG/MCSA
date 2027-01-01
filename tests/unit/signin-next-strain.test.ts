import { afterEach, describe, expect, it, vi } from 'vitest';
import cfg from '../../config/load-shed.v0.json';

/**
 * L832 — operator, 21 Dec 2026, asked where moderators should land after signing in when the server is overloaded: "Send to
 * review queue". The recorded reading: moderators and admins go to /review while their own desk would be turned away. The real
 * route, with the measured delay set by hand; only the database question (is his deletion planned?) is stood in for.
 */
const planned = vi.hoisted(() => ({ on: null as string | null }));
vi.mock('../../src/lib/server/rights', () => ({ deletesOn: async () => planned.on }));
import { setLagGauge } from '../../src/lib/server/metrics';
import { GET } from '../../src/routes/signin/next/+server';

const LIMIT = cfg.tiers.at(-1)!.aboveLagMs;
const land = async (role: string, lag: number, expertStatus = 'none') => {
  setLagGauge(() => ({ eventLoopLagMs: lag, maxLagMs: lag }));
  try { await GET({ locals: { session: { accountId: 'a', handle: 'Any_man', role, expertStatus } }, cookies: { set() {} }, url: new URL('http://x/signin/next') } as never); } catch (e) { return (e as { location?: string }).location ?? String(e); }
  return 'no redirect';
};
afterEach(() => { planned.on = null; setLagGauge(() => ({ eventLoopLagMs: 0, maxLagMs: 0 })); });

describe('where he lands after signing in (L832)', () => {
  it('on a normal day everyone goes to his own place', async () => {
    for (const lag of [0, LIMIT]) {
      expect(await land('moderator', lag)).toBe('/moderate');
      expect(await land('admin', lag)).toBe('/admin');
    }
  });
  it('overloaded: moderators and admins land on the review queue, which is never turned away', async () => {
    expect(await land('moderator', LIMIT + 1)).toBe('/review');
    expect(await land('admin', LIMIT + 1)).toBe('/review');
  });
  it('overloaded: members and professionals go where they always go', async () => {
    expect(await land('member', LIMIT + 1)).toBe('/?screen=home');
    expect(await land('expert', LIMIT + 1, 'verified')).toBe('/expert');
  });
  it('a planned deletion still comes first', async () => {
    planned.on = '2027-01-20';
    expect(await land('moderator', LIMIT + 1)).toBe('/settings/keep-account');
  });
});
