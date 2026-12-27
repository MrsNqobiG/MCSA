// F11 (N100): a new man's card shows only after his own tap, and only what his profile shows. Real database.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 welcome SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F11: the welcome card', async () => {
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await owner.connect();
  afterAll(async () => { await owner.end(); });
  const { signUp } = await import('../../src/lib/server/identity');
  const w = await import('../../src/lib/server/welcome');
  const man = async () => {
    const handle = 'wc_' + randomBytes(5).toString('hex');
    const r = await signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    return { id: r.accountId, handle };
  };
  const sees = async (viewer: string, handle: string) => (await w.newMajita(viewer)).men.find((m) => m.handle === handle);

  it('nothing shows before his tap; then his handle only, his rooms if he says so; taken back, it is gone', async () => {
    const [a, b] = [await man(), await man()];
    expect(await w.myCard(a.id)).toMatchObject({ handle: a.handle, shared: false, showRooms: false, standing: 'open' });
    expect(await sees(b.id, a.handle)).toBeUndefined();
    expect(await w.sayWelcome(b.id, a.handle)).toEqual({ ok: false, reason: 'not_found' });
    const { joinRoom } = await import('../../src/lib/server/posts');
    for (const r of ['father', 'mind']) await joinRoom(a.id, r);
    expect(await w.shareCard(a.id, false)).toEqual({ ok: true });
    expect(await sees(b.id, a.handle)).toEqual({ handle: a.handle, mine: false, welcomed: false, rooms: [], towards: '' });
    expect(await w.shareCard(a.id, true)).toEqual({ ok: true });
    expect((await sees(b.id, a.handle))?.rooms).toEqual(['Fatherhood']); // never the room that says something about his health
    expect((await sees(a.id, a.handle))?.mine).toBe(true);
    await w.takeBackCard(a.id);
    expect(await sees(b.id, a.handle)).toBeUndefined();
    expect(await w.myCard(a.id)).toMatchObject({ shared: false, standing: 'open' });
  });

  it('a welcome is said once, he hears of it once, and nobody is given a number', async () => {
    const [a, b] = [await man(), await man()];
    await w.shareCard(a.id, false);
    await Promise.all([w.sayWelcome(b.id, a.handle), w.sayWelcome(b.id, a.handle.toUpperCase())]);
    const heard = async () => (await owner.query(`SELECT text, why FROM operational.notifications WHERE account_id = $1`, [a.id])).rows;
    await expect.poll(heard).toEqual([{ text: `${b.handle} says: Aweh, welcome.`, why: 'welcome' }]);
    await w.takeBackCard(a.id); await w.shareCard(a.id, false); await w.sayWelcome(b.id, a.handle);
    await new Promise((r) => setTimeout(r, 200));
    expect(await heard()).toHaveLength(1); // a card put up again does not ring twice
    expect(await sees(b.id, a.handle)).toMatchObject({ welcomed: true });
    expect(await w.sayWelcome(a.id, a.handle)).toEqual({ ok: false, reason: 'not_found' }); // not himself
    // the exact shapes: nothing in them says how many
    expect(Object.keys((await sees(b.id, a.handle))!).sort()).toEqual(['handle', 'mine', 'rooms', 'towards', 'welcomed']);
    expect(Object.keys((await w.myCard(a.id))!).sort()).toEqual(['crewsOnly', 'handle', 'rooms', 'shared', 'showRooms', 'standing', 'towards']);
  });

  it('a block either way hides the card and refuses the welcome with the same answer as no such man', async () => {
    const [a, b, c] = [await man(), await man(), await man()];
    await w.shareCard(a.id, false);
    await owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2), ($3, $1)`, [a.id, b.id, c.id]);
    for (const m of [b, c]) {
      expect(await sees(m.id, a.handle)).toBeUndefined();
      expect(await w.sayWelcome(m.id, a.handle)).toEqual(await w.sayWelcome(m.id, 'no_such_man_1'));
    }
  });

  it('it runs two weeks, once; only a new man has one; his own copy of his data holds it; deleting him removes it', async () => {
    const [a, b, old] = [await man(), await man(), await man()];
    await owner.query(`UPDATE operational.accounts SET created_at = now() - interval '31 days' WHERE id = $1`, [old.id]);
    expect(await w.shareCard(old.id, false)).toEqual({ ok: false, reason: 'not_new' });
    await w.shareCard(a.id, true); await w.sayWelcome(b.id, a.handle);
    const { exportData } = await import('../../src/lib/server/rights');
    expect(await exportData(a.id)).toMatchObject({ welcomeCard: { show_rooms: true }, welcomes: [{ direction: 'received', handle: b.handle }] });
    expect(await exportData(b.id)).toMatchObject({ welcomeCard: null, welcomes: [{ direction: 'sent', handle: a.handle }] });
    await owner.query(`UPDATE operational.welcome_cards SET shared_at = now() - interval '15 days' WHERE account_id = $1`, [a.id]);
    expect(await sees(b.id, a.handle)).toBeUndefined();
    expect(await w.myCard(a.id)).toMatchObject({ shared: false, standing: 'ran' });
    expect(await w.shareCard(a.id, true)).toEqual({ ok: false, reason: 'not_new' });
    await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [a.id]);
    expect((await owner.query(`SELECT 1 FROM operational.welcome_cards WHERE account_id = $1 UNION ALL SELECT 1 FROM operational.welcome_says WHERE to_id = $1`, [a.id])).rowCount).toBe(0);
  });

  it('past his first month a running card can still be changed; taking it back and sharing again never restarts it', async () => {
    const [a, b] = [await man(), await man()];
    const { joinRoom } = await import('../../src/lib/server/posts');
    await joinRoom(a.id, 'father');
    await w.shareCard(a.id, true);
    await owner.query(`UPDATE operational.accounts SET created_at = now() - interval '31 days' WHERE id = $1`, [a.id]);
    await owner.query(`UPDATE operational.welcome_cards SET shared_at = now() - interval '13 days' WHERE account_id = $1`, [a.id]);
    expect(await w.shareCard(a.id, false)).toEqual({ ok: true });
    expect((await sees(b.id, a.handle))?.rooms).toEqual([]);
    await w.takeBackCard(a.id);
    expect(await w.shareCard(a.id, false)).toEqual({ ok: true });
    expect((await owner.query(`SELECT shared_at < now() - interval '12 days' AS kept FROM operational.welcome_cards WHERE account_id = $1`, [a.id])).rows[0].kept).toBe(true);
    const never = await man();
    await owner.query(`UPDATE operational.accounts SET created_at = now() - interval '31 days' WHERE id = $1`, [never.id]);
    expect((await w.myCard(never.id))?.standing).toBe('late');
  });

  it('a room he hides from his profile is not on it; a man who asked for deletion shows to nobody and welcomes nobody', async () => {
    const [a, b] = [await man(), await man()];
    const { joinRoom } = await import('../../src/lib/server/posts');
    for (const r of ['father', 'growth']) await joinRoom(a.id, r);
    await w.shareCard(a.id, true); await w.shareCard(b.id, false);
    await owner.query(`INSERT INTO operational.room_prefs (account_id, room_id, show_on_profile) VALUES ($1, 'father', false)`, [a.id]);
    expect((await sees(b.id, a.handle))?.rooms).toEqual(['Purpose & Growth']);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [a.id]);
    expect(await sees(b.id, a.handle)).toBeUndefined();
    expect(await w.myCard(a.id)).toMatchObject({ shared: false, standing: 'leaving' });
    expect((await w.shareCard(a.id, true)).ok).toBe(false);
    expect((await w.sayWelcome(a.id, b.handle)).ok).toBe(false);
  });

  it('every shared card can be reached, a page at a time; staff get none', async () => {
    const viewer = await man(), all: string[] = [];
    for (let i = 0; i < 32; i++) { // straight into the table: 32 sign-ups would only slow this down
      const h = 'wp_' + randomBytes(6).toString('hex'); all.push(h);
      const id = (await owner.query(`INSERT INTO operational.accounts (handle, pass_hash, role) SELECT $1, pass_hash, 'member' FROM operational.accounts WHERE id = $2 RETURNING id`, [h, viewer.id])).rows[0].id;
      await owner.query(`INSERT INTO operational.welcome_cards (account_id) VALUES ($1)`, [id]);
    }
    const got: string[] = [];
    let after: string | null = null;
    for (let more = true; more;) { const p: Awaited<ReturnType<typeof w.newMajita>> = await w.newMajita(viewer.id, after); got.push(...p.men.map((m) => m.handle)); after = got.at(-1)!; more = p.more; }
    expect(new Set(got).size).toBe(got.length);
    expect(got).toEqual(expect.arrayContaining(all));
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE handle = $1`, [all[0]]);
    expect(await sees(viewer.id, all[0])).toBeUndefined();
    const { GET, POST } = await import('../../src/routes/api/welcome/+server');
    const staff = { locals: { session: { accountId: viewer.id, role: 'moderator' } }, url: new URL('http://x/api/welcome'), request: new Request('http://x', { method: 'POST', body: '{}' }) } as never;
    expect(await (await GET(staff)).json()).toEqual({ ok: true, membersOnly: true });
    expect((await POST(staff)).ok).toBe(false);
    await owner.query(`DELETE FROM operational.accounts WHERE handle = ANY($1)`, [all]);
  });
});
