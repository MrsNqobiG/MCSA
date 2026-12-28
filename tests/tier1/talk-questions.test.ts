// F387 (BM-16, MD-28): a question ahead of a live talk. Who may see what, and what the limits hold. Real database.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 talk-questions SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F387: a question ahead of a talk', async () => {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await db.connect();
  afterAll(() => db.end());
  const { signUp } = await import('../../src/lib/server/identity');
  const q = await import('../../src/lib/server/talk-questions');
  const person = async (role = 'member') => {
    const r = await signUp({ handle: 'tq_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: role === 'expert' ? 'expert' : 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    await db.query(`UPDATE operational.accounts SET role = $2, expert_status = CASE WHEN $2 = 'expert' THEN 'verified' ELSE expert_status END WHERE id = $1`, [r.accountId, role]);
    return { accountId: r.accountId, role };
  };
  const talk = async (author: string, starts = '3 days', questions = true) => {
    const t = (await db.query(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record, status) VALUES ($1, 'A synthetic talk', 'Something to talk about', now() + $2::interval, 45, 'audio', 'A written copy', $3, false, 'scheduled') RETURNING id`, [author, starts, questions])).rows[0].id;
    return (await db.query(`INSERT INTO operational.events (kind, title, about, host, starts_at, ends_at, talk_id) VALUES ('talk', 'A synthetic talk', 'Something to talk about', 'A host', now() + $1::interval, now() + $1::interval + interval '45 minutes', $2) RETURNING id`, [starts, t])).rows[0].id as string;
  };
  const say = (man: { accountId: string }, e: string, words: string, ref = randomUUID()) => q.ask(man.accountId, e, words, ref);
  const mine = async (man: { accountId: string }, e: string) => (await q.askPage(man.accountId, e))!.mine;

  it('goes from the man to a moderator to the professional, without his name, and his words are not readable in the table', async () => {
    const [pro, man, mod] = [await person('expert'), await person(), await person('moderator')], e = await talk(pro.accountId), words = 'How do I start again with my son? ' + randomBytes(4).toString('hex');
    expect(await say(man, e, words)).toEqual({ ok: true });
    expect((await db.query('SELECT words_enc FROM operational.talk_questions WHERE event_id = $1', [e])).rows[0].words_enc.toString('utf8')).not.toContain('my son');
    expect(await q.forSpeaker(pro, e)).toMatchObject({ words: [], waiting: 1 });
    const list = await q.toRead(mod), one = list.items.find((x) => x.words === words)!;
    expect(JSON.stringify(list.items)).not.toContain(man.accountId); expect(Object.keys(one).sort()).toEqual(['from', 'id', 'talk', 'words']); expect(list.authors).toContain(man.accountId);
    expect(await q.decide(mod, one.id, 'through')).toBe('ok'); expect(await q.decide(mod, one.id, 'help')).toBe('gone'); // answered once
    const seen = await q.forSpeaker(pro, e); expect(seen).toMatchObject({ words: [words], waiting: 0 }); expect(Object.keys(seen!).sort()).toEqual(['from', 'title', 'waiting', 'words']);
    expect((await mine(man, e))[0]).toMatchObject({ state: 'through', words });
    // he takes it back: gone for the professional too
    expect(await q.takeBack((await person()).accountId, e, one.id)).toBe(false); expect(await q.takeBack(man.accountId, e, one.id)).toBe(true); expect((await q.forSpeaker(pro, e))!.words).toEqual([]);
  });
  it('held and "he may need help" never reach the professional, and the log does not say which it was', async () => {
    const [pro, a, b, mod] = [await person('expert'), await person(), await person(), await person('moderator')], e = await talk(pro.accountId);
    await say(a, e, 'What about my neighbour?'); await say(b, e, 'I cannot carry this.');
    const id = async (m: { accountId: string }) => (await mine(m, e))[0].id;
    expect(await q.decide(mod, await id(a), { held: 'person' })).toBe('ok'); expect(await q.decide(mod, await id(b), 'help')).toBe('ok');
    expect(await q.forSpeaker(pro, e)).toMatchObject({ words: [], waiting: 0 });
    expect((await mine(a, e))[0]).toMatchObject({ state: 'held', why: 'person' }); expect((await mine(b, e))[0]).toMatchObject({ state: 'help', why: null });
    const log = JSON.stringify((await db.query(`SELECT * FROM audit.events WHERE event_type = 'talk.question_decided' OR event_type LIKE 'moderate.q%'`).catch(() => ({ rows: [] }))).rows); expect(log).not.toMatch(/help|held|carry/);
    const told = (await db.query(`SELECT account_id, text FROM operational.notifications WHERE account_id = ANY($1::uuid[])`, [[a.accountId, b.accountId]])).rows; expect(new Set(told.map((t) => t.text)).size).toBeLessThanOrEqual(1);
  });
  it('only moderators read, a moderator never his own, and only his own talk opens for a professional', async () => {
    const [pro, other, mod, mod2] = [await person('expert'), await person('expert'), await person('moderator'), await person('moderator')], e = await talk(pro.accountId), words = 'Mine ' + randomBytes(4).toString('hex');
    await say(mod, e, words); const id = (await mine(mod, e))[0].id;
    const own = await q.toRead(mod); expect(own.items.some((x) => x.words === words)).toBe(false); expect(own.own).toBeGreaterThan(0);
    expect(await q.decide(mod, id, 'through')).toBe('gone'); expect(await q.decide(pro, id, 'through')).toBe('forbidden'); await expect(q.toRead(pro)).rejects.toThrow('forbidden');
    expect(await q.decide(mod2, id, 'through')).toBe('ok');
    expect(await q.forSpeaker(other, e)).toBeNull(); await expect(q.forSpeaker(mod, e)).rejects.toThrow('forbidden');
  });
  it('three a man a talk, also when he presses at the same moment; the same one sent again lands once', async () => {
    const [pro, man] = [await person('expert'), await person()], e = await talk(pro.accountId), ref = randomUUID();
    expect(await Promise.all([say(man, e, 'Once', ref), say(man, e, 'Once', ref)])).toEqual([{ ok: true }, { ok: true }]); expect(await mine(man, e)).toHaveLength(1);
    const many = await Promise.all([1, 2, 3, 4].map((n) => say(man, e, `Question ${n}`))); expect(many.filter((r) => r.ok)).toHaveLength(2); expect(await mine(man, e)).toHaveLength(3);
    expect(await say(man, e, 'Once', ref)).toEqual({ ok: true }); expect(await say(man, e, 'One more')).toEqual({ ok: false, reason: 'most' });
  });
  it('says no to an empty, long or leading question, to his own talk, and once it started, is off or takes none', async () => {
    const [pro, man] = [await person('expert'), await person()], e = await talk(pro.accountId), no = async (event: string, w: string, who = man) => { const r = await say(who, event, w); return r.ok ? 'sent' : r.reason; };
    expect(await no(e, '  ')).toBe('empty'); expect(await no(e, 'a'.repeat(301))).toBe('long'); expect(await no(e, 'Write to me@example.org')).toBe('leads_out'); expect(await no(e, 'Hello', pro)).toBe('own');
    expect(await no(await talk(pro.accountId, '-10 minutes'), 'Too late')).toBe('closed'); const none = await talk(pro.accountId, '3 days', false); expect(await no(none, 'Hello')).toBe('closed'); expect(await q.askPage(man.accountId, none)).toBeNull();
    await db.query(`UPDATE operational.events SET off_at = now(), off_reason = 'Synthetic' WHERE id = $1`, [e]); expect(await no(e, 'Hello')).toBe('closed');
  });
  it('is in his own file, and goes a week after the talk', async () => {
    const [pro, man] = [await person('expert'), await person()], e = await talk(pro.accountId); await say(man, e, 'In my file');
    expect(await q.questionsExport(man.accountId)).toMatchObject([{ talk: 'A synthetic talk', question: 'In my file', answer: null }]);
    await q.forgetQuestions(); expect(await mine(man, e)).toHaveLength(1);
    await db.query(`UPDATE operational.events SET starts_at = now() - interval '8 days', ends_at = now() - interval '7 days 1 hour' WHERE id = $1`, [e]);
    expect((await mine(man, e))[0].state).toBe('unread'); await q.forgetQuestions(); expect(await mine(man, e)).toHaveLength(0);
  });
});
