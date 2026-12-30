import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F175 (GM-43) — the coordinator's talks with each grootman. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-support SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('support talks', () => {
  let s: typeof import('../../src/lib/server/grootman-support'), log: typeof import('../../src/lib/server/access-log'), owner: pg.Client, admin: { accountId: string; role: string };
  const one = async (role = 'member') => { const handle = 'gs_' + randomBytes(4).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const grootman = async () => { const g = await one(), m = await one(); await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [m.id, g.id]); return { ...g, man: m }; };
  const day = async (d: number) => (await owner.query(`SELECT ((now() AT TIME ZONE 'Africa/Johannesburg')::date + $1::int)::text AS d`, [d])).rows[0].d as string;
  const row = async (g: { handle: string }) => (await s.supportList(admin)).find((x) => x.grootman === g.handle);
  beforeAll(async () => {
    [s, log] = await Promise.all([import('../../src/lib/server/grootman-support'), import('../../src/lib/server/access-log')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); admin = { accountId: (await one('admin')).id, role: 'admin' };
    return async () => { await owner.end(); };
  });

  it('admins only, and only for a man who walks with someone', async () => {
    const g = await grootman(), plain = await one(), today = await day(0);
    for (const role of ['member', 'moderator', 'expert']) { await expect(s.supportList({ ...admin, role })).rejects.toThrow('forbidden'); await expect(s.logSupport({ ...admin, role }, g.handle, { talkedOn: today, note: null, nextOn: null })).rejects.toThrow('forbidden'); }
    expect(await s.logSupport(admin, plain.handle, { talkedOn: today, note: null, nextOn: null })).toEqual({ ok: false, reason: 'not_grootman' }); expect(await row(plain)).toBeUndefined();
    expect(await row(g)).toMatchObject({ men: 1, last: null, next: null, state: 'unplanned' });
  });

  it('a talk, its note and the next day; the note is unreadable in the store, out of the audit log, and in his own copy', async () => {
    const g = await grootman(), [today, soon] = [await day(0), await day(14)], note = 'Tired, wants fewer evenings ' + randomBytes(3).toString('hex');
    expect(await s.logSupport(admin, g.handle.toUpperCase(), { talkedOn: today, note, nextOn: soon })).toEqual({ ok: true });
    expect(await row(g)).toMatchObject({ last: { on: today, note }, next: soon, state: 'planned' });
    const kept = (await owner.query('SELECT note_enc FROM operational.grootman_support WHERE grootman_id = $1', [g.id])).rows[0].note_enc as Buffer; expect(kept.toString('utf8')).not.toContain('Tired');
    expect(JSON.stringify((await owner.query(`SELECT meta FROM audit.log WHERE meta->>'accountId' = $1`, [g.id])).rows)).not.toContain('Tired');
    expect(await s.supportExport(g.id)).toEqual([{ talkedOn: today, note, next: soon }]); expect(await s.supportExport(g.man.id)).toEqual([]);
    expect(JSON.stringify(await log.accessLogFor(g.id))).toContain('support talks with you');
  });

  it('planning alone keeps the last talk; a talk with no new day clears the plan; late comes before today, before nothing planned', async () => {
    const [late, now, none] = [await grootman(), await grootman(), await grootman()], [today, back] = [await day(0), await day(-3)];
    await s.logSupport(admin, late.handle, { talkedOn: back, note: 'first', nextOn: today }); await s.logSupport(admin, late.handle, { talkedOn: null, note: null, nextOn: await day(2) }); expect(await row(late)).toMatchObject({ last: { note: 'first' }, state: 'planned' });
    await owner.query('UPDATE operational.grootman_support SET next_on = $2 WHERE grootman_id = $1 AND talked_on IS NULL', [late.id, back]); await s.logSupport(admin, now.handle, { talkedOn: null, note: null, nextOn: today });
    const all = (await s.supportList(admin)).map((x) => x.grootman), at = [late, now, none].map((g) => all.indexOf(g.handle)); expect(at).toEqual([...at].sort((x, y) => x - y)); expect(await row(late)).toMatchObject({ state: 'overdue' }); expect(await row(now)).toMatchObject({ state: 'due' });
    await s.logSupport(admin, late.handle, { talkedOn: today, note: null, nextOn: null }); expect(await row(late)).toMatchObject({ next: null, state: 'unplanned' });
  });

  it('no day, a talk in the future, or a next talk in the past or too far saves nothing', async () => {
    const g = await grootman(); const today = await day(0);
    expect(await s.logSupport(admin, g.handle, { talkedOn: null, note: null, nextOn: null })).toEqual({ ok: false, reason: 'empty' });
    for (const e of [{ talkedOn: await day(1), nextOn: null }, { talkedOn: today, nextOn: await day(-1) }, { talkedOn: null, nextOn: await day(s.AHEAD_DAYS + 1) }]) expect(await s.logSupport(admin, g.handle, { ...e, note: null })).toEqual({ ok: false, reason: 'bad_day' });
    expect(await s.supportExport(g.id)).toEqual([]);
  });
});
