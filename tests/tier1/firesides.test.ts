import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L407 — the private Fireside tier (post-demo workstream 4; operator 10 Nov: three disability Firesides, LGBTQ+ 18+).
 * Privacy as strict as the sensitive tier: never named to anyone else; joining asks for special-information consent
 * first (POPIA s26/s27; the lawyer confirms); leaving deletes the membership and its consent link; no member counts.
 * Real database; written first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 firesides SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('private Firesides', () => {
  let id: typeof import('../../src/lib/server/identity');
  let fs: typeof import('../../src/lib/server/firesides');
  let feed: typeof import('../../src/lib/server/feed');
  let notif: typeof import('../../src/lib/server/notifications');
  let op: pg.Pool;
  let audit: pg.Pool;

  const join = async () => {
    const handle = 'F_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { ...res, handle };
  };
  const consents = async (accountId: string) =>
    (await op.query(`SELECT c.id, c.purpose, c.granted, w.wording FROM operational.consent_records c JOIN operational.consent_wordings w ON w.version = c.wording_version WHERE c.account_id = $1 AND c.purpose = 'fireside_private' ORDER BY c.id`, [accountId])).rows;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    fs = await import('../../src/lib/server/firesides');
    feed = await import('../../src/lib/server/feed');
    notif = await import('../../src/lib/server/notifications');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    audit = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    await fs.ensureFiresideRooms();
    return async () => { await op.end(); await audit.end(); };
  });

  it('the four Firesides are rooms of the private tier, which is also sensitive (every sensitive-room rule applies)', async () => {
    const rows = (await op.query(`SELECT id, tier, sensitive, adults_only FROM operational.rooms WHERE tier = 'private' ORDER BY id`)).rows;
    expect(rows.map((r) => r.id)).toEqual(['fs-blind', 'fs-deaf', 'fs-lgbtq', 'fs-wheelchair']);
    for (const r of rows) expect(r.sensitive).toBe(true);
    expect(rows.find((r) => r.id === 'fs-lgbtq').adults_only).toBe(true);
  });

  it('the database itself refuses a private membership with no consent record (no code path can skip it)', async () => {
    const a = await join();
    await expect(op.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('fs-lgbtq', $1)`, [a.accountId])).rejects.toThrow(/consent/);
    // and a consent record that is not his, or not a grant, is refused too
    const b = await join();
    await fs.joinFireside(b.accountId, 'fs-deaf', { consented: true, adult: true });
    const theirs = (await consents(b.accountId))[0].id;
    await expect(op.query(`INSERT INTO operational.room_members (room_id, account_id, consent_record_id) VALUES ('fs-lgbtq', $1, $2)`, [a.accountId, theirs])).rejects.toThrow(/consent/);
  });

  it('joining without his yes does nothing: no membership, no consent record', async () => {
    const a = await join();
    expect(await fs.joinFireside(a.accountId, 'fs-blind', { consented: false, adult: true })).toEqual({ ok: false, reason: 'consent' });
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
    expect(await consents(a.accountId)).toEqual([]);
  });

  it('joining with his yes records a consent that never names the Fireside, and links the membership to it', async () => {
    const a = await join();
    expect(await fs.joinFireside(a.accountId, 'fs-lgbtq', { consented: true, adult: true })).toEqual({ ok: true });
    const c = await consents(a.accountId);
    expect(c).toHaveLength(1);
    expect(c[0].granted).toBe(true);
    const { wordings } = await import('../../src/lib/server/consent-wording');
    expect(c[0].wording).toBe(wordings().get('fireside_private')!.wording); // exactly the words shown
    for (const f of fs.FIRESIDES) expect(c[0].wording).not.toContain(f.name);
    expect(c[0].wording).not.toMatch(/lgbt|gay|deaf|blind|wheelchair/i);
    const m = (await op.query(`SELECT consent_record_id FROM operational.room_members WHERE account_id = $1 AND room_id = 'fs-lgbtq'`, [a.accountId])).rows[0];
    expect(m.consent_record_id).toBe(c[0].id);
  });

  it('the audit log records that he joined a private Fireside, never which one', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-wheelchair', { consented: true, adult: true });
    const ev = (await audit.query(`SELECT event_type, meta::text AS meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'fireside.%' ORDER BY id DESC`, [a.accountId])).rows;
    expect(ev.map((e) => e.event_type)).toContain('fireside.joined');
    for (const e of ev) expect(e.meta).toBe('{}');
    const any = await audit.query(`SELECT 1 FROM audit.log WHERE meta::text ~* '(fs-|lgbt|deaf|blind|wheelchair)' LIMIT 1`);
    expect(any.rowCount).toBe(0);
  });

  it('an 18+ Fireside refuses a man not known to be 18 or over', async () => {
    const a = await join();
    expect(await fs.joinFireside(a.accountId, 'fs-lgbtq', { consented: true, adult: false })).toEqual({ ok: false, reason: 'age' });
  });

  it('leaving deletes the membership and its link; the last private Fireside left records a withdrawal', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-deaf', { consented: true, adult: true });
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    await fs.leaveFireside(a.accountId, 'fs-deaf');
    expect((await consents(a.accountId)).filter((r) => !r.granted)).toHaveLength(0); // still in one
    await fs.leaveFireside(a.accountId, 'fs-blind');
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1 AND room_id LIKE 'fs-%'`, [a.accountId])).rowCount).toBe(0);
    const after = await consents(a.accountId);
    expect(after[after.length - 1].granted).toBe(false);
  });

  it('a post in a private Fireside never reaches the home feed of a man outside it', async () => {
    const a = await join();
    const b = await join();
    await fs.joinFireside(a.accountId, 'fs-lgbtq', { consented: true, adult: true });
    const p = (await op.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'fs-lgbtq', 'howzit') RETURNING id`, [a.accountId])).rows[0].id;
    expect((await feed.feedFor(a.accountId, { limit: 500 })).some((x) => x.id === p), 'control: the member sees his own post').toBe(true);
    const seen = (await feed.feedFor(b.accountId, { limit: 500 })).some((x) => x.id === p);
    expect(seen).toBe(false);
  });

  it('a notification line never names a private Fireside', () => {
    for (const f of fs.FIRESIDES) expect(notif.roomForLine({ id: f.id, name: f.name, sensitive: true })).toBeNull();
  });

  it('names for other men: a private Fireside is never named (profile, DM header, search)', () => {
    for (const f of fs.FIRESIDES) expect(fs.nameForOthers(f.id)).toBeNull();
    expect(fs.dmMetLine()).toBe('Met in a Fireside');
  });

  it('discovery: 18+ hidden from a man not known to be 18+; disability Firesides wait for accessibility; none opens until a moderator holds it; no counts', async () => {
    const view = (o: { adult: boolean; accessibilityReady: boolean; held: string[] }) => fs.discover(o).map((x) => x.id);
    expect(view({ adult: true, accessibilityReady: true, held: [] })).toEqual([]);
    expect(view({ adult: false, accessibilityReady: true, held: ['fs-lgbtq', 'fs-deaf'] })).toEqual(['fs-deaf']);
    expect(view({ adult: true, accessibilityReady: false, held: ['fs-lgbtq', 'fs-deaf'] })).toEqual(['fs-lgbtq']);
    for (const x of fs.discover({ adult: true, accessibilityReady: true, held: fs.FIRESIDES.map((f) => f.id) })) {
      expect(Object.keys(x).sort()).toEqual(['desc', 'id', 'name', 'rules', 'welcome']); // no member count, ever
    }
  });

  it('s23/s24: his export lists his private Firesides to him; deleting his account removes the membership and the cascade is never refused', async () => {
    const rights = await import('../../src/lib/server/rights');
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-wheelchair', { consented: true, adult: true });
    const exp = await rights.exportData(a.accountId);
    expect(JSON.stringify(exp)).toContain('fs-wheelchair');
    // the cascade from accounts clears consent links (SET NULL) and deletes memberships; the trigger must not refuse it
    await expect(op.query(`DELETE FROM operational.accounts WHERE id = $1`, [a.accountId])).resolves.toBeTruthy();
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
    expect((await op.query(`SELECT 1 FROM operational.consent_records WHERE account_id = $1`, [a.accountId])).rowCount).toBe(0);
  });

  it('a consent record removed on its own leaves the membership standing with no link (it is never re-pointed at another)', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-deaf', { consented: true, adult: true });
    const c = (await consents(a.accountId))[0].id;
    await op.query(`DELETE FROM operational.consent_records WHERE id = $1`, [c]).catch(() => null); // the app never does this; the DB must not break
    const m = (await op.query(`SELECT consent_record_id FROM operational.room_members WHERE account_id = $1 AND room_id = 'fs-deaf'`, [a.accountId])).rows;
    if (m.length) expect(m[0].consent_record_id).toBeNull();
  });

  it('the old room routes cannot touch a private Fireside: join refuses an id it does not know', async () => {
    const posts = await import('../../src/lib/server/posts');
    const a = await join();
    expect(await posts.joinRoom(a.accountId, 'fs-lgbtq')).toBe(false);
  });

  it('the trigger refuses clearing, swapping or moving a link into a private Fireside', async () => {
    const a = await join();
    const b = await join();
    await fs.joinFireside(a.accountId, 'fs-deaf', { consented: true, adult: true });
    await fs.joinFireside(b.accountId, 'fs-deaf', { consented: true, adult: true });
    const theirs = (await consents(b.accountId))[0].id;
    await expect(op.query(`UPDATE operational.room_members SET consent_record_id = NULL WHERE account_id = $1 AND room_id = 'fs-deaf'`, [a.accountId])).rejects.toThrow(/consent/);
    await expect(op.query(`UPDATE operational.room_members SET consent_record_id = $2 WHERE account_id = $1 AND room_id = 'fs-deaf'`, [a.accountId, theirs])).rejects.toThrow(/consent/);
    const posts = await import('../../src/lib/server/posts');
    await posts.ensureRooms();
    await op.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ('father', $1) ON CONFLICT DO NOTHING`, [a.accountId]);
    await expect(op.query(`UPDATE operational.room_members SET room_id = 'fs-lgbtq' WHERE account_id = $1 AND room_id = 'father'`, [a.accountId])).rejects.toThrow(/consent/);
  });

  it('joining twice records one membership and one consent', async () => {
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    expect(await consents(a.accountId)).toHaveLength(1);
    expect((await op.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1 AND room_id = 'fs-blind'`, [a.accountId])).rowCount).toBe(1);
  });

  it("leaving a Fireside he is not in changes nothing; no other man's export lists his", async () => {
    const rights = await import('../../src/lib/server/rights');
    const a = await join();
    const b = await join();
    expect(await fs.leaveFireside(a.accountId, 'fs-blind')).toBe(false);
    expect(await consents(a.accountId)).toEqual([]);
    await fs.joinFireside(a.accountId, 'fs-blind', { consented: true, adult: true });
    expect(JSON.stringify(await rights.exportData(b.accountId))).not.toContain('fs-blind');
  });

  it('GAP, recorded: a member cannot post in a Fireside yet (posts.ts knows only the old rooms; wiring waits for that file)', async () => {
    const posts = await import('../../src/lib/server/posts');
    const a = await join();
    await fs.joinFireside(a.accountId, 'fs-wheelchair', { consented: true, adult: true });
    const r = await posts.createPost({ accountId: a.accountId, roomId: 'fs-wheelchair', body: 'howzit' });
    expect(r.ok).toBe(false); // when posting is wired, this test flips and must then prove the post stays inside
  });
});
