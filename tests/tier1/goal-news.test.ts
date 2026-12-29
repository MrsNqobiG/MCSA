import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F440 (GM-22) — a man shows the grootman who co-signed his goal how it is going, by his own press only. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 goal-news SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('how a co-signed goal is going', () => {
  let id: typeof import('../../src/lib/server/identity'), G: typeof import('../../src/lib/server/grootman'), N: typeof import('../../src/lib/server/goal-news'), n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights');
  let op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'N_' + randomBytes(5).toString('hex'), r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed'); return { id: r.accountId, handle };
  };
  const pair = async (man: Man, g: Man) => (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string;
  const shared = async (sign = true) => {
    const [man, g] = [await join(), await join()], m = await pair(man, g), s = await G.shareGoal(man.id, { title: 'Walk more', step: 'When I wake, I will walk.', daysShowedUp: 2, consented: true });
    if (!s.ok) throw new Error('share failed'); if (sign) expect(await G.answerShare(g.id, s.shareId, { as: 'cosigned' })).toEqual({ ok: true });
    return { man, g, m, s: s.shareId };
  };
  const seen = async (g: Man, m: string) => (await G.menteeShares(g.id, m))!.shares[0];
  const heard = async (g: Man) => (await n.listNotifications(g.id)).filter((k) => k.why === 'goalNews').length;
  beforeAll(async () => {
    [id, G, N, n, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman'), import('../../src/lib/server/goal-news'), import('../../src/lib/server/notifications'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('his press shows the days, how it stands and his line; a new one takes its place; the days from the first share stay', async () => {
    const { man, g, m, s } = await shared(); expect((await seen(g, m)).news).toBeNull();
    expect(await N.showGoal(man.id, s, { days: 5, stands: 'going', line: ' Mornings are easier ' })).toBe(true);
    expect(await seen(g, m)).toMatchObject({ daysShowedUp: 2, news: { days: 5, stands: 'going', line: 'Mornings are easier' } });
    expect(await N.showGoal(man.id, s, { days: 6, stands: 'paused', line: '' })).toBe(true); expect((await seen(g, m)).news).toMatchObject({ days: 6, stands: 'paused', line: null }); // the old line is gone, not kept
    expect(await N.myGoal(man.id, s)).toMatchObject({ title: 'Walk more', by: g.handle, news: { days: 6 } });
    await expect.poll(() => heard(g)).toBe(1); await new Promise((r) => setTimeout(r, 300)); expect(await heard(g)).toBe(1); // once a day, however often
    expect((await n.listNotifications(g.id)).find((k) => k.why === 'goalNews')).toMatchObject({ href: '/grootman/requests' });
  });

  it('his words are stored encrypted, are in his own copy, and never in the log', async () => {
    const { man, s } = await shared(); await N.showGoal(man.id, s, { days: 1, stands: 'going', line: 'Synthetic line' });
    const raw = (await op.query('SELECT news_enc, news_wording FROM operational.goal_shares WHERE id = $1', [s])).rows[0]; expect(raw.news_enc.includes(Buffer.from('Synthetic line'))).toBe(false); expect(raw.news_wording).toBe('goal-news-v0');
    expect(JSON.stringify(await rights.exportData(man.id))).toContain('Synthetic line');
    const audit = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT }); expect(JSON.stringify((await audit.query(`SELECT meta FROM audit.log WHERE event_type = 'goal.shown' ORDER BY id DESC LIMIT 5`)).rows)).not.toMatch(/Synthetic|Walk/); await audit.end();
  });

  it('he takes it back; the grootman sees only what he co-signed; stopping the share takes everything', async () => {
    const { man, g, m, s } = await shared(); await N.showGoal(man.id, s, { days: 5, stands: 'reached', line: 'x' });
    expect(await N.hideGoal(g.id, s)).toBe(false); expect(await N.hideGoal(man.id, s)).toBe(true); expect(await N.hideGoal(man.id, s)).toBe(false);
    expect(await seen(g, m)).toMatchObject({ daysShowedUp: 2, news: null }); expect((await op.query('SELECT news_enc FROM operational.goal_shares WHERE id = $1', [s])).rows[0].news_enc).toBeNull();
    await N.showGoal(man.id, s, { days: 5, stands: 'going', line: '' }); expect(await G.stopSharing(man.id, s)).toBe(true); expect((await G.menteeShares(g.id, m))!.shares).toEqual([]);
  });

  it('nobody else can show it, and there must be somebody to show it to: not before the co-sign, not after the pairing ends', async () => {
    const { man, g, m, s } = await shared(false), news = { days: 5, stands: 'going' as const, line: '' };
    expect(await N.showGoal(man.id, s, news)).toBe(false); expect(await N.myGoal(man.id, s)).toBeNull();
    await expect(op.query(`UPDATE operational.goal_shares SET news_at = now(), news_days = 1, news_state = 'going', news_wording = 'x' WHERE id = $1`, [s])).rejects.toThrow(/goal_shares_news_after_cosign/);
    await G.answerShare(g.id, s, { as: 'cosigned' }); const other = await join(); for (const x of [g, other]) { expect(await N.showGoal(x.id, s, news)).toBe(false); expect(await N.myGoal(x.id, s)).toBeNull(); }
    expect(await N.showGoal(man.id, 'not-an-id', news)).toBe(false);
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [m]); expect(await N.showGoal(man.id, s, news)).toBe(false); expect(await N.myGoal(man.id, s)).toBeNull();
  });
});
