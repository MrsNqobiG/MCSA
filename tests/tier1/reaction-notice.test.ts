import { beforeAll, describe, expect, it } from 'vitest';
import { randomBytes } from 'node:crypto';

/** F413 — a reaction is one line for each post, with the right number, and never takes another line's place. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 reaction-notice SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the line a reaction brings', () => {
  let id: typeof import('../../src/lib/server/identity'), re: typeof import('../../src/lib/server/reactions'), n: typeof import('../../src/lib/server/notifications'), posts: typeof import('../../src/lib/server/posts');
  const man = async (): Promise<string> => { const r = await id.signUp({ handle: 'rn_' + randomBytes(4).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }); if (!r.ok) throw new Error('signup'); return r.accountId; };
  const post = async (by: string): Promise<string> => { const r = await posts.createPost({ accountId: by, roomId: 'father', body: 'made-up words' }); if (!r.ok) throw new Error('post'); return r.postId; };
  const heard = async (who: string) => (await n.listNotifications(who)).map((x) => ({ text: x.text, unread: x.unread }));
  const quiet = () => new Promise((r) => setTimeout(r, 400));
  beforeAll(async () => {
    [id, re, n, posts] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/reactions'), import('../../src/lib/server/notifications'), import('../../src/lib/server/posts')]);
  });

  it('eight men at the same moment: one line, and it says eight', async () => {
    const me = await man(), men = await Promise.all(Array.from({ length: 8 }, man));
    for (let i = 0; i < 4; i++) { const p = await post(me); await Promise.all(men.map((m) => re.setReaction(m, p, 'respect', true))); await quiet(); }
    expect((await heard(me)).map((x) => x.text.split(' ')[0])).toEqual(['8', '8', '8', '8']);
  });

  it('the line that his rally opened stays when a man reacts after it', async () => {
    const [me, bro] = await Promise.all([man(), man()]), p = await post(me);
    await n.notify(me, 'Rooms', n.lines.rallyOpened(), p, 'your_rally'); await re.setReaction(bro, p, 'respect', true); await quiet();
    const all = (await heard(me)).map((x) => x.text); expect(all).toHaveLength(2); expect(all).toContain(n.lines.rallyOpened());
  });

  it('pressing the same one again is no news, a new man is; his own reaction tells him nothing', async () => {
    const [me, bro, other] = await Promise.all([man(), man(), man()]), p = await post(me);
    await re.setReaction(me, p, 'respect', true); await quiet(); expect(await heard(me)).toEqual([]);
    await re.setReaction(bro, p, 'respect', true); await quiet(); await n.markAllRead(me);
    await re.setReaction(bro, p, 'respect', true); await quiet(); expect((await heard(me)).map((x) => [x.text.split(' ')[0], x.unread])).toEqual([['1', false]]);
    await re.setReaction(other, p, 'solidarity', true); await quiet(); expect((await heard(me)).map((x) => [x.text.split(' ')[0], x.unread])).toEqual([['2', true]]);
  });
});
