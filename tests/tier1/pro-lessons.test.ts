import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F245 (PR-36, N120, PR-37, AD-10) — a lesson reaches men only after another professional AND an admin said yes to those very words. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 pro-lessons SKIPPED: databases not configured. Not closable on a skip.');
const YES = { numbers: true };
describe.skipIf(!HAVE_DB)('lessons by professionals (Tier 1)', () => {
  let L: typeof import('../../src/lib/server/pro-lessons'), db: pg.Client; type Me = { accountId: string; role: string; h: string }; let a: Me, b: Me, boss: Me;
  const make = async (role: string): Promise<Me> => { const h = `pl_${randomBytes(4).toString('hex')}`; return { h, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id }; };
  const words = (x = {}) => ({ title: 'Listen first', body: 'Listen a little longer.\n\nThen ask what he needs.', sources: 'A made-up study, 2020', goals: ['Listen for five minutes', ''], sensitive: false, ...x });
  const start = async (x = {}) => { const n = await L.newLesson(a, 'Listen first'); if (!n.ok) throw new Error(n.reason); expect(await L.saveLesson(a, n.id, 1, words(x), true)).toEqual({ ok: true }); return n.id; };
  const status = async (id: string) => (await db.query('SELECT status, version FROM operational.pro_lessons WHERE id = $1', [id])).rows[0];
  beforeAll(async () => { L = await import('../../src/lib/server/pro-lessons'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b, boss] = [await make('expert'), await make('expert'), await make('admin')]; return () => db.end(); });

  it('the whole way: signed, a second look, published; men then read it, with the author and never who looked', async () => {
    const id = await start(); expect(await L.liveLessons(id)).toEqual([]); expect((await L.lessonsFor(b)).toLook.map((l) => l.id)).toContain(id);
    expect(await L.look(boss, id, 2, true, '')).toEqual({ ok: false, reason: 'moved' }); // an admin can't skip the second look
    expect(await L.look(b, id, 2, true, 'Good.', YES)).toEqual({ ok: true }); expect(await L.liveLessons(id)).toEqual([]); expect(await L.look(boss, id, 2, true, '', YES)).toEqual({ ok: true });
    const [r] = await L.liveLessons(id); expect(r).toMatchObject({ title: 'Listen first', by: a.h, body: ['Listen a little longer.', 'Then ask what he needs.'], goals: ['Listen for five minutes'] }); expect(JSON.stringify(r)).not.toContain(b.h);
    const n = await import('../../src/lib/server/notifications'); await expect.poll(async () => (await n.listNotifications(a.accountId)).filter((x) => x.why === 'lesson').length).toBe(2);
  });
  it('nobody looks at his own, and a yes is only for the words that were read', async () => {
    const id = await start(); expect(await L.look(a, id, 2, true, '')).toEqual({ ok: false, reason: 'yours' });
    expect(await L.takeBack(a, id)).toBe(true); expect(await L.saveLesson(a, id, 2, words({ body: 'Other words.' }), true)).toEqual({ ok: true }); expect(await L.look(b, id, 2, true, '')).toEqual({ ok: false, reason: 'moved' }); expect((await status(id)).status).toBe('waiting');
    const both = await Promise.all([L.look(b, id, 3, true, '', YES), L.look(b, id, 3, false, 'No.')]); expect(both.filter((x) => x.ok)).toHaveLength(1);
  });
  it('sent back with a note, changed, and sent again; the note stays with it', async () => {
    const id = await start(); expect(await L.look(b, id, 2, false, '  ')).toEqual({ ok: false, reason: 'no_note' }); expect(await L.look(b, id, 2, false, 'Name the source.')).toEqual({ ok: true });
    expect((await L.lesson(a, id))!.looks[0]).toMatchObject({ note: 'Name the source.', said: 'returned', who: b.h }); expect(await L.lesson(b, id)).toBeNull(); expect(await L.saveLesson(a, id, 2, words(), true)).toEqual({ ok: true }); expect((await status(id)).status).toBe('waiting');
  });
  it('a sensitive one is never published, not even by hand in the database', async () => {
    const id = await start({ sensitive: true }); await L.look(b, id, 2, true, '', YES); expect(await L.look(boss, id, 2, true, '', YES)).toEqual({ ok: false, reason: 'sensitive' }); expect(await L.liveLessons(id)).toEqual([]);
    await expect(db.query(`UPDATE operational.pro_lessons SET status = 'live', live_at = now() WHERE id = $1`, [id])).rejects.toThrow('check constraint');
  });
  it('a live one leaves at once when he takes it back, is no longer checked, or asks to be deleted', async () => {
    const id = await start(); await L.look(b, id, 2, true, '', YES); await L.look(boss, id, 2, true, '', YES); const seen = async () => (await L.liveLessons(id)).length;
    await db.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [a.accountId]); expect(await seen()).toBe(0); await db.query(`UPDATE operational.accounts SET expert_status = 'verified', deletion_requested_at = now() WHERE id = $1`, [a.accountId]); expect(await seen()).toBe(0);
    await db.query(`UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1`, [a.accountId]); expect(await seen()).toBe(1); expect(await L.saveLesson(a, id, 2, words())).toEqual({ ok: false, reason: 'moved' }); expect(await L.takeBack(b, id)).toBe(false); expect(await L.takeBack(a, id)).toBe(true); expect(await seen()).toBe(0);
  });
  it('two tabs, bad words, and another man\'s lesson change nothing', async () => {
    const n = await L.newLesson(a, 'Draft'); if (!n.ok) throw 0; expect(await L.saveLesson(a, n.id, 1, words())).toEqual({ ok: true }); expect(await L.saveLesson(a, n.id, 1, words({ body: 'Old tab' }))).toEqual({ ok: false, reason: 'moved' });
    for (const [x, reason] of [[{ title: ' ' }, 'no_title'], [{ body: 'x'.repeat(6001) }, 'too_long'], [{ body: 'Find me on WhatsApp' }, 'leads_out'], [{ goals: ['mail me@you.org'] }, 'leads_out'], [{ goals: ['Walk [times] today'] }, 'bad_blank'], [{ goals: ['[day] or [day]'] }, 'bad_blank'], [{ goals: ['a', 'b', 'c', 'd'] }, 'too_long'], [{ body: '' }, 'no_words'], [{ sources: '' }, 'no_sources']] as const) expect(await L.saveLesson(a, n.id, 2, words(x), true)).toEqual({ ok: false, reason });
    expect(await L.saveLesson(b, n.id, 2, words())).toEqual({ ok: false, reason: 'moved' }); expect(await L.lesson(b, n.id)).toBeNull(); expect(await L.lesson(boss, n.id)).toBeNull(); expect(await L.dropLesson(b, n.id)).toBe(false); expect((await status(n.id))).toEqual({ status: 'draft', version: 2 }); expect(await L.dropLesson(a, n.id)).toBe(true);
  });
  it('his data goes with him: in his download, and gone with his account', async () => {
    const id = await start(), { exportData } = await import('../../src/lib/server/rights'); expect(((await exportData(a.accountId)) as { lessonsYouWrote: { written: { title: string }[] } }).lessonsYouWrote.written.length).toBeGreaterThan(0);
    const c = await make('expert'), n = await L.newLesson(c, 'Mine'); await db.query('DELETE FROM operational.accounts WHERE id = $1', [c.accountId]); expect(n.ok && (await status(n.id))).toBeUndefined(); expect((await status(id)).status).toBe('waiting');
  });
  const live = async (x = {}) => { const id = await start(x); await L.look(b, id, 2, true, '', YES); expect(await L.look(boss, id, 2, true, '', YES)).toEqual({ ok: true }); return id; };
  it('F263: an admin takes a live one down with a note: gone at once, its author is told, and it needs both yeses again', async () => {
    const id = await live(), n = await import('../../src/lib/server/notifications'), down = async () => (await n.listNotifications(a.accountId)).filter((x) => x.text === n.lines.lessonDown()).length, before = await down();
    expect(await L.takeDown(boss, id, ' ')).toEqual({ ok: false, reason: 'no_down_note' }); expect(await L.liveLessons(id)).toHaveLength(1);
    expect(await L.takeDown(boss, id, 'Part two is wrong.')).toEqual({ ok: true }); expect(await L.liveLessons(id)).toEqual([]); expect((await status(id)).status).toBe('returned'); expect(await L.takeDown(boss, id, 'Again.')).toEqual({ ok: false, reason: 'moved' });
    expect((await L.lesson(a, id))!.looks[0]).toMatchObject({ said: 'taken_down', note: 'Part two is wrong.', who: boss.h }); await expect.poll(down).toBe(before + 1);
    expect(await L.look(boss, id, 2, true, '', YES)).toEqual({ ok: false, reason: 'moved' }); await expect(L.takeDown(a, id, 'x')).rejects.toThrow('forbidden');
  });
  it('F263: either reader marks it sensitive, and nobody takes the mark off', async () => {
    const id = await start(); expect(await L.look(b, id, 2, true, '', { ...YES, sensitive: true })).toEqual({ ok: true }); expect(await L.look(boss, id, 2, true, '', YES)).toEqual({ ok: false, reason: 'sensitive' });
    expect(await L.takeBack(a, id)).toBe(true); expect(await L.saveLesson(a, id, 2, words({ sensitive: false }), true)).toEqual({ ok: true }); expect(await L.lesson(b, id)).toMatchObject({ sensitive: true, marked: true });
    await L.look(b, id, 3, true, '', { ...YES, sensitive: false }); expect(await L.look(boss, id, 3, true, '', YES)).toEqual({ ok: false, reason: 'sensitive' });
    const two = await start(); await L.look(b, two, 2, true, '', YES); expect(await L.markSensitive(boss, two, 1)).toBe(false); expect(await L.markSensitive(boss, two, 2)).toBe(true); expect(await L.markSensitive(boss, two, 2)).toBe(false); expect(await L.look(boss, two, 2, true, '', YES)).toEqual({ ok: false, reason: 'sensitive' });
    const three = await live(); expect(await L.takeDown(boss, three, 'It is about debt.', true)).toEqual({ ok: true }); await L.saveLesson(a, three, 2, words(), true); expect((await L.lesson(b, three))!.sensitive).toBe(true); await expect(L.markSensitive(b, two, 2)).rejects.toThrow('forbidden');
  });
  it('F263: a yes needs every number looked at, in the words and in the sources; a lesson with none needs no tick', async () => {
    expect(L.numbersIn(words({ body: 'Page 12. In 2019, 1 2 3 men, call 9-9-9 or *120*77#, R1 500, 45', sources: 'ISBN 978-0-00-000000-2', goals: ['Do 20 a day'] }))).toEqual(['2019', '1 2 3', '9-9-9', '120*77', '1 500', '978-0-00-000000-2']);
    const id = await start(); expect((await L.lesson(b, id))!.numbers).toEqual(['2020']); for (const who of [b, boss]) { expect(await L.look(who, id, 2, true, '')).toEqual({ ok: false, reason: 'numbers' }); expect(await L.look(who, id, 2, true, '', YES)).toEqual({ ok: true }); }
    const none = await start({ sources: 'A made-up study' }); expect(await L.look(b, none, 2, true, '')).toEqual({ ok: true }); const back = await start(); expect(await L.look(b, back, 2, false, 'That is a number to call.')).toEqual({ ok: true });
  });
  it('each part only for its own role', async () => { const man = { ...a, role: 'member' }; for (const f of [L.lessonsFor(man), L.lessonsFor(boss), L.newLesson(man, 'x'), L.newLesson(boss, 'x'), L.look(man, a.accountId, 1, true, ''), L.forAdmin(a), L.lesson(man, a.accountId)]) await expect(f).rejects.toThrow('forbidden'); });
});

