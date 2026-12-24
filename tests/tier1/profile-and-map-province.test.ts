import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * F104 — two different choices, two columns. The province a man shows on his profile (F23, N14) and the province he gives
 * for the Majita map count (main, 0055) were both called profiles.province when main was merged in. Saying no to the map
 * erases the map's province (that is its rule); it must never take the province off his profile, and choosing a province
 * for his profile must never put him on the map or change where he is counted. Real database.
 */
const HAVE_DB = ['OPERATIONAL', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 profile-and-map-province SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('his profile province and his map province are kept apart', () => {
  let id: typeof import('../../src/lib/server/identity');
  let map: typeof import('../../src/lib/server/majita-map');
  let details: typeof import('../../src/lib/server/profile-details');
  let rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;
  beforeAll(async () => {
    [id, map, details, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/majita-map'), import('../../src/lib/server/profile-details'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  });
  afterAll(async () => { await op.end(); });
  const man = async () => {
    const r = await id.signUp({ handle: 'P_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r.accountId;
  };
  const row = async (a: string) => (await op.query('SELECT shown_province, province FROM operational.profiles WHERE account_id = $1', [a])).rows[0];

  it('a no to the map erases the map province only; his profile still shows his', async () => {
    const a = await man();
    await details.saveDetails(a, { province: 'Limpopo', languages: [] });
    await map.setMap(a, { on: true, province: 'Gauteng' });
    expect(await row(a)).toEqual({ shown_province: 'Limpopo', province: 'Gauteng' });
    await map.setMap(a, { on: false });
    expect(await row(a)).toEqual({ shown_province: 'Limpopo', province: null });
    expect((await details.detailsOf(a)).province).toBe('Limpopo');
  });

  it('a province on his profile does not put him on the map, and changing it does not move where he is counted', async () => {
    const a = await man();
    await details.saveDetails(a, { province: 'Free State', languages: [] });
    expect(await map.mapSetting(a)).toEqual({ on: false, province: null });
    await map.setMap(a, { on: true, province: 'Western Cape' });
    await details.saveDetails(a, { province: null, languages: [] }); // he takes it off his profile
    expect(await map.mapSetting(a)).toEqual({ on: true, province: 'Western Cape' });
    expect((await details.detailsOf(a)).province).toBeNull();
  });

  it('his download names both, each for what it is', async () => {
    const a = await man();
    await details.saveDetails(a, { province: 'Northern Cape', languages: [] });
    await map.setMap(a, { on: true, province: 'North West' });
    const x = JSON.parse(JSON.stringify(await rights.exportData(a)));
    expect(x.profile.provinceOnProfile).toBe('Northern Cape');
    expect(x.profile.provinceForTheMap).toBe('North West');
  });
});
