import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F176 (N107) — men see a new professional as new only when he says so. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 expert-welcome SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('shown as new', () => {
  let x: typeof import('../../src/lib/server/experts'), owner: pg.Client;
  const expert = async (status = 'verified') => {
    const handle = '0a_' + randomBytes(4).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', $2) RETURNING id`, [handle, status])).rows[0].id as string;
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Counsellor', '3-5', '{English}')`, [id]); return { id, handle };
  };
  const isNew = async (e: { handle: string }) => (await x.listVerifiedExperts()).find((r) => r.handle === e.handle)?.isNew;
  beforeAll(async () => { x = await import('../../src/lib/server/experts'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE '0a\\_%'`); await owner.end(); }; });

  it('nothing until he says yes; no takes it away; the days run from his first yes and then stop', async () => {
    const e = await expert(); expect(await x.announceChoice(e.id)).toBeNull(); expect(await isNew(e)).toBe(false);
    expect(await x.setAnnounce(e.id, true)).toBe(true); expect(await isNew(e)).toBe(true); expect(await x.announceChoice(e.id)).toBe(true);
    await owner.query(`UPDATE operational.expert_profiles SET announced_at = now() - make_interval(days => $2) WHERE account_id = $1`, [e.id, x.NEW_DAYS + 1]);
    await x.setAnnounce(e.id, true); expect(await isNew(e)).toBe(false);
    const f = await expert(); await x.setAnnounce(f.id, true); await x.setAnnounce(f.id, false); expect(await isNew(f)).toBe(false); expect(await x.announceChoice(f.id)).toBe(false);
  });
  it('his data copy has his choice, his own words and his pause (F167 and F166 had left them out)', async () => {
    const e = await expert(); await x.setAnnounce(e.id, true); await x.saveOwnProfile(e.id, { bio: 'I work with men on grief.', how: 'Slowly.', languages: ['English'], modes: ['Text'], topics: [] }); await (await import('../../src/lib/server/expert-pause')).pause(e.id);
    const copy = await (await import('../../src/lib/server/rights')).exportData(e.id); expect(copy.expertFile).toMatchObject({ shownAsNew: true, aboutYou: 'I work with men on grief.', howYouWork: 'Slowly.', sessionsBy: ['Text'], pausedSince: expect.any(String) });
  });
  it('a professional who is not checked yet cannot choose it', async () => {
    const e = await expert('pending'); expect(await x.setAnnounce(e.id, true)).toBe(false); expect(await x.announceChoice(e.id)).toBeUndefined();
  });
});
