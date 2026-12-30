import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F223 (MD-02, X-36) — a choice is off until he says yes, each answer is kept with the words he read, and nobody is shown a no. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-choices SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('staff choices', () => {
  let s: typeof import('../../src/lib/server/staff-choices'), owner: pg.Client;
  const one = async (role = 'moderator') => { const handle = 'sc_' + randomBytes(5).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const listed = async (handle: string) => (await s.saidYes('pilot_contact')).some((p) => p.handle === handle);
  beforeAll(async () => {
    s = await import('../../src/lib/server/staff-choices'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'sc\\_%'`); await owner.end(); };
  });
  const say = (me: string, yes: boolean, wording = s.CHOICES[0].wording) => s.choose(me, [{ id: 'pilot_contact', wording, yes }], 'moderator');

  it('off at first; yes, no and yes again are three lines; the same answer twice is one', async () => {
    const me = await one(); expect((await s.myChoices(me.id, 'moderator'))[0]).toMatchObject({ yes: false, at: null }); expect(await listed(me.handle)).toBe(false);
    expect(await say(me.id, true)).toBe(true); expect(await say(me.id, true)).toBe(true); expect(await listed(me.handle)).toBe(true);
    expect(await say(me.id, false)).toBe(true); expect(await listed(me.handle)).toBe(false); expect(await say(me.id, true)).toBe(true);
    expect((await s.choicesExport(me.id)).map((r) => [r.yes, r.wording])).toEqual([true, false, true].map((y) => [y, s.CHOICES[0].wording]));
    const log = (await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'staff.choice'`, [me.id])).rows; expect(log.map((l) => l.meta)).toEqual([{}, {}, {}]); // never which way
  });
  it('words that changed count as not answered, and an answer to old words is refused', async () => {
    const me = await one(); expect(await say(me.id, true, 'f'.repeat(64))).toBe(false); expect(await s.choose(me.id, [{ id: 'flexes', wording: s.CHOICES[0].wording, yes: true }], 'moderator')).toBe(false); expect(await s.choose(me.id, [], 'moderator')).toBe(false);
    await say(me.id, true); await owner.query(`UPDATE operational.staff_choices SET wording = 'old' WHERE account_id = $1`, [me.id]); expect((await s.myChoices(me.id, 'moderator'))[0]).toMatchObject({ yes: false, at: null }); expect(await listed(me.handle)).toBe(false);
  });
  it('a man who does not work here any more is not in the list, and his answers go with his account', async () => {
    const me = await one(); await say(me.id, true); await owner.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [me.id]); expect(await listed(me.handle)).toBe(false);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [me.id]); expect((await owner.query('SELECT 1 FROM operational.staff_choices WHERE account_id = $1', [me.id])).rowCount).toBe(0);
  });
  it('F404: a grootman who says yes is in the list as one, and out of it when he walks with nobody; the log names no answer', async () => {
    const [g, man] = [await one('member'), await one('member')]; await say(g.id, true); expect(await listed(g.handle)).toBe(false); // a man who is no grootman
    const m = (await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id;
    expect((await s.saidYes('pilot_contact')).find((p) => p.handle === g.handle)).toEqual({ handle: g.handle, role: 'grootman' }); expect(await listed(man.handle)).toBe(false);
    await owner.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [m]); expect(await listed(g.handle)).toBe(false);
  });
});
