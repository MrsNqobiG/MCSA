import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes } from 'node:crypto';

/** N32 (L1116): a kind he switched off is never written; the rest still arrive; another man's switch changes nothing. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
describe.skipIf(!HAVE_DB)('kinds of notification (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), n: typeof import('../../src/lib/server/notifications'), k: typeof import('../../src/lib/server/notification-kinds'), posts: typeof import('../../src/lib/server/posts'), reactions: typeof import('../../src/lib/server/reactions'), rights: typeof import('../../src/lib/server/rights');
  let route: Record<'GET' | 'POST', (e: unknown) => Promise<Response>>;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); n = await import('../../src/lib/server/notifications'); k = await import('../../src/lib/server/notification-kinds'); posts = await import('../../src/lib/server/posts'); reactions = await import('../../src/lib/server/reactions'); rights = await import('../../src/lib/server/rights');
    route = await import('../../src/routes/api/notifications/kinds/+server') as never;
  });
  const man = async () => ((await id.signUp({ handle: 'nk_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { accountId: string }).accountId;
  const post = (who: string | null, body: unknown) => route.POST({ locals: { session: who ? { accountId: who } : null }, request: new Request('https://localhost/', { method: 'POST', body: JSON.stringify(body) }) });
  const texts = async (who: string) => (await n.listNotifications(who)).map((x) => x.text);

  it('off means never written; what has no switch still comes; on again, it comes again', async () => {
    const a = await man(), b = await man();
    expect((await post(a, { kind: 'brothers', on: false })).status).toBe(200);
    for (const who of [a, b]) { await n.notify(who, 'Mentions', 'a shoutout', null, 'shoutout'); await n.notify(who, 'System', 'a decision', null, 'staff_notice'); }
    expect(await texts(a)).toEqual(['a decision']);
    expect((await texts(b)).sort()).toEqual(['a decision', 'a shoutout']);
    await post(a, { kind: 'brothers', on: true });
    await n.notify(a, 'Mentions', 'a shoutout', null, 'shoutout');
    expect(await texts(a)).toContain('a shoutout');
  });

  it('Respect on his post stays quiet too, also when an older line would have been made new again', async () => {
    const a = await man(), b = await man(), c = await man();
    const p = (await posts.createPost({ accountId: a, roomId: 'father', body: 'one' })) as { postId: string };
    await reactions.setReaction(b, p.postId, 'respect', true);
    await expect.poll(async () => (await texts(a)).length).toBe(1);
    await n.markAllRead(a); await k.setKind(a, 'posts', false);
    await reactions.setReaction(c, p.postId, 'respect', true); await new Promise((r) => setTimeout(r, 300));
    expect((await n.listNotifications(a)).map((x) => x.unread)).toEqual([false]);
  });

  it('two switches at once both hold; repeats change nothing; a made-up kind and a signed-out phone are refused; it is in his copy', async () => {
    const a = await man();
    await Promise.all([post(a, { kind: 'crew', on: false }), post(a, { kind: 'challenges', on: false }), post(a, { kind: 'crew', on: false })]);
    expect(await k.kindsOff(a)).toEqual(['crew', 'challenges']);
    expect((await post(a, { kind: 'staff_notice', on: false })).status).toBe(400);
    expect((await post(null, { kind: 'crew', on: true })).status).toBe(401);
    expect(await k.kindsOff(a)).toEqual(['crew', 'challenges']);
    expect(JSON.stringify(await rights.exportData(a))).toContain('"notificationsSwitchedOff":["');
  });
});
