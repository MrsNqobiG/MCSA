import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import community from '../../config/crews-community.v0.json';

/**
 * L834 — operator, 16 Dec 2026, no. 5 ("any community write" is refused while a deletion is planned) and 26 Dec 2026, "Refuse them all":
 * reactions, stickers, crews, challenges, welcomes and what goes with them. Through the real routes, on the real database.
 * Taking something back, leaving a crew, blocking and reporting go on. Private messages go on too ("Keep private messages").
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 no-community-writes-while-leaving SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('no community actions while his deletion is planned (L834)', () => {
  type Man = { accountId: string; handle: string; role: string };
  type Call = (e: never) => Response | Promise<Response>;
  type Try = [route: string, method: string, body: unknown, params?: Record<string, string>];
  let id: typeof import('../../src/lib/server/identity'), rights: typeof import('../../src/lib/server/rights'), posts: typeof import('../../src/lib/server/posts');
  let op: pg.Pool;
  const routes = import.meta.glob('../../src/routes/api/**/+server.ts') as Record<string, () => Promise<Record<string, Call>>>;

  const join = async (): Promise<Man> => {
    const handle = 'NC_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, true, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle, role: 'member' };
  };
  const call = async (who: Man, [route, method, body, params = {}]: Try) => {
    const url = new URL('https://x.test/api');
    const mod = await routes[`../../src/routes/api/${route}/+server.ts`]();
    const r = await mod[method]({
      locals: { session: who }, params, url, getClientAddress: () => '10.0.0.9', setHeaders: () => {},
      request: new Request(url, { method, ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }) })
    } as never);
    return { status: r.status, body: await r.json() };
  };
  const n = async (sql: string, args: unknown[]) => Number((await op.query(sql, args)).rows[0].n);
  const post = async (m: Man) => ((await posts.createPost({ accountId: m.accountId, roomId: 'father', body: 'his post' })) as { postId: string }).postId;
  const picks = { theme: 'fatherhood', language: 'Afrikaans', time: community.crews.times[2], province: null };
  const crew = 'k-0000000000', any = randomUUID();

  beforeAll(async () => {
    [id, rights, posts] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/rights'), import('../../src/lib/server/posts')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('each one is refused with the reason and the help link, nothing is stored, and a cancel opens them again', async () => {
    const man = await join(), other = await join();
    const his = await post(other);
    expect((await call(other, ['welcome', 'POST', { share: true, rooms: false }])).body.ok).toBe(true);
    const tries: Try[] = [
      ['posts/[id]/react', 'POST', { kind: 'respect', on: true }, { id: his }],
      ['posts/[id]/sticker', 'POST', { category: 'Respect', number: 1 }, { id: his }],
      ['welcome', 'POST', { welcome: other.handle }],
      ['welcome', 'POST', { share: true, rooms: false }],
      ['crews', 'POST', { ...picks, name: 'Crew ' + randomBytes(3).toString('hex'), agreed: true }],
      ['crews/match', 'POST', picks],
      ['crews/[id]/member', 'POST', { agreed: true }, { id: crew }],
      ['crews/[id]/merge', 'POST', { to: crew, agreed: true }, { id: crew }],
      ['crews/[id]/nudge', 'POST', { handle: other.handle }, { id: crew }],
      ['crews/[id]/goal', 'POST', { goal: 'walk' }, { id: crew }],
      ['crews/[id]/goal', 'POST', { done: true }, { id: crew }],
      ['crews/[id]/awards', 'POST', { picks: [] }, { id: crew }],
      ['challenges', 'POST', { from: 'father', to: 'money', theme: 'braai' }],
      ['challenges/[id]', 'POST', { act: 'accept' }, { id: 'ch-0000000000' }],
      ['challenges/[id]', 'POST', { play: null, cheer: 'from' }, { id: 'ch-0000000000' }],
      ['pass-it-down/[id]/helpful', 'POST', { on: true }, { id: any }],
      ['rally/[postId]', 'POST', { on: true }, { postId: his }],
      ['rally/[postId]/answer', 'POST', { yes: true }, { postId: his }]
    ];
    await rights.requestDeletion(man.accountId);
    for (const t of tries) {
      const r = await call(man, t);
      expect(r, `${t[0]} ${JSON.stringify(t[2])}`).toEqual({ status: 409, body: { ok: false, reason: 'leaving', helpUrl: '/help' } });
    }
    for (const table of ['reactions', 'post_stickers', 'welcome_cards', 'crew_waits', 'crew_members']) expect(await n(`SELECT count(*) n FROM operational.${table} WHERE account_id = $1`, [man.accountId]), table).toBe(0);
    expect(await n(`SELECT count(*) n FROM operational.welcome_says WHERE from_id = $1`, [man.accountId])).toBe(0);

    await rights.cancelDeletion(man.accountId);
    for (const t of tries) expect((await call(man, t)).body.reason, t[0]).not.toBe('leaving');
    expect(await n(`SELECT count(*) n FROM operational.reactions WHERE account_id = $1`, [man.accountId])).toBe(1);
    expect(await n(`SELECT count(*) n FROM operational.post_stickers WHERE account_id = $1`, [man.accountId])).toBe(1);
  });

  it('taking something back, leaving a crew, blocking and reporting go on', async () => {
    const man = await join(), other = await join();
    const his = await post(other);
    expect((await call(man, ['posts/[id]/react', 'POST', { kind: 'respect', on: true }, { id: his }])).body.ok).toBe(true);
    expect((await call(man, ['welcome', 'POST', { share: true, rooms: false }])).body.ok).toBe(true);
    await rights.requestDeletion(man.accountId);
    for (const t of [
      ['posts/[id]/react', 'POST', { kind: 'respect', on: false }, { id: his }],
      ['welcome', 'POST', { share: false, rooms: false }],
      ['crews/match', 'DELETE', undefined],
      ['dm', 'POST', { block: other.handle, on: true }],
      ['reports', 'POST', { kind: 'post', ref: his, reason: 'Harassment' }]
    ] as Try[]) expect((await call(man, t)).body, `${t[0]} ${JSON.stringify(t[2])}`).toMatchObject({ ok: true });
    expect(await n(`SELECT count(*) n FROM operational.reactions WHERE account_id = $1`, [man.accountId])).toBe(0);
    for (const t of [ // nothing to undo here, so "not found": never the refusal
      ['crews/[id]/member', 'DELETE', undefined, { id: crew }], ['crews/[id]/goal', 'POST', { done: false }, { id: crew }], ['crews/[id]/merge', 'POST', { stay: true }, { id: crew }],
      ['challenges/[id]', 'POST', { act: 'hide' }, { id: 'ch-0000000000' }], ['challenges/[id]', 'POST', { play: null, cheer: null }, { id: 'ch-0000000000' }],
      ['pass-it-down/[id]/helpful', 'POST', { on: false }, { id: any }], ['rally/[postId]', 'POST', { on: false }, { postId: his }], ['rally/[postId]/answer', 'POST', { yes: false }, { postId: his }]
    ] as Try[]) expect((await call(man, t)).body.reason, `${t[0]} ${JSON.stringify(t[2])}`).not.toBe('leaving');
  });

  it('his private messages still go; a block still ends it', async () => {
    const man = await join(), other = await join();
    const thread = (await op.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) RETURNING id`, [man.accountId, other.accountId])).rows[0].id as string;
    await rights.requestDeletion(man.accountId);
    const sent = await call(man, ['dm/[id]', 'POST', { body: 'I am leaving, thank you' }, { id: thread }]);
    expect(sent.body).toMatchObject({ ok: true });
    expect((await call(man, ['dm/[id]/messages/[message]', 'PATCH', { body: 'I am leaving. Thank you' }, { id: thread, message: sent.body.id }])).body.ok).toBe(true);
    // on main the other man can open it, but his inbox leaves a man who is leaving out and he can't answer: a question for the operator (L834)
    expect((await call(other, ['dm/[id]', 'GET', undefined, { id: thread }])).body.messages.map((m: { body: string }) => m.body)).toEqual(['I am leaving. Thank you']);
    await call(other, ['dm', 'POST', { block: man.handle, on: true }]);
    expect((await call(man, ['dm/[id]', 'POST', { body: 'again' }, { id: thread }])).body).toMatchObject({ ok: false, reason: 'unavailable' });
  });
});
