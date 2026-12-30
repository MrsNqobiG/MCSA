import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { letters } from '../e2e/made-up';
import { LETTER, letterRead } from '../helpers/made-up-letter';

/** F400 (RS-02). Real database. No study opens to men before a second admin has opened the ethics letter that is there now. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 study letter SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the ethics letter of a study', () => {
  let T: typeof import('../../src/lib/server/studies'), L: typeof import('../../src/lib/server/study-letter'), db: pg.Client, au: pg.Client; type Me = { accountId: string; role: string }; let a: Me, b: Me; const tag = letters();
  const one = async (role = 'member'): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [`sl_${tag}_${letters()}`, role])).rows[0].id });
  const W = { title: `Letter made-up study ${tag}`, about: 'x', collects: 'x', ethicsBy: 'Made-up committee', ethicsRef: 'X' };
  const draft = async () => { const r = await T.startStudy(a, 'B', W.title); if (!r.ok) throw new Error(r.reason); expect(await T.saveStudy(a, r.id, 1, W)).toEqual({ ok: true }); return r.id; };
  const no = (reason: string) => ({ ok: false, reason }), other = Buffer.from('%PDF-1.4\n% a newer made-up letter\n');
  beforeAll(async () => {
    T = await import('../../src/lib/server/studies'); L = await import('../../src/lib/server/study-letter'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); au = new pg.Client({ connectionString: process.env.PG_URL_AUDIT }); await db.connect(); await au.connect(); [a, b] = [await one('admin'), await one('admin')];
    return async () => { await db.query('DELETE FROM operational.studies WHERE title = $1', [W.title]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`sl_${tag}_%`]); await db.end(); await au.end(); };
  });

  it('no letter, a letter nobody opened, a letter only its writer opened: it stays closed', async () => {
    const id = await draft(); expect(await T.openStudy(b, id, 2, 'I read it.')).toEqual(no('no_letter')); expect(await L.letterOf(b, id)).toBeNull(); expect(await L.openLetter(b, id)).toBeNull();
    expect(await L.putLetter(a, id, LETTER)).toEqual({ ok: true }); expect(await T.openStudy(b, id, 2, 'I read it.')).toEqual(no('not_read'));
    await L.openLetter(a, id); expect(await L.letterOf(b, id)).toMatchObject({ read: false, kb: 1 }); expect(await T.openStudy(b, id, 2, 'I read it.')).toEqual(no('not_read'));
    const got = (await L.openLetter(b, id))!; expect(got.mime).toBe('application/pdf'); expect(got.file.equals(LETTER)).toBe(true); expect(await L.letterOf(b, id)).toMatchObject({ read: true }); expect(await T.openStudy(b, id, 2, 'I read it.')).toEqual({ ok: true });
    expect(await L.putLetter(a, id, other), 'an open study keeps its letter').toEqual(no('moved')); expect((await L.openLetter(a, id))!.file.equals(LETTER)).toBe(true);
    const said = (await au.query(`SELECT event_type, meta::text AS m FROM audit.log WHERE actor = $1 AND meta::text LIKE '%' || $2 || '%' ORDER BY id`, [b.accountId, id])).rows; expect(said.map((x) => x.event_type)).toEqual(['study.letter_opened', 'study.opened']);
  });
  it('a newer letter must be opened again; whoever puts it there can not open the study', async () => {
    const id = await draft(); await letterRead(a, b, id); expect(await L.putLetter(a, id, other)).toEqual({ ok: true }); expect(await T.openStudy(b, id, 2, 'I read it.'), 'he read the old one').toEqual(no('not_read'));
    expect(await L.putLetter(b, id, LETTER)).toEqual({ ok: true }); await L.openLetter(b, id); expect(await T.openStudy(b, id, 2, 'I read it.')).toEqual(no('yours')); await L.openLetter(a, id); expect(await T.openStudy(a, id, 2, 'I read it.')).toEqual({ ok: true });
  });
  it('the database refuses it too', async () => {
    const id = await draft(), force = () => db.query(`UPDATE operational.studies SET status = 'open', checked_how = 'x', opened_by = $2, opened_at = now() WHERE id = $1`, [id, b.accountId]);
    await expect(force()).rejects.toThrow('study_letter_first'); await L.putLetter(a, id, LETTER); await expect(force()).rejects.toThrow('study_letter_first'); await L.openLetter(b, id); expect((await force()).rowCount).toBe(1);
    expect((await db.query(`UPDATE operational.studies SET status = 'closed', closed_at = now() WHERE id = $1`, [id])).rowCount).toBe(1);
  });
  it('only what its first bytes say it is, not too big, and only admins', async () => {
    const id = await draft(); expect(await L.putLetter(a, id, Buffer.from('<html>letter.pdf</html>'))).toEqual(no('wrong_kind')); expect(await L.putLetter(a, id, Buffer.alloc(0))).toEqual(no('no_file'));
    const big = Buffer.concat([LETTER, Buffer.alloc(L.MOST_BYTES - LETTER.length)]); expect(await L.putLetter(a, id, Buffer.concat([big, Buffer.alloc(1)]))).toEqual(no('too_big')); expect(await L.putLetter(a, id, big)).toEqual({ ok: true });
    for (const role of ['member', 'expert', 'moderator']) { const m = await one(role); expect(await L.putLetter(m, id, LETTER)).toEqual(no('forbidden')); expect(await L.openLetter(m, id)).toBeNull(); await expect(L.letterOf(m, id)).rejects.toThrow('forbidden'); expect(await L.openLetter({ ...m, role: 'admin' }, id), 'a role he only says he has').toBeNull(); }
    expect(await T.dropStudy(a, id)).toBe(true); expect((await db.query('SELECT 1 FROM operational.study_letters WHERE study_id = $1', [id])).rowCount).toBe(0);
  });
  it('the research questions it answers: only R1 to R7, kept with the words', async () => {
    const id = await draft(); expect(await T.saveStudy(a, id, 2, { ...W, answers: ['R7', 'R3', 'R9', 'x'] })).toEqual({ ok: true }); expect((await T.register(a, id))[0].answers).toEqual(['R3', 'R7']);
    await expect(db.query(`UPDATE operational.studies SET answers = '{R9}' WHERE id = $1`, [id])).rejects.toThrow(/check constraint/);
  });
});
