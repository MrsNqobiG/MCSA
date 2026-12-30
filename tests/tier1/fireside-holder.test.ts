import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F458 (MD-25, MJ-04, Δ077) — a Fireside is looked after only while the man who holds it is a moderator. When he is not any more, men are never shown his
 *  name as if he were, a private one opens for nobody new, and another moderator can take it over. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 fireside-holder SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('who looks after a Fireside (Tier 1)', () => {
  let fc: typeof import('../../src/lib/server/fireside-community'), fs: typeof import('../../src/lib/server/firesides'), rr: typeof import('../../src/lib/server/role-removal'), db: pg.Client;
  type Staff = { accountId: string; role: string; handle: string };
  const person = async (role: string): Promise<Staff> => { const handle = 'fh_' + randomBytes(4).toString('hex'); return { handle, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id }; };
  const room = async (holder: string | null, community = true) => { const id = 'c-fh' + randomBytes(4).toString('hex'); await db.query(`INSERT INTO operational.rooms (id, name, description, tier, community, held_by) VALUES ($1, $2, 'synthetic', 'open', $3, $4)`, [id, 'Room ' + id, community, holder]); return id; };
  /** both presses have read the row and wait to change it before either can: the same moment, every time */
  const atOnce = async (table: 'rooms' | 'crews', id: string, press: (() => Promise<boolean>)[]) => {
    await db.query('BEGIN');
    await db.query(`SELECT 1 FROM operational.${table} WHERE id = $1 FOR UPDATE`, [id]);
    const all = Promise.all(press.map((f) => f()));
    try { await expect.poll(async () => (await db.query(`SELECT count(*)::int AS n FROM pg_locks WHERE NOT granted AND pid IN (SELECT pid FROM pg_stat_activity WHERE datname = current_database())`)).rows[0].n, { timeout: 5000 }).toBeGreaterThanOrEqual(press.length); } finally { await db.query('COMMIT'); }
    return all;
  };
  beforeAll(async () => {
    [fc, fs, rr] = await Promise.all([import('../../src/lib/server/fireside-community'), import('../../src/lib/server/firesides'), import('../../src/lib/server/role-removal')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    return async () => { await db.query(`DELETE FROM operational.rooms WHERE id LIKE 'c-fh%'`); await db.end(); };
  });

  it('his role ends: his name goes, the weekly Fireside says nobody is there, and one other moderator takes it over', async () => {
    const [mod, next, late, admin, man] = [await person('moderator'), await person('moderator'), await person('moderator'), await person('admin'), await person('member')], id = await room(mod.accountId);
    await fc.setRitual(mod, id, { weekday: 0, time: '19:00', questions: ['1?', '2?', '3?'] });
    expect((await fc.rulesAndPins(id)).heldBy).toBe(mod.handle); expect((await fc.weeklyBanner(id))!.held).toBe(true);
    expect(await fc.takeFireside(next, id)).toBe(false); // it has a moderator
    expect(await rr.takeRoleAway(admin, mod.accountId, 'moderator', 'synthetic')).toEqual({ ok: true });
    expect((await fc.rulesAndPins(id)).heldBy).toBeNull(); expect(await fc.weeklyBanner(id)).toMatchObject({ held: false, state: 'no_moderator' });
    expect((await fc.firesidesAlone(next)).map((r) => r.id)).toContain(id); expect(await fc.firesidesAlone(man)).toEqual([]);
    expect(await fc.takeFireside(man, id)).toBe(false); expect(await fc.takeFireside({ ...man, role: 'moderator' }, id)).toBe(false); // an old session's word is not enough
    expect((await atOnce('rooms', id, [() => fc.takeFireside(next, id), () => fc.takeFireside(late, id)])).filter(Boolean)).toHaveLength(1);
    expect([next.handle, late.handle]).toContain((await fc.rulesAndPins(id)).heldBy);
    expect((await fc.firesidesAlone(next)).map((r) => r.id)).not.toContain(id);
  });

  it('a private Fireside whose moderator is not one any more opens for nobody new; one that never had a moderator is not offered to staff', async () => {
    const [mod, next, admin] = [await person('moderator'), await person('moderator'), await person('admin')]; await fs.firesideRoomsOnce();
    const [a, b] = (await db.query(`SELECT id, held_by FROM operational.rooms WHERE tier = 'private' ORDER BY id LIMIT 2`)).rows as { id: string; held_by: string | null }[];
    try {
      await db.query('UPDATE operational.rooms SET held_by = $2 WHERE id = $1', [a.id, mod.accountId]); await db.query('UPDATE operational.rooms SET held_by = NULL WHERE id = $1', [b.id]);
      expect(await fs.heldFiresides()).toContain(a.id);
      await rr.takeRoleAway(admin, mod.accountId, 'moderator', 'synthetic');
      expect(await fs.heldFiresides()).not.toContain(a.id);
      const alone = (await fc.firesidesAlone(next)).map((r) => r.id); expect(alone).toContain(a.id); expect(alone).not.toContain(b.id); // opening one for the first time is not this
      expect(await fc.takeFireside(next, b.id)).toBe(false); expect(await fc.takeFireside(next, a.id)).toBe(true); expect(await fs.heldFiresides()).toContain(a.id);
    } finally { for (const r of [a, b]) await db.query('UPDATE operational.rooms SET held_by = $2 WHERE id = $1', [r.id, r.held_by]); }
  });

  it('a community Fireside whose moderator deleted his account can be taken over too; an ordinary room is not listed', async () => {
    const mod = await person('moderator'), id = await room(null), plain = await room(null, false);
    const alone = (await fc.firesidesAlone(mod)).map((r) => r.id); expect(alone).toContain(id); expect(alone).not.toContain(plain);
    expect(await fc.takeFireside(mod, id)).toBe(true); expect(await fc.takeFireside(mod, plain)).toBe(false);
  });

  it('a crew without a moderator: of two who take it over at once, one does', async () => {
    const crews = await import('../../src/lib/server/crews'), [gone, a, b] = [await person('member'), await person('moderator'), await person('moderator')], id = 'k-' + randomBytes(5).toString('hex');
    await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, code, status, held_by, charter_version, huddle_weekday, huddle_minute) VALUES ($1, $2, 'fatherhood', 'English', 'Sunday afternoons (16:00)', $3, 'open', $4, '1', 0, 960)`,
      [id, 'Fh ' + id, Array.from(randomBytes(8), (x) => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[x % 24]).join(''), gone.accountId]);
    await db.query(`INSERT INTO operational.rooms (id, name, description, minors, sensitive, tier, held_by) VALUES ($1, $1, 'A crew', false, true, 'crew', $2)`, [id, gone.accountId]);
    try {
      const got = await atOnce('crews', id, [a, b].map((m) => () => crews.takeOver(m, id))); expect(got.filter(Boolean)).toHaveLength(1);
      const held = (await db.query(`SELECT w.held_by AS crew, r.held_by AS room FROM operational.crews w JOIN operational.rooms r ON r.id = w.id WHERE w.id = $1`, [id])).rows[0], one = (got[0] ? a : b).accountId;
      expect(held).toEqual({ crew: one, room: one });
    } finally { await db.query('DELETE FROM operational.rooms WHERE id = $1', [id]); await db.query('DELETE FROM operational.crews WHERE id = $1', [id]); }
  });
});
