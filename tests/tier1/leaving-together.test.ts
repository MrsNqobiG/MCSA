// L840: L830, L831, L833 to L837 joined. One man, one planned deletion: what goes on, what is refused and what ended must agree. Real database.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 leaving-together SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a man whose deletion is planned, and his crew brother', async () => {
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); if (HAVE_DB) await owner.connect();
  const [{ signUp }, rights, posts, dm, talk, plans, { cosignState }] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/rights'), import('../../src/lib/server/posts'), import('../../src/lib/server/dm'), import('../../src/lib/server/talk'), import('../../src/lib/server/plan-backers'), import('../../src/lib/plans.js')]);
  const crews: string[] = []; afterAll(async () => { for (const k of crews) await owner.query('DELETE FROM operational.rooms WHERE id = $1', [k]); await owner.end(); });
  type Man = { id: string; handle: string };
  const man = async (): Promise<Man> => { const handle = 'lt_' + randomBytes(5).toString('hex'), r = await signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error(r.reason); return { id: r.accountId, handle }; };
  const say = (m: Man, body: string, parentId?: string) => posts.createPost({ accountId: m.id, roomId: 'father', body, parentId });
  const plan = (from: Man, to: Man, title: string, ref = randomUUID()) => plans.askBrother(from.id, { ref, to: to.handle, title, step: 'On Sunday I will.', days: 3 });

  it('they go on writing to each other; he can\'t post, reply or share; the Plans between them ended, both ways; a cancel opens it, with nothing shared again by itself', async () => {
    const [a, b] = [await man(), await man()], crew = 'k-' + randomBytes(5).toString('hex'); crews.push(crew);
    await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Test crew', '', 'crew', true)`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Test crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 0, 960)`, [crew]);
    for (const m of [a, b]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [crew, m.id]);
    await say(a, 'one'); const top = await say(a, 'two') as { ok: true; postId: string }; expect(top.ok).toBe(true);
    const t = await dm.openThread(a.id, b.handle); let thread: string;
    if (t.ok) thread = t.threadId; else { const q = await talk.ask(a.id, b.handle, ''); expect(q).toMatchObject({ ok: true }); thread = (await talk.answer(b.id, (q as { requestId: string }).requestId, 'yes') as { threadId: string }).threadId; }
    const ref = randomUUID(); expect(await plan(a, b, 'His plan', ref)).toMatchObject({ ok: true }); expect(await plan(b, a, 'The brother\'s plan')).toMatchObject({ ok: true });
    const [toB] = await plans.askedOfMe(b.id), [toA] = await plans.askedOfMe(a.id); expect([toB?.title, toA?.title]).toEqual(['His plan', 'The brother\'s plan']);

    await rights.requestDeletion(a.id, randomBytes(8).toString('hex'));
    // what ended
    expect(await plans.askedOfMe(b.id)).toEqual([]); expect(await plans.askedOfMe(a.id)).toEqual([]); expect(await plans.openAsk(b.id, toB.id)).toBeNull(); expect(await plans.openAsk(a.id, toA.id)).toBeNull();
    expect((await plans.myBackers(b.id)).map((x) => [x.ended, x.by])).toEqual([[true, null]]); expect(cosignState({ title: 'His plan', ref }, await plans.myBackers(a.id)).state, 'he ended it himself, so nothing says it ended without him').toBe('none');
    // what is refused
    for (const r of [await say(a, 'three'), await say(a, 'a reply', top.postId), await plan(a, b, 'Another')]) expect(r).toMatchObject({ ok: false, reason: 'leaving' });
    expect(await plan(b, a, 'Another')).toMatchObject({ ok: false });
    // what goes on, both ways
    expect(await dm.send(b.id, thread, 'are you well?')).toMatchObject({ ok: true }); expect((await dm.threads(a.id)).find((x) => x.id === thread)?.last).toBe('are you well?');
    expect(await dm.send(a.id, thread, 'I am')).toMatchObject({ ok: true }); expect((await dm.threads(b.id)).find((x) => x.id === thread)?.last).toBe('I am');
    // the other man posts as always
    expect(await say(b, 'four')).toMatchObject({ ok: true });

    await rights.cancelDeletion(a.id);
    expect(await say(a, 'five')).toMatchObject({ ok: true }); expect(await plans.askedOfMe(b.id)).toEqual([]); expect(await plan(a, b, 'His plan', ref)).toMatchObject({ ok: true }); expect(await plans.askedOfMe(b.id)).toHaveLength(1);
    expect((await dm.messages(a.id, thread))?.messages.map((m) => m.body).slice(-2)).toEqual(['are you well?', 'I am']);
  });
});
