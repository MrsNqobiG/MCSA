import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F159 (N53, GM-11) — what a grootman sees of a man he walks with. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-man SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('what a grootman sees of his man', () => {
  let id: typeof import('../../src/lib/server/identity'), t: typeof import('../../src/lib/server/grootman-task'), v: typeof import('../../src/lib/server/grootman-man');
  let walls: typeof import('../../src/lib/server/walls'), prof: typeof import('../../src/lib/server/profile-details'), dm: typeof import('../../src/lib/server/dm'), op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'T_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = async (talk = true) => {
    const [man, g] = [await join(), await join()];
    const m = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string;
    if (talk) await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)', [man.id, g.id]);
    return { man, g, m };
  };
  const win = async (who: Man, body: string) => { const r = await walls.postWin(who.id, { body, theme: 'family', othersCanTry: false }); if (!r.ok) throw new Error('win: ' + r.reason); return r; };
  beforeAll(async () => {
    [id, t, v, walls, prof, dm] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-task'), import('../../src/lib/server/grootman-man'), import('../../src/lib/server/walls'), import('../../src/lib/server/profile-details'), import('../../src/lib/server/dm')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('his province, languages and newest wins, as he shows them to anybody; three at most, and only his', async () => {
    const { man, g, m } = await pair(), other = await join();
    await prof.saveDetails(man.id, { province: prof.PROVINCES[0], languages: [prof.LANGUAGES[0], prof.LANGUAGES[1]] });
    for (const b of ['one', 'two', 'three', 'four']) await win(man, `synthetic ${b}`);
    await win(other, 'synthetic, not his');
    const seen = (await v.manView(g.id, m))!;
    expect(seen).toMatchObject({ canWrite: true, province: prof.PROVINCES[0], languages: [prof.LANGUAGES[0], prof.LANGUAGES[1]] });
    expect(seen.wins.map((w) => w.body)).toEqual(['synthetic four', 'synthetic three', 'synthetic two']);
    expect(Object.keys(seen).sort()).toEqual(['canWrite', 'languages', 'province', 'since', 'wins']); // nothing else about him, ever
    await op.query(`UPDATE operational.posts SET hidden = true WHERE account_id = $1 AND body = 'synthetic four'`, [man.id]);
    expect((await v.manView(g.id, m))!.wins[0].body).toBe('synthetic three');
  });

  it('only his own grootman, only while they walk together; a block leaves nothing but the pair', async () => {
    const { man, g, m } = await pair(), two = await pair();
    await prof.saveDetails(man.id, { province: prof.PROVINCES[0], languages: [prof.LANGUAGES[0]] }); await win(man, 'synthetic win');
    for (const who of [man, two.g, two.man]) expect(await v.manView(who.id, m)).toBeNull();
    expect(await v.manView(g.id, 'x')).toBeNull();
    await dm.setBlock(man.id, g.handle, true);
    expect(await v.manView(g.id, m)).toMatchObject({ canWrite: false, province: null, languages: [], wins: [] });
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [m]);
    expect(await v.manView(g.id, m)).toBeNull(); expect(await v.menNow(g.id)).toEqual({});
  });

  it('his list: when they last wrote and the tasks he is busy with; one the man finished quietly still counts, and a block hides the time', async () => {
    const { man, g, m } = await pair();
    expect(await v.menNow(g.id)).toEqual({ [m]: { wroteAt: null, tasks: 0 } });
    await op.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body) SELECT id, $1, 'synthetic' FROM operational.dm_threads WHERE $1 IN (a_id, b_id)`, [man.id]);
    await t.setTask(g.id, m, { kind: 'fix', line: 'Fix the gate', day: null });
    expect((await v.menNow(g.id))[m]).toEqual({ wroteAt: expect.any(String), tasks: 0 }); // not his until he says yes
    const [{ id: k }] = await t.myTasks(man.id); await t.answerTask(man.id, k, 'yes'); await t.answerTask(man.id, k, 'done', false);
    expect((await v.menNow(g.id))[m].tasks).toBe(1);
    await t.answerTask(man.id, k, 'tell'); expect((await v.menNow(g.id))[m].tasks).toBe(0);
    await dm.setBlock(man.id, g.handle, true); expect((await v.menNow(g.id))[m].wroteAt).toBeNull();
  });
});
