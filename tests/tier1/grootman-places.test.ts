import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F382 (GM-41) — an admin gives one grootman fewer places: he keeps his men, gets no new one, and sees his number. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-places SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)("a grootman's places", () => {
  let id: typeof import('../../src/lib/server/identity'), x: typeof import('../../src/lib/server/grootman-match'), P: typeof import('../../src/lib/server/grootman-places'), rights: typeof import('../../src/lib/server/rights'), op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => { const handle = 'P_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error('signup failed'); return { id: r.accountId, handle }; };
  const pair = (m: Man, g: Man, status = 'active') => op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, status) VALUES ($1, $2, 'test', $3)`, [m.id, g.id, status]);
  let admin: Man; const me = () => ({ accountId: admin.id, role: 'admin' }), row = async (g: Man) => (await P.caseloads(me())).find((r) => r.grootman === g.handle);
  const freeFor = async (m: Man, g: Man) => (await x.waitingMen(me())).find((w) => w.handle === m.handle)?.free.find((f) => f.handle === g.handle);
  beforeAll(async () => {
    [id, x, P, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-match'), import('../../src/lib/server/grootman-places'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }); admin = await join(); return async () => { await op.end(); };
  });

  it('starts at the ceiling; fewer places stop a new man at once, in the list and on a page left open, and never take one away', async () => {
    const g = await join(), a = await join(), b = await join(); await pair(a, g); expect(await row(g)).toEqual({ grootman: g.handle, men: 1, asked: 0, places: P.CEILING, state: 'free' });
    await x.askForGrootman(b.id, null); const open = (await x.waitingMen(me())).find((w) => w.handle === b.handle)!; expect(await freeFor(b, g)).toMatchObject({ places: `1 of ${P.CEILING}` });
    expect(await P.setPlaces(me(), g.handle, 1)).toBe('ok'); expect(await row(g)).toMatchObject({ men: 1, places: 1, state: 'full' }); expect(await freeFor(b, g)).toBeUndefined();
    expect(await x.suggest(admin.id, open.askId, g.handle)).toBe(false); expect((await op.query(`SELECT 1 FROM operational.mentorship WHERE grootman_id = $1 AND status = 'active'`, [g.id])).rowCount).toBe(1); expect(await P.placesOf(g.id)).toBe(1);
    expect(await P.setPlaces(me(), g.handle, 2)).toBe('ok'); expect(await freeFor(b, g)).toMatchObject({ places: '1 of 2' }); expect(await x.suggest(admin.id, open.askId, g.handle)).toBe(true); expect(await row(g)).toMatchObject({ men: 1, asked: 1, state: 'full' });
  });
  it('refuses more than the ceiling, less than one, half a man, somebody who is no grootman, and the same number again', async () => {
    const g = await join(), m = await join(); await pair(m, g);
    for (const n of [0, -1, 1.5, P.CEILING + 1, NaN]) expect(await P.setPlaces(me(), g.handle, n), String(n)).toBe('bad_number');
    expect(await P.setPlaces(me(), m.handle, 1)).toBe('gone'); expect(await P.setPlaces(me(), g.handle, P.CEILING)).toBe('same'); expect(await P.placesOf(g.id)).toBe(P.CEILING);
    // a row that says more than the ceiling does not lift it
    await op.query('INSERT INTO operational.grootman_places (grootman_id, places) VALUES ($1, 9)', [g.id]); expect(await P.placesOf(g.id)).toBe(P.CEILING);
  });
  it('back at the ceiling nothing is kept; it is in his copy, without the name of the admin; and it goes with his account', async () => {
    const g = await join(); await pair(await join(), g); await P.setPlaces(me(), g.handle, 2); const copy = await rights.exportData(g.id); expect((copy as any).grootman.places).toMatchObject({ places: 2 }); expect(JSON.stringify((copy as any).grootman.places)).not.toContain(admin.id);
    await P.setPlaces(me(), g.handle, P.CEILING); expect((await op.query('SELECT 1 FROM operational.grootman_places WHERE grootman_id = $1', [g.id])).rowCount).toBe(0);
  });
  it('a man on a break has no room, and only an admin sees or sets any of it', async () => {
    const g = await join(); await pair(await join(), g); await op.query('INSERT INTO operational.grootman_breaks (grootman_id) VALUES ($1)', [g.id]); expect((await row(g))?.state).toBe('break');
    for (const role of ['member', 'moderator', 'expert']) { await expect(P.caseloads({ accountId: admin.id, role })).rejects.toThrow('forbidden'); await expect(P.setPlaces({ accountId: admin.id, role }, g.handle, 1)).rejects.toThrow('forbidden'); }
  });
});
