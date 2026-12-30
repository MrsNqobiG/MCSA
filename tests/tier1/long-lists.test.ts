import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F487 (A19, N103): a man with more conversations or shoutouts than one page is told so, and reaches every one. Tier 1, real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 long-lists SKIPPED: database not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('long lists (Tier 1)', () => {
  let owner: pg.Pool, dm: typeof import('../../src/lib/server/dm'), shout: typeof import('../../src/lib/server/shoutouts');
  const tag = randomBytes(4).toString('hex');
  const men = async (n: number, p: string) => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) SELECT $1 || i, 'member', 'x' FROM generate_series(1, $2) i RETURNING id, handle`, [`${p}_${tag}_`, n])).rows as { id: string; handle: string }[];
  beforeAll(async () => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 }); [dm, shout] = await Promise.all([import('../../src/lib/server/dm'), import('../../src/lib/server/shoutouts')]); });
  afterAll(() => owner.end());

  it('his inbox: the first page says there are older ones, the next holds all of them, once each and newest first', async () => {
    const [me] = await men(1, 'll'), all = await men(dm.INBOX_PAGE + 2, 'lo');
    await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by, last_at) SELECT LEAST($1::uuid, x), GREATEST($1::uuid, x), $1, now() - (n || ' minutes')::interval FROM unnest($2::uuid[]) WITH ORDINALITY t(x, n)`, [me.id, all.map((m) => m.id)]);
    const one = await dm.inbox(me.id), two = await dm.inbox(me.id, 2);
    expect([one.threads.length, one.more, two.threads.length, two.more]).toEqual([dm.INBOX_PAGE, true, all.length, false]);
    expect(two.threads.map((t) => t.handle)).toEqual(all.map((m) => m.handle)); expect(two.threads.slice(0, dm.INBOX_PAGE)).toEqual(one.threads);
  });
  it('exactly one page: nothing older is promised', async () => {
    const [me] = await men(1, 'lx'), all = await men(dm.INBOX_PAGE, 'ly');
    await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST($1::uuid, x), GREATEST($1::uuid, x), $1 FROM unnest($2::uuid[]) x`, [me.id, all.map((m) => m.id)]);
    expect(await dm.inbox(me.id)).toMatchObject({ more: false, threads: { length: dm.INBOX_PAGE } });
  });
  it('the shoutouts he sent: he can reach an old one, and take his words back', async () => {
    const [me, to] = await men(2, 'ls'), n = shout.SHOUTS_PAGE + 1;
    await owner.query(`INSERT INTO operational.shoutouts (from_id, to_id, line, created_at) SELECT $1, $2, 'synthetic ' || i, now() - (i || ' days')::interval FROM generate_series(1, $3) i`, [me.id, to.id, n]);
    expect(await shout.sentShoutouts(me.id)).toHaveLength(shout.SHOUTS_PAGE);
    const old = (await shout.sentShoutouts(me.id, 2 * shout.SHOUTS_PAGE)).at(-1)!; expect(old.line).toBe(`synthetic ${n}`);
    expect(await shout.removeShoutout(me.id, old.id)).toEqual({ ok: true }); expect(await shout.myShoutouts(to.id, 2 * shout.SHOUTS_PAGE)).toHaveLength(n - 1);
  });

  // ---- F489: lists that stopped without a word ----
  it('an old notice he has not read is still shown, and "Mark all read" never ticks off one he was not shown', async () => {
    const { listNotifications, markAllRead } = await import('../../src/lib/server/notifications'); const [me] = await men(1, 'ln');
    await owner.query(`INSERT INTO operational.notifications (account_id, kind, text, created_at, read_at) SELECT $1, 'System', 'n' || i, now() - (i || ' minutes')::interval, CASE WHEN i <= 60 THEN now() END FROM generate_series(1, 300) i`, [me.id]);
    const seen = (await listNotifications(me.id)).map((n) => n.text); expect(seen).toHaveLength(200); expect(seen.slice(0, 51)).toEqual([...Array.from({ length: 50 }, (_, i) => `n${i + 1}`), 'n61']);
    expect(await markAllRead(me.id)).toBe(150); expect((await listNotifications(me.id)).filter((n) => n.unread)[0].text).toBe('n211'); // the next ones come up
    expect(await markAllRead(me.id)).toBe(90); expect(await listNotifications(me.id)).toHaveLength(50);
  });
  it('men passed on to a professional: only the ones on the page count as received, and closing one brings up the next', async () => {
    const ref = await import('../../src/lib/server/referrals'); const [from, to] = await men(2, 'lr'), him = await men(ref.SHOWN + 2, 'lq'); await owner.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = ANY($1)`, [[from.id, to.id]]);
    await owner.query(`WITH b AS (INSERT INTO operational.bookings (member_account_id, expert_account_id, day, time, mode, status, starts_at) SELECT x, $1, 'Mon', '10:00', 'Text', 'confirmed', now() + (n || ' hours')::interval FROM unnest($3::uuid[]) WITH ORDINALITY t(x, n) RETURNING id, member_account_id)
      INSERT INTO operational.referrals (booking_id, member_id, from_id, to_id, status, asked_at, answered_at, wording_version) SELECT id, member_account_id, $1, $2, 'agreed', now() - interval '1 day', now(), $4 FROM b`, [from.id, to.id, him.map((m) => m.id), ref.WORDING]);
    const got = await ref.passedToMe(to.id); expect(got).toHaveLength(ref.SHOWN + 1); // one more than the page shows
    expect((await owner.query('SELECT count(*)::int AS n FROM operational.referrals WHERE to_id = $1 AND opened_at IS NOT NULL', [to.id])).rows[0].n).toBe(ref.SHOWN);
    const hidden = got[ref.SHOWN].id; for (const r of got.slice(0, 2)) expect(await ref.closePassOn(to.id, r.id)).toBe(true);
    expect((await ref.passedToMe(to.id)).slice(0, ref.SHOWN).map((r) => r.id)).toContain(hidden);
  });
});
