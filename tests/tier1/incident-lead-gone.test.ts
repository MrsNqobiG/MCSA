import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F460 (N63, MD-25) — an open incident never says somebody leads or mends it whose admin role has ended. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 incident-lead-gone SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('an incident whose lead is not an admin any more (Tier 1)', () => {
  let I: typeof import('../../src/lib/server/incidents'), rr: typeof import('../../src/lib/server/role-removal'), db: pg.Client;
  const admin = async () => { const handle = 'il_' + randomBytes(4).toString('hex'); return { handle, role: 'admin', accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'admin', 'x') RETURNING id`, [handle])).rows[0].id as string }; };
  beforeAll(async () => {
    [I, rr] = await Promise.all([import('../../src/lib/server/incidents'), import('../../src/lib/server/role-removal')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.end(); };
  });
  const start = async (a: Awaited<ReturnType<typeof admin>>, title: string) => { const r = await I.openIncident(a, title, new Date(Date.now() - 60_000)); if (!r.ok) throw new Error(r.reason); return r.id; };

  it('open: his name goes, in the list too, and another admin can be given it; closed: it keeps who led it', async () => {
    const [gone, stays] = [await admin(), await admin()], open = await start(gone, 'synthetic open'), closed = await start(gone, 'synthetic closed');
    expect(await I.giveRole(gone, open, 'ops', gone.handle)).toBe('ok'); expect(await I.sayData(gone, closed, false)).toBe('ok'); expect(await I.closeIncident(gone, closed, 'tests/x.test.ts')).toBe('ok');
    expect((await I.incident(stays, open))!.it).toMatchObject({ lead: gone.handle, ops: gone.handle });
    expect(await rr.takeRoleAway(stays, gone.accountId, 'admin', 'synthetic')).toEqual({ ok: true });
    const now = (await I.incident(stays, open))!; expect(now.it).toMatchObject({ lead: null, ops: null, by: gone.handle }); // he did open it
    expect((await I.incidents(stays)).find((i) => i.id === open)).toMatchObject({ lead: null });
    expect((await I.incident(stays, closed))!.it.lead).toBe(gone.handle);
    expect(await I.giveRole(stays, open, 'lead', stays.handle)).toBe('ok'); expect((await I.incident(stays, open))!.it.lead).toBe(stays.handle);
    // nothing of this test stays open for the admin page's count
    await I.sayData(stays, open, false); expect(await I.closeIncident(stays, open, 'tests/x.test.ts')).toBe('ok');
  });
});