/** F251 (CP-04) — a community partner's lesson: typed in by an admin, never live without a professional's yes. */
describe.skipIf(!HAVE_DB)("a partner's lesson (Tier 1)", () => {
  let L: typeof import('../../src/lib/server/pro-lessons'), db: pg.Client; type Me = { accountId: string; role: string }; let pro: Me, one: Me, two: Me;
  const make = async (role: string): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [`pt_${randomBytes(4).toString('hex')}`, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id });
  const w = { title: 'Coach your son', body: 'Show up on Saturday.', sources: 'A made-up coach', goals: [], sensitive: false };
  const start = async (x = {}) => { const n = await L.newLesson(one, w.title, undefined, 'Synthetic Gym'); if (!n.ok) throw new Error(n.reason); expect(await L.saveLesson(one, n.id, 1, { ...w, ...x }, true)).toEqual({ ok: true }); return n.id; };
  beforeAll(async () => { L = await import('../../src/lib/server/pro-lessons'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [pro, one, two] = [await make('expert'), await make('admin'), await make('admin')]; return () => db.end(); });

  it('typed in, a professional says yes, an admin publishes; men see the partner and never the admin', async () => {
    const id = await start(); expect((await L.forAdmin(two)).partners.map((l) => l.id)).toContain(id); expect(await L.look(one, id, 2, true, '')).toEqual({ ok: false, reason: 'moved' }); // no way round the professional
    expect((await L.lessonsFor(pro)).toLook.find((l) => l.id === id)).toMatchObject({ author: 'Synthetic Gym', partner: 'Synthetic Gym', mine: false }); expect(await L.look(pro, id, 2, true, '', YES)).toEqual({ ok: true }); expect(await L.liveLessons(id)).toEqual([]);
    expect(await L.look(one, id, 2, true, '', YES)).toEqual({ ok: true }); expect((await L.liveLessons(id))[0]).toMatchObject({ by: 'Synthetic Gym', partner: true }); const listed = async () => (await L.partnersWithLessons()).find((p) => p.name === 'Synthetic Gym')?.lessons.some((l) => l.id === id) ?? false; expect(await listed()).toBe(true); // N121 (F253)
    await db.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [one.accountId]); expect(await L.liveLessons(id)).toHaveLength(1); await db.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [one.accountId]); // it doesn't hang on who typed it
    expect(await L.takeBack(two, id)).toBe(false); expect(await L.takeDown(two, id, 'The partner asked.')).toEqual({ ok: true }); expect(await L.liveLessons(id)).toEqual([]); expect(await listed()).toBe(false); expect(await L.saveLesson(two, id, 2, { ...w, body: 'New words.' }, true)).toEqual({ ok: true }); expect(await L.look(two, id, 3, true, '')).toEqual({ ok: false, reason: 'moved' }); // new words need a new yes
  });
  it('sent back: it counts as waiting for an admin, and nobody gets a message about a lesson he did not write', async () => {
    const id = await start(), before = await L.lessonsWaiting(); expect(await L.look(pro, id, 2, false, 'Name the club.')).toEqual({ ok: true }); expect(await L.lessonsWaiting()).toBe(before + 1); expect((await L.lesson(two, id))!.looks[0].note).toBe('Name the club.');
    const n = await import('../../src/lib/server/notifications'); expect((await n.listNotifications(one.accountId)).filter((x) => x.why === 'lesson')).toEqual([]);
  });
  it('F263: it stays when the admin who typed it in leaves; another admin still sees it and can take it down', async () => {
    const gone = await make('admin'), n = await L.newLesson(gone, w.title, undefined, 'Synthetic Gym'); if (!n.ok) throw 0; await L.saveLesson(gone, n.id, 1, w, true); await L.look(pro, n.id, 2, true, ''); expect(await L.look(two, n.id, 2, true, '')).toEqual({ ok: true });
    await db.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [gone.accountId]); const { purgeDueDeletions } = await import('../../src/lib/server/rights'); await purgeDueDeletions();
    expect((await db.query('SELECT 1 FROM operational.accounts WHERE id = $1', [gone.accountId])).rowCount).toBe(0); expect((await L.liveLessons(n.id))[0]).toMatchObject({ by: 'Synthetic Gym', partner: true }); expect((await L.forAdmin(two)).live.map((l) => l.id)).toContain(n.id);
    expect((await L.lesson(two, n.id))!.looks).toHaveLength(2); expect(await L.takeDown(two, n.id, 'The partner left.')).toEqual({ ok: true }); expect(await L.liveLessons(n.id)).toEqual([]); expect((await L.forAdmin(two)).partners.map((l) => l.id)).toContain(n.id); expect(await L.saveLesson(two, n.id, 2, w)).toEqual({ ok: true });
  });
  it('a professional cannot write one or change one, an admin cannot change a professional\'s, and a sensitive one never goes live', async () => {
    const id = await start({ sensitive: true }); await expect(L.newLesson(pro, 'x', undefined, 'Gym')).rejects.toThrow('forbidden'); for (const f of [L.takeBack(pro, id), L.dropLesson(pro, id)]) expect(await f).toBe(false);
    await L.look(pro, id, 2, true, '', YES); expect(await L.look(one, id, 2, true, '')).toEqual({ ok: false, reason: 'sensitive' });
    const own = await L.newLesson(pro, 'His own'); if (!own.ok) throw 0; expect(await L.saveLesson(one, own.id, 1, w)).toEqual({ ok: false, reason: 'moved' }); expect(await L.dropLesson(one, own.id)).toBe(false); expect(await L.lesson(one, own.id)).toBeNull();
    for (const [p, reason] of [[' ', 'no_partner'], ['x'.repeat(81), 'too_long'], ['Find me on WhatsApp', 'leads_out']]) expect(await L.newLesson(one, 'x', undefined, p)).toEqual({ ok: false, reason });
  });
});
