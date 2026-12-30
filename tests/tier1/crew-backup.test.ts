import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { letters, madeUpCrew } from '../e2e/made-up';

/** F469 (GM-15) — a crew's one place for a backup is open again when the man in it no longer counts as one. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 crew-backup SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)("a crew's backup (Tier 1)", () => {
  let back: typeof import('../../src/lib/server/crew-backup'), db: pg.Client;
  const man = async () => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, ['cb_' + letters()])).rows[0].id as string;
  /** a crew with two grootmen in it, the first of them its backup */
  const crew = async () => {
    const id = await madeUpCrew(db), [one, two, his] = [await man(), await man(), await man()];
    for (const g of [one, two]) { await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [id, g]); await db.query('INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)', [his, g]); }
    expect(await back.setBackup(one, id, true)).toEqual({ ok: true }); return { id, one, two };
  };
  const sees = async (who: string) => (await back.crewsIGuide(who))[0].backup;
  const end = (g: string, status = 'ended') => db.query('UPDATE operational.mentorship SET status = $2 WHERE grootman_id = $1', [g, status]);
  beforeAll(async () => {
    back = await import('../../src/lib/server/crew-backup');
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.end(); };
  });

  it.each([
    ['his pairings ended', (g: string) => end(g)],
    ['he is on a break', (g: string) => db.query('INSERT INTO operational.grootman_breaks (grootman_id) VALUES ($1)', [g])],
    ['he is leaving MCSA', (g: string) => db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [g])]
  ])('%s: another grootman is not told that the place is taken, and gets it', async (_why, change) => {
    const { id, one, two } = await crew(); expect(await sees(two)).toBe('other'); expect(await back.setBackup(two, id, true)).toEqual({ ok: false, reason: 'taken' });
    await change(one); expect(await sees(two)).toBe('none');
    expect(await back.setBackup(two, id, true)).toEqual({ ok: true }); expect(await sees(two)).toBe('me'); expect(await sees(one)).toBe('other');
  });
  it('until somebody else offers, the place is still his when he counts again; and nobody outside the crew can clear it', async () => {
    const { id, one, two } = await crew(); await end(one);
    const stranger = await man(); await db.query('INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)', [await man(), stranger]); expect(await back.setBackup(stranger, id, true)).toEqual({ ok: false, reason: 'not_found' });
    await end(one, 'active'); expect(await sees(one)).toBe('me'); expect(await sees(two)).toBe('other');
  });
  it('two who offer at the same moment for a place that is open again: one gets it', async () => {
    const { id, one, two } = await crew(), three = await man(); await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [id, three]);
    await db.query('INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)', [await man(), three]); await end(one);
    expect((await Promise.all([back.setBackup(two, id, true), back.setBackup(three, id, true)])).map((r) => r.ok).sort()).toEqual([false, true]);
    expect((await db.query('SELECT 1 FROM operational.crew_members WHERE crew_id = $1 AND backup_since IS NOT NULL', [id])).rowCount).toBe(1);
  });
});
