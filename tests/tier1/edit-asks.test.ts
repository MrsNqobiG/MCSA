import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F227 (PR-31, PR-32, MD-16) — earlier versions go to one professional, only after a moderator who read them says yes, and never more than he read. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 edit-asks SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('earlier versions of a post, for a professional (Tier 1)', () => {
  let e: typeof import('../../src/lib/server/edit-asks'), one: typeof import('../../src/lib/server/one-post'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client;
  const account = async (role = 'member') => { const handle = 'ea_' + randomBytes(4).toString('hex');
    return { handle, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id as string }; };
  const post = async (who: string, body = 'first words') => { const room = (await owner.query(`SELECT id FROM operational.rooms WHERE NOT sensitive AND tier NOT IN ('private', 'crew') ORDER BY id LIMIT 1`)).rows[0].id;
    return (await owner.query('INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, $2, $3) RETURNING id', [who, room, body])).rows[0].id as string; };
  const edit = async (who: string, id: string, body: string) => expect((await one.editPost(who, id, body)).ok).toBe(true);
  beforeAll(async () => { [e, one, rights] = await Promise.all([import('../../src/lib/server/edit-asks'), import('../../src/lib/server/one-post'), import('../../src/lib/server/rights')]); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); }; });

  it('asked, read, sent: he gets exactly what the moderator read, not a later edit; nobody else gets it; it ends', async () => {
    const [man, pro, other, mod] = [await account(), await account('expert'), await account('expert'), await account('moderator')], id = await post(man.accountId);
    expect(await e.askForEdits(pro, id, 'to understand')).toBe('post'); // never changed: nothing to ask for
    await edit(man.accountId, id, 'second words'); await edit(man.accountId, id, 'third words');
    expect(await e.askForEdits(man, id, 'mine')).toBe('bad_request'); expect(await e.askForEdits(pro, id, ' ')).toBe('bad_request');
    expect((await Promise.all([e.askForEdits(pro, id, 'to understand'), e.askForEdits(pro, id, 'to understand')])).sort()).toEqual(['already', 'ok']);
    const [mine] = await e.myAsks(pro.accountId); expect(mine).toMatchObject({ state: 'waiting', handle: man.handle }); expect(await e.sentToMe(pro.accountId, mine.id)).toBeNull();
    expect((await e.openAsks()).find((a) => a.id === mine.id)).toMatchObject({ by: pro.handle });
    await expect(e.oneAsk(pro, mine.id)).rejects.toThrow('forbidden'); expect((await e.oneAsk(mod, mine.id))!.before.map((b) => b.body)).toEqual(['first words', 'second words']);
    expect(await e.decideAsk(pro, mine.id, true, 'x', 2)).toBe('forbidden'); expect(await e.decideAsk(mod, mine.id, true, ' ', 2)).toBe('bad_request');
    await edit(man.accountId, id, 'fourth words'); expect(await e.decideAsk(mod, mine.id, true, 'he needs it', 2)).toBe('changed');
    expect(await e.decideAsk(mod, mine.id, true, 'he needs it', 3)).toBe('ok'); expect(await e.decideAsk(mod, mine.id, false, 'again', 3)).toBe('gone');
    await edit(man.accountId, id, 'fifth words'); const got = await e.sentToMe(pro.accountId, mine.id); expect(got!.before.map((b) => b.body)).toEqual(['first words', 'second words', 'third words']); expect(got).toMatchObject({ from: mod.handle, body: 'fifth words' });
    expect(await e.sentToMe(other.accountId, mine.id)).toBeNull();
    await expect.poll(async () => (await owner.query(`SELECT event_type FROM audit.log WHERE meta->>'askId' = $1 ORDER BY id`, [mine.id])).rows.map((r) => r.event_type)).toEqual(['edits.asked', 'edits.sent']);
    const raw = (await owner.query('SELECT reason_enc, note_enc FROM operational.edit_asks WHERE id = $1', [mine.id])).rows[0]; expect(raw.reason_enc.includes('understand')).toBe(false); expect(raw.note_enc.includes('needs it')).toBe(false);
    expect((await rights.exportData(pro.accountId)).earlierVersionsYouAskedFor).toMatchObject([{ why: 'to understand', answer: 'sent' }]);
    await owner.query(`UPDATE operational.edit_asks SET ends_at = now() - interval '1 second' WHERE id = $1`, [mine.id]); expect(await e.sentToMe(pro.accountId, mine.id)).toBeNull(); expect((await e.myAsks(pro.accountId))[0].state).toBe('over');
  });

  it('no: he reads why; the man deletes his post: nothing is left to read; his own post is decided by somebody else', async () => {
    const [man, pro, mod] = [await account(), await account('expert'), await account('moderator')], id = await post(man.accountId); await edit(man.accountId, id, 'changed');
    expect(await e.askForEdits(pro, id, 'a')).toBe('ok'); let [ask] = await e.myAsks(pro.accountId); expect(await e.decideAsk(mod, ask.id, false, 'the post is clear enough', 1)).toBe('ok');
    expect((await e.myAsks(pro.accountId))[0]).toMatchObject({ state: 'refused', note: 'the post is clear enough' }); expect(await e.sentToMe(pro.accountId, ask.id)).toBeNull();
    expect(await e.askForEdits(pro, id, 'b')).toBe('ok'); [ask] = await e.myAsks(pro.accountId); expect(await e.decideAsk(mod, ask.id, true, 'fine', 1)).toBe('ok'); expect(await e.sentToMe(pro.accountId, ask.id)).not.toBeNull();
    expect((await e.myAsks(pro.accountId))[0].note).toBeNull(); // the reason for a yes stays with the team
    expect((await one.deletePost(man.accountId, id)).ok).toBe(true); expect(await e.sentToMe(pro.accountId, ask.id)).toBeNull(); expect((await e.myAsks(pro.accountId))[0].state).toBe('deleted');
    const his = await post(mod.accountId); await edit(mod.accountId, his, 'changed'); expect(await e.askForEdits(pro, his, 'c')).toBe('ok'); [ask] = await e.myAsks(pro.accountId); expect(await e.decideAsk(mod, ask.id, true, 'mine', 1)).toBe('own');
    await owner.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE id = $1`, [pro.accountId]); expect(await e.oneAsk(mod, ask.id)).toBeNull(); expect(await e.decideAsk(await account('moderator'), ask.id, true, 'late', 1)).toBe('gone');
  });

  it('a post he can\'t open himself can\'t be asked about, and he can\'t ask for ever', async () => {
    const [man, pro, mod] = [await account(), await account('expert'), await account('moderator')], id = await post(man.accountId); await edit(man.accountId, id, 'changed');
    for (let i = 0; i < 3; i++) { expect(await e.askForEdits(pro, id, 'again')).toBe('ok'); expect(await e.decideAsk(mod, (await e.myAsks(pro.accountId))[0].id, false, 'no', 1)).toBe('ok'); } expect(await e.askForEdits(pro, id, 'again')).toBe('already');
    const next = await account('expert'); await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)', [man.accountId, next.accountId]); expect(await e.askForEdits(next, id, 'why')).toBe('post');
  });
});
