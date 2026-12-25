import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F199 (ON-21 to ON-23): three different men within 7 days; never himself, never twice, never shown who; blocks and mutes as in the feed. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 avatar vote SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F199: the brothers say yes to a new avatar (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), v: typeof import('../../src/lib/server/avatar-vote'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Pool;
  const join = async (): Promise<string> => {
    const r = await id.signUp({ handle: 'V_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r.accountId;
  };
  const asked = async (who: string) => { expect(await v.ask(who)).toEqual({ ok: true }); return (await owner.query('SELECT id FROM operational.avatar_asks WHERE account_id = $1 AND ended_at IS NULL', [who])).rows[0].id as string; };
  const sees = async (who: string, ask: string): Promise<boolean> => {
    for (let after: string | undefined; ;) { const p = await v.openAsks(who, after); if (p.asks.some((x) => x.id === ask)) return true; if (!p.more) return false; after = p.asks.at(-1)!.id; }
  };
  const told = async (who: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = 'avatar_vote'`, [who])).rows.map((r) => r.text as string);
  const state = async (who: string) => (await v.myAsk(who)).state;
  beforeAll(async () => {
    [id, v, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/avatar-vote'), import('../../src/lib/server/rights')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
  });

  it('passes on the third different man, once, and he is told without a name or a number', async () => {
    const him = await join(), men = await Promise.all([join(), join(), join(), join()]), k = await asked(him);
    expect(await v.sayYes(him, k)).toEqual({ ok: false, reason: 'not_found' }); // never for himself
    for (let i = 0; i < 4; i++) expect((await v.sayYes(men[0], k)).ok).toBe(true); // the same man four times is one yes
    await v.sayYes(men[1], k);
    expect(await state(him)).toBe('open');
    await Promise.all([v.sayYes(men[2], k), v.sayYes(men[3], k)]); // two at the same moment
    expect(await state(him)).toBe('yes');
    await new Promise((r) => setTimeout(r, 150));
    expect(await told(him)).toHaveLength(1);
    expect(JSON.stringify([await v.myAsk(him), await told(him)])).not.toMatch(/V_[0-9a-f]{10}|"(yes|votes|count)":/);
    expect(await sees(await join(), k)).toBe(false); // closed: nobody is asked any more
    expect(await v.ask(him)).toEqual({ ok: false, reason: 'already' }); // his yes waits until he can use it
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [men[1]]);
    expect(await state(him)).toBe('yes'); // a man who leaves later does not take it back
  });

  it('after 7 days it ends, he is told once, and he may ask again', async () => {
    const him = await join(), men = await Promise.all([join(), join(), join()]), k = await asked(him);
    const days = (await owner.query('SELECT extract(epoch FROM closes_at - asked_at) / 86400 AS d FROM operational.avatar_asks WHERE id = $1', [k])).rows[0].d;
    expect(Number(days)).toBe(7);
    await v.sayYes(men[0], k); await v.sayYes(men[1], k);
    await owner.query(`UPDATE operational.avatar_asks SET asked_at = asked_at - interval '8 days', closes_at = now() - interval '1 second' WHERE id = $1`, [k]);
    expect(await v.sayYes(men[2], k)).toEqual({ ok: false, reason: 'not_found' }); // too late
    expect(await state(him)).toBe('not_this_time');
    await v.endAsks(); await v.endAsks();
    expect(await told(him)).toHaveLength(1);
    expect(await state(him)).toBe('not_this_time');
    const again = await asked(him);
    await v.sayYes(men[2], again);
    expect(await state(him)).toBe('open'); // the old yeses do not count towards the new one
  });

  it('one open ask at a time; he can take it back', async () => {
    const him = await join(), k = await asked(him), b = await join();
    expect(await v.ask(him)).toEqual({ ok: false, reason: 'already' });
    expect(await v.takeBack(b)).toEqual({ ok: false, reason: 'not_found' });
    expect(await v.takeBack(him)).toEqual({ ok: true });
    expect([await state(him), await sees(b, k)]).toEqual(['none', false]);
  });

  it('blocks work both ways, a mute takes it off his list, staff and men who are leaving neither ask nor answer', async () => {
    const him = await join(), k = await asked(him), [blocked, blocker, muter, staff, leaving, plain] = await Promise.all([join(), join(), join(), join(), join(), join()]);
    await owner.query('INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2), ($3, $1)', [him, blocked, blocker]);
    await owner.query('INSERT INTO operational.mutes (muter_id, muted_id) VALUES ($1, $2)', [muter, him]);
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [staff]);
    await owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [leaving]);
    expect(await Promise.all([blocked, blocker, muter, plain].map((m) => sees(m, k)))).toEqual([false, false, false, true]);
    expect([await v.sayYes(blocked, k), await v.sayYes(blocker, k), await v.sayYes(staff, k), await v.sayYes(leaving, k)].map((r) => r.ok)).toEqual([false, false, false, false]);
    expect(await v.ask(staff)).toEqual({ ok: false, reason: 'forbidden' });
    await owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [him]);
    expect(await sees(plain, k)).toBe(false);
  });

  it('his data copy has his own asks and his own yeses, and nobody else', async () => {
    const him = await join(), b = await join(), k = await asked(him);
    await v.sayYes(b, k);
    const [his, bs] = [await rights.exportData(him), await rights.exportData(b)] as unknown as { avatarVote: { asked: unknown[]; yesYouGave: unknown[] } }[];
    expect([his.avatarVote.asked.length, his.avatarVote.yesYouGave.length, bs.avatarVote.asked.length, bs.avatarVote.yesYouGave.length]).toEqual([1, 0, 0, 1]);
    expect(JSON.stringify([his.avatarVote, bs.avatarVote])).not.toContain(him);
  });
});
