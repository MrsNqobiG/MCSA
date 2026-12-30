import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { letters, madeUpCrew } from '../e2e/made-up';

/** F399 (N75, SP-05). Real database. A man is counted in the huddle total only if he read, before he typed the code, that huddles are counted; and the total can't point at one man. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 sponsor huddles SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a sponsor reads how many came to a huddle', () => {
  let R: typeof import('../../src/lib/server/sponsor-report'), C: typeof import('../../src/lib/server/sponsor-codes'), db: pg.Client, q: string, day: string, admin: string; const tag = letters(), crews: string[] = [];
  const one = async (role = 'member'): Promise<string> => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [`sh_${tag}_${letters()}`, role])).rows[0].id;
  const crew = async (): Promise<string> => { const id = await madeUpCrew(db); crews.push(id); return id; };
  const came = (c: string, man: string, on: string) => db.query(`INSERT INTO operational.crew_huddle_presence (crew_id, day, account_id, first_at, last_at) VALUES ($1, $3::date, $2, $3::date + interval '18 hours', $3::date + interval '19 hours')`, [c, man, on]);
  const sponsor = async (men: number, told: number, joined = day) => {
    const id = (await db.query('INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left, created_by) VALUES ($1, 6, 100, $2) RETURNING id', [`Made-up sh ${tag} ${letters()}`, admin])).rows[0].id as string, who: string[] = [];
    for (let i = 0; i < men; i++) { const m = await one(); who.push(m); await db.query('INSERT INTO operational.sponsor_members (account_id, sponsor_id, captured_at, told) VALUES ($1, $2, $3::date, $4)', [m, id, joined, told]); }
    return { id, who };
  };
  beforeAll(async () => {
    R = await import('../../src/lib/server/sponsor-report'); C = await import('../../src/lib/server/sponsor-codes'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); admin = await one('admin');
    q = (await import('../../src/lib/server/transparency')).quarters()[0]; day = `${q.slice(0, 4)}-${String(Number(q.slice(6)) * 3 - 1).padStart(2, '0')}-10`;
    return async () => { await db.query('DELETE FROM operational.sponsors WHERE name LIKE $1', [`Made-up sh ${tag}%`]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`sh_${tag}_%`]); await db.query('DELETE FROM operational.crews WHERE id = ANY($1)', [crews]); await db.end(); };
  });
  const seen = async (id: string) => (await R.draft({ accountId: admin, role: 'admin' }, id, q))!.huddles;

  it('the check: ten who came, ten who were told and did not, and never as many as joined', () => {
    for (let men = 0; men < 50; men += 1) for (let told = 0; told <= men; told += 3) for (let h = 0; h <= told; h++) {
      const x = R.safeTotals(men, 0, told, h); if (x.huddles === null) continue;
      expect(h).toBeGreaterThanOrEqual(10); expect(told - h).toBeGreaterThanOrEqual(10); expect(x.huddles).toBeLessThan(x.joined!); expect(x.huddles % 10).toBe(0);
    }
    expect(R.safeTotals(25, 0, 25, 12).huddles).toBe(10); expect(R.safeTotals(25, 0, 19, 12).huddles, 'seven who were told did not come').toBeNull();
  });
  it('men who read only the first words are never in it, whoever came', async () => {
    const c = await crew(), old = await sponsor(24, 1), now = await sponsor(24, 2);
    for (const m of [...old.who.slice(0, 12), ...now.who.slice(0, 12)]) await came(c, m, day);
    expect(await seen(old.id)).toBeNull(); expect(await seen(now.id)).toBe(10);
  });
  it('only a huddle in those months, after he joined; two huddles are one man', async () => {
    const c = await crew(), two = await crew(), s = await sponsor(24, 2);
    for (const m of s.who.slice(0, 9)) { await came(c, m, day); await came(two, m, day); } expect(await seen(s.id), 'nine men, eighteen huddles').toBeNull();
    await came(c, s.who[9], '2020-02-10'); expect(await seen(s.id), 'another year').toBeNull(); await came(c, s.who[10], day); expect(await seen(s.id)).toBe(10);
    await db.query('UPDATE operational.sponsor_members SET captured_at = $2::date + interval \'5 days\' WHERE account_id = $1', [s.who[0], day]); expect(await seen(s.id), 'he came before he joined').toBeNull();
  });
  it('what he read is kept with his code, and in his own data file; the database refuses an unchecked number', async () => {
    const id = (await sponsor(0, 2)).id; await db.query(`UPDATE operational.sponsors SET starts_on = current_date - 1, ends_on = current_date + 9 WHERE id = $1`, [id]); const k = await C.issueCode(admin, id, 5); if (!k.ok) throw new Error(k.reason);
    const [a, b] = [await one(), await one()]; expect(await C.enterCode(a, k.code)).toMatchObject({ ok: true, mine: { told: 1 } }); expect(await C.enterCode(b, k.code, 2)).toMatchObject({ ok: true, mine: { told: 2 } });
    expect(await C.enterCode(a, k.code, 2), 'the same code again does not change what he was told').toMatchObject({ ok: true, mine: { told: 1 } }); expect(await C.sponsorExport(b)).toMatchObject({ countedInHuddleTotals: true }); expect(await C.sponsorExport(a)).toMatchObject({ countedInHuddleTotals: false });
    for (const n of [9, 12, 20]) await expect(db.query('INSERT INTO operational.sponsor_reports (sponsor_id, quarter, joined, huddles) VALUES ($1, $2, 20, $3)', [id, q, n])).rejects.toThrow(/check constraint/);
  });
});
