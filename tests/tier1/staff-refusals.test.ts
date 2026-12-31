import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

/**
 * L822 on the real log: what a refusal leaves behind, what the security console makes of it, and that a dead log store
 * changes nothing about who gets in. Synthetic accounts only.
 */
const HAVE_DB = Boolean(process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 staff-refusals SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('refusals at the staff areas, on the real log (Tier 1)', () => {
  let owner: pg.Pool;
  beforeAll(() => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); });
  afterAll(async () => { vi.restoreAllMocks(); await owner.end(); });
  const event = (accountId: string, role: string, expertStatus = 'none') => ({
    route: { id: '/admin/decrypt' }, url: new URL('http://x/admin/decrypt?secret=typed'), isDataRequest: false, request: new Request('http://x/'),
    locals: { session: { id: 's', accountId, handle: 'h', role, expertStatus, mfaEnrolled: true } }, getClientAddress: () => '10.0.0.1'
  }) as never;
  const rows = async (actor: string) => (await owner.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 ORDER BY id`, [actor])).rows as { event_type: string; meta: Record<string, unknown> }[];

  it('a member: 30 entries, then one that says the rest are counted; the console shows him, with no id and nothing he typed', async () => {
    const { staffGate } = await import('../../src/lib/server/staff-gate');
    const { staffRef } = await import('../../src/lib/server/security/ref');
    const { securityOverview } = await import('../../src/lib/server/security/console');
    const man = randomUUID();
    for (let i = 0; i < 40; i++) expect(staffGate(event(man, 'member'))?.status).toBe(403);
    await vi.waitFor(async () => expect(await rows(man)).toHaveLength(31), { timeout: 10_000 });
    const got = await rows(man);
    expect(got[0]).toEqual({ event_type: 'staff.area_refused', meta: { route: '/admin/decrypt', method: 'GET' } });
    expect(got[30]).toMatchObject({ event_type: 'staff.refusals_counting', meta: { limit: 30 } });
    const seen = await securityOverview(Date.now() + 300_000); // the five minutes holding the tries have closed
    expect(seen.s1.some((f) => f.key === staffRef(man) && f.kind === 'staff_refused')).toBe(true);
    expect(seen.timeline.filter((l) => l.what.includes(staffRef(man))).length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(seen)).not.toContain(man);
    expect(JSON.stringify(got)).not.toContain('typed');
  });

  it('with the log store down: the admin still gets in, a member is still refused, and nothing goes into the crisis path\'s waiting file', async () => {
    const { staffGate } = await import('../../src/lib/server/staff-gate');
    const { getPool } = await import('../../src/lib/server/db');
    const { queueStats } = await import('../../src/lib/server/audit-queue');
    const before = queueStats().depth;
    const spy = vi.spyOn(getPool('audit'), 'query').mockRejectedValue(new Error('down') as never);
    try {
      const man = randomUUID();
      expect(staffGate(event(man, 'member'))?.status).toBe(403);
      expect(staffGate(event(randomUUID(), 'admin'))).toBeNull();
      await vi.waitFor(() => expect(spy).toHaveBeenCalled());
      expect(await rows(man)).toEqual([]);
      expect(queueStats().depth).toBe(before);
    } finally { spy.mockRestore(); }
  });
});
