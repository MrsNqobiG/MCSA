import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F31 (A4, C33): the Today card. Real database. Only his own open things; each goes when it is dealt with; nothing clinical, no name of a professional. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 today SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('the Today card (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), posts: typeof import('../../src/lib/server/posts');
  let t: typeof import('../../src/lib/server/today'), rally: typeof import('../../src/lib/server/rally'), m: typeof import('../../src/lib/server/mutes'), back: typeof import('../../src/lib/server/plan-backers');
  let owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); posts = await import('../../src/lib/server/posts');
    t = await import('../../src/lib/server/today'); rally = await import('../../src/lib/server/rally'); m = await import('../../src/lib/server/mutes'); back = await import('../../src/lib/server/plan-backers');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return () => owner.end();
  });
  const man = async (role: 'member' | 'expert' = 'member') => {
    const handle = 'to_' + randomBytes(5).toString('hex');
    const r = (await id.signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return { handle, id: (await auth.getSession(r.sessionId))!.accountId };
  };
  const kinds = async (who: { id: string }, now?: Date) => (await t.today(who.id, 'member', now)).filter((i) => i.kind !== 'card').map((i) => i.kind);

  it('a new man: his welcome card, until he shares it; nothing else; and nothing of another man', async () => {
    const a = await man(), b = await man();
    expect(await t.today(a.id, 'member')).toEqual([{ kind: 'card', text: expect.any(String), at: null, href: '/welcome/card' }]);
    expect((await t.today(a.id, 'moderator')).map((i) => i.kind)).toEqual([]); // the card is a member's
    const { shareCard } = await import('../../src/lib/server/welcome');
    expect(await shareCard(a.id, false)).toEqual({ ok: true });
    expect(await t.today(a.id, 'member')).toEqual([]);
    expect((await t.today(b.id, 'member')).map((i) => i.kind)).toEqual(['card']);
  });

  it('a confirmed session within two days, with its time and never the professional; not a request, a past one or a far one', async () => {
    const a = await man(), pro = await man('expert'), at = (h: number) => new Date(Date.now() + h * 3_600_000);
    const book = (status: string, starts: Date) => owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status, starts_at) VALUES ($1, $2, 'Text', 'Mon', '10:00', $3, $4) RETURNING id`, [a.id, pro.id, status, starts]);
    await book('requested', at(5)); await book('confirmed', at(-3)); await book('confirmed', at(80)); await book('cancelled', at(6));
    expect(await kinds(a)).toEqual([]);
    const soon = (await book('confirmed', at(20))).rows[0].id as string;
    const [s] = await t.today(a.id, 'member');
    expect(s).toMatchObject({ kind: 'session', href: '/bookings/confirmation?id=' + soon });
    expect(Math.abs(Date.parse(s.at!) - at(20).getTime())).toBeLessThan(5000);
    expect(JSON.stringify(await t.today(a.id, 'member'))).not.toContain(pro.handle);
    expect(await kinds(pro)).toEqual([]); // his desk is another page
  });

  it('his crew huddle: from a day before, "on now" while it runs, gone when it ends or is closed early', async () => {
    const a = await man(), crew = 'k-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', 3, 1140, 'open', 'v0')`,
      [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8)]);
    await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [crew, a.id]);
    const wed = (h: string) => new Date(`2027-01-06T${h}:00+02:00`); // a Wednesday; the huddle is at 19:00
    expect(await kinds(a, new Date('2027-01-05T12:00:00+02:00'))).toEqual([]);
    expect(await t.today(a.id, 'member', wed('08:00'))).toContainEqual({ kind: 'huddle', text: 'Your crew huddle', at: '2027-01-06T17:00:00.000Z', href: `/crews/${crew}/huddle` });
    expect((await t.today(a.id, 'member', wed('19:05')))[0].text).toBe('Your crew huddle is on now');
    await owner.query(`INSERT INTO operational.crew_huddles (crew_id, day, closed_at) VALUES ($1, '2027-01-06', now())`, [crew]);
    expect(await kinds(a, wed('19:06'))).toEqual([]);
    expect(await kinds(a, new Date('2027-01-07T08:00:00+02:00'))).toEqual([]);
  });

  it('a note from a moderator until he opens it; a rally question until he answers', async () => {
    const a = await man(), b = await man();
    const own = (await posts.createPost({ accountId: a.id, roomId: 'father', body: 'a synthetic post' })) as { postId: string };
    await owner.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, room_id, reason) VALUES ($1, 'removal', 'post', $2, 'father', 'synthetic')`, [a.id, randomUUID()]);
    await rally.requestRally(b.id, own.postId, true);
    expect(await kinds(a)).toEqual(['notice', 'rally']);
    // he took it back, or the author muted or blocked him: nobody asks any more
    await rally.requestRally(b.id, own.postId, false);
    expect(await kinds(a)).toEqual(['notice']);
    await rally.requestRally(b.id, own.postId, true);
    for (const [on, off] of [[`INSERT INTO operational.mutes (muter_id, muted_id) VALUES ($1, $2)`, `DELETE FROM operational.mutes WHERE muter_id = $1 AND muted_id = $2`], [`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, `DELETE FROM operational.dm_blocks WHERE blocker_id = $1 AND blocked_id = $2`]]) {
      await owner.query(on, [a.id, b.id]);
      expect(await kinds(a)).toEqual(['notice']);
      await owner.query(off, [a.id, b.id]);
    }
    const got = await t.today(a.id, 'member');
    expect(got.filter((i) => i.kind !== 'card').map((i) => [i.kind, i.href])).toEqual([['notice', '/messages/notices'], ['rally', '/rally/confirm?post=' + own.postId]]);
    expect(JSON.stringify(got)).not.toContain(b.handle); // who asked is not his to see (MJ-16)
    expect(JSON.stringify(got)).not.toContain('synthetic');
    await rally.answerRally(a.id, own.postId, false);
    await owner.query(`UPDATE operational.staff_notices SET read_at = now() WHERE account_id = $1`, [a.id]);
    expect(await kinds(a)).toEqual([]);
  });

  it('men who ask to talk, and a Plan to back; a muted man\'s ask is not pushed at him', async () => {
    const a = await man(), b = await man(), c = await man();
    const ask = (from: { id: string }) => owner.query(`INSERT INTO operational.talk_requests (from_id, to_id) VALUES ($1, $2) RETURNING id`, [from.id, a.id]);
    const first = (await ask(b)).rows[0].id as string;
    expect((await t.today(a.id, 'member')).find((i) => i.kind === 'talk')).toEqual({ kind: 'talk', text: `${b.handle} asks: can we talk?`, at: null, href: '/messages/requests/' + first });
    await ask(c);
    expect((await t.today(a.id, 'member')).find((i) => i.kind === 'talk')).toMatchObject({ text: '2 men ask: can we talk?', href: '/messages' });
    await m.setMute(a.id, b.handle, true);
    expect((await t.today(a.id, 'member')).find((i) => i.kind === 'talk')?.text).toBe(`${c.handle} asks: can we talk?`);
    expect((await t.today(b.id, 'member')).find((i) => i.kind === 'talk')).toBeUndefined(); // his own ask waits on the other man
    const crew = 'k-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', 3, 1140, 'open', 'v0')`,
      [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8)]);
    for (const x of [a, c]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [crew, x.id]);
    expect((await back.askBrother(c.id, { ref: randomUUID(), to: a.handle, title: 'private words', step: 'When x, I will y.', days: 2 })).ok).toBe(true);
    const got = await t.today(a.id, 'member');
    expect(got.find((i) => i.kind === 'cosign')).toMatchObject({ text: 'A brother asks you to back his Plan', href: '/cosign' });
    expect(JSON.stringify(got)).not.toContain('private words');
  });

  it('F408 (ON-24): welcome back from his second day, with what he has not read; it never says how long he was gone', async () => {
    const a = await man(); expect(await t.hello(a.id)).toBe('');
    await owner.query(`UPDATE operational.accounts SET created_at = now() - interval '200 days' WHERE id = $1`, [a.id]); expect(await t.hello(a.id)).toBe(`Welcome back, @${a.handle}.`);
    const tell = (n: number) => owner.query(`INSERT INTO operational.notifications (account_id, kind, text) SELECT $1, 'Mentions', 'made-up' FROM generate_series(1, $2::int)`, [a.id, n]);
    await tell(1); expect(await t.hello(a.id)).toBe(`Welcome back, @${a.handle}. You have one unread notification.`);
    await tell(2); expect(await t.hello(a.id)).toContain(' You have 3 unread notifications.'); await tell(60); expect(await t.hello(a.id)).toContain(' You have 50 or more unread notifications.');
    await owner.query('UPDATE operational.notifications SET read_at = now() WHERE account_id = $1', [a.id]); expect(await t.hello(a.id)).toBe(`Welcome back, @${a.handle}.`);
  });

  it('a goal one of his men shared with him as his grootman, until he answers it; not one from a man he muted', async () => {
    const groot = await man(), a = await man();
    await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [a.id, groot.id]);
    const gm = await import('../../src/lib/server/grootman');
    const r = await gm.shareGoal(a.id, { title: 'private words', step: 'When x, I will y.', daysShowedUp: 1, consented: true });
    const seen = async () => (await t.today(groot.id, 'member')).filter((i) => i.kind === 'cosign');
    expect(await seen()).toEqual([{ kind: 'cosign', text: 'One of your men asks you to co-sign a goal', at: null, href: '/grootman/requests' }]);
    await m.setMute(groot.id, a.handle, true);
    expect(await seen()).toEqual([]);
    await m.setMute(groot.id, a.handle, false);
    if (r.ok) await gm.answerShare(groot.id, r.shareId, { as: 'declined' });
    expect(await seen()).toEqual([]);
  });
});
