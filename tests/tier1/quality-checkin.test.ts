import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F358 (PR-44, N112) — the team asks a professional how it goes; he answers once; a number only ever puts a name on a list. Real database, synthetic words. */
const HAVE_DB = ['OPERATIONAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]);
if (!HAVE_DB) console.error('TIER-1 quality-checkin SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a quality check-in (Tier 1)', () => {
  let Q: typeof import('../../src/lib/server/quality-checkin'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Pool; type Me = { accountId: string; role: string; h: string };
  const make = async (role: string, status = role === 'expert' ? 'verified' : 'none'): Promise<Me> => { const h = 'qc_' + randomBytes(5).toString('hex'); return { h, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, status])).rows[0].id }; };
  const ASK = 'ibis-synthetic: how are the late sessions?', told = async (m: Me) => (await owner.query('SELECT text, why FROM operational.notifications WHERE account_id = $1', [m.accountId])).rows;
  const ten = (p: Me, notGood: number, ago: string) => owner.query(`INSERT INTO operational.rating_groups (expert_account_id, men, good, okay, not_good, captured_at) VALUES ($1, 10, $2, 0, $3, now() - $4::interval)`, [p.accountId, 10 - notGood, notGood, ago]);
  beforeAll(async () => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 3 }); [Q, rights] = await Promise.all([import('../../src/lib/server/quality-checkin'), import('../../src/lib/server/rights')]); });
  afterAll(async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'qc\\_%'`); await owner.end(); });

  it('asked once at a time, answered once, both told; a second press and a lost answer count once', async () => {
    const [pro, boss, other] = [await make('expert'), await make('admin'), await make('expert')], key = randomUUID();
    expect(await Q.askHow(boss, key, pro.h.toUpperCase(), ` ${ASK} `)).toEqual({ ok: true }); expect(await Q.askHow(boss, key, pro.h, ASK)).toEqual({ ok: true }); expect(await Q.askHow(boss, randomUUID(), pro.h, 'one more')).toEqual({ ok: false, reason: 'open' });
    await expect.poll(() => told(pro)).toEqual([{ text: 'The team asks how your work here goes. Open this to answer.', why: 'quality_asked' }]); expect(await Q.myCheckIns(pro.accountId)).toMatchObject([{ id: key, ask: ASK, by: boss.h, answer: null }]);
    expect(await Q.answerHow(other, key, 'not mine')).toEqual({ ok: false, reason: 'gone' }); expect(await Q.answerHow(pro, key, ' ')).toEqual({ ok: false, reason: 'words' });
    expect(await Q.answerHow(pro, key, 'ibis: too many')).toEqual({ ok: true }); expect(await Q.answerHow(pro, key, 'ibis: too many')).toEqual({ ok: true }); expect(await Q.answerHow(pro, key, 'other words')).toEqual({ ok: false, reason: 'answered' });
    expect((await Q.checkInDesk(boss)).list.find((q) => q.id === key)).toMatchObject({ to: pro.h, answer: 'ibis: too many' }); await expect.poll(() => told(boss)).toEqual([{ text: 'A professional answered what you asked.', why: 'quality_answered' }]);
    expect((await owner.query(`SELECT expert_status FROM operational.accounts WHERE id = $1`, [pro.accountId])).rows[0].expert_status, 'it changes nothing about him').toBe('verified'); expect(await Q.askHow(boss, randomUUID(), pro.h, 'one more')).toEqual({ ok: true });
  });
  it('F478: the admin who asked is no longer one: every admin of today is told, and nobody else; while still an admin, only that one', async () => {
    const [pro, boss, now, mod] = [await make('expert'), await make('admin'), await make('admin'), await make('moderator')], key = randomUUID(); await Q.askHow(boss, key, pro.h, ASK);
    await owner.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [boss.accountId]); expect(await Q.answerHow(pro, key, 'ibis: fine')).toEqual({ ok: true });
    await expect.poll(() => told(now)).toEqual([{ text: 'A professional answered what you asked.', why: 'quality_answered_team' }]); expect(await told(boss)).toEqual([]); expect(await told(mod)).toEqual([]);
    const next = randomUUID(); await Q.askHow(now, next, pro.h, ASK); const later = await make('admin'); await Q.answerHow(pro, next, 'ibis: fine too');
    await expect.poll(async () => (await told(now)).map((t) => t.why)).toContain('quality_answered'); expect(await told(later)).toEqual([]);
  });
  it('only an admin asks, only a checked professional is asked, nobody asks himself, and each side only for its own role', async () => {
    const [pro, waiting, mod, man, boss] = [await make('expert'), await make('expert', 'pending'), await make('moderator'), await make('member'), await make('admin')];
    for (const who of [pro, mod, man]) { await expect(Q.askHow(who, randomUUID(), pro.h, ASK)).rejects.toThrow('forbidden'); await expect(Q.checkInDesk(who)).rejects.toThrow('forbidden'); await expect(Q.overTheLine(who)).rejects.toThrow('forbidden'); } await expect(Q.answerHow(boss, randomUUID(), 'x')).rejects.toThrow('forbidden');
    for (const who of [waiting, mod, man, boss]) expect(await Q.askHow(boss, randomUUID(), who.h, ASK)).toEqual({ ok: false, reason: 'who' }); expect(await Q.askHow(boss, randomUUID(), pro.h, 'x'.repeat(Q.MOST.ask + 1))).toEqual({ ok: false, reason: 'words' });
  });
  it('the line looks at the newest full ten only: 4 of 10 is on the list, 3 is not, and an old bad ten is over', async () => {
    const [boss, at, under, better] = [await make('admin'), await make('expert'), await make('expert'), await make('expert')]; await ten(at, 4, '1 day'); await ten(under, 3, '1 day'); await ten(better, 9, '40 days'); await ten(better, 0, '1 day');
    const look = (await Q.overTheLine(boss)).filter((l) => [at.h, under.h, better.h].includes(l.who)); expect(look).toEqual([{ who: at.h, notGood: 4, of: 10 }]); expect(await told(at), 'nobody is told by a number').toEqual([]);
  });
  it('sealed, never in the log, in his download, and gone with his account', async () => {
    const [pro, boss] = [await make('expert'), await make('admin')], key = randomUUID(); await Q.askHow(boss, key, pro.h, ASK); await Q.answerHow(pro, key, 'ibis: fine');
    const raw = (await owner.query('SELECT ask_enc, answer_enc FROM operational.quality_checkins WHERE id = $1', [key])).rows[0]; for (const b of [raw.ask_enc, raw.answer_enc] as Buffer[]) expect(b.toString('latin1')).not.toContain('ibis'); expect((await owner.query(`SELECT count(*)::int AS n FROM audit.log WHERE meta::text LIKE '%ibis%'`)).rows[0].n).toBe(0);
    expect((await rights.exportData(pro.accountId)).whatTheTeamAskedYou).toMatchObject([{ ask: ASK, answer: 'ibis: fine' }]); await owner.query('DELETE FROM operational.accounts WHERE id = $1', [pro.accountId]); expect((await owner.query('SELECT 1 FROM operational.quality_checkins WHERE id = $1', [key])).rowCount).toBe(0);
  });
});
