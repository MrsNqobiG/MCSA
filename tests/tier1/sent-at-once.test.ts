import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import mp from '../../config/man-power.v0.json';

/** F455 — two tabs at the same moment: a limit that is looked up first and written after must still hold. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 sent-at-once SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('sent at the same moment (Tier 1)', () => {
  let G: typeof import('../../src/lib/server/grootman-support'), C: typeof import('../../src/lib/server/contact'), ch: typeof import('../../src/lib/server/challenges'), db: pg.Client;
  beforeAll(async () => {
    [G, C, ch] = await Promise.all([import('../../src/lib/server/grootman-support'), import('../../src/lib/server/contact'), import('../../src/lib/server/challenges')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
    return async () => { await db.query(`DELETE FROM operational.rooms WHERE id LIKE 't-so%'`); await db.end(); };
  });
  const person = async () => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, ['so_' + randomBytes(4).toString('hex')])).rows[0].id as string;
  const room = async () => { const r = 't-so' + randomBytes(5).toString('hex'); await db.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive, wall) VALUES ($1, $2, 'x', 'open', false, false)`, [r, 'Room ' + r]); return r; };

  it('a grootman who asks to talk from two tabs asks once; his other notes to the team still go', async () => {
    const groot = await person(), man = await person();
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man, groot]);
    expect(await Promise.all(Array.from({ length: 4 }, () => G.askTalk(groot, randomUUID())))).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(await C.myNotes(groot)).toHaveLength(1);
    expect(await C.sendNote(groot, { ref: randomUUID(), topic: 'grootman', words: 'synthetic: something else' })).toEqual({ ok: true });
    expect(await C.sendNote(groot, { ref: randomUUID(), topic: 'grootman', words: 'synthetic: something else' })).toEqual({ ok: true }); // his own words are never taken for a double
    expect(await C.myNotes(groot)).toHaveLength(3);
  });

  it('challenges from many Firesides at once: never more than the day\'s limit', async () => {
    const man = await person(), now = new Date(), many = mp.challenge.sentPerDay + 3;
    const pairs = await Promise.all(Array.from({ length: many }, async () => { const from = await room(), to = await room(); await db.query('INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2)', [from, man]); return { from, to }; }));
    const r = await Promise.all(pairs.map((p) => ch.sendChallenge(man, { ...p, theme: 'braai' }, now)));
    expect(r.filter((x) => x.ok)).toHaveLength(mp.challenge.sentPerDay);
    expect(r.filter((x) => !x.ok)).toEqual(Array(3).fill({ ok: false, reason: 'sent_enough' }));
  });
});
