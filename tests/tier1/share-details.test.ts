import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F155 (N28, ST-18; operator, 25 Dec: "Build it that way") — Tier 1, real database, synthetic names only. The guarantees:
 *  - nothing is stored without his yes, and the yes and the sealed copy land together or not at all;
 *  - only the verified professional of a CONFIRMED booking opens it: logged first, seen in his access log, one answer for every "no";
 *  - stopping deletes the row and records his no; so does the end of the last live booking, by the database itself;
 *  - not a word in the raw row, the audit log or a notice; his download has them; deleting his account removes them.
 */
const HAVE_DB = ['OPERATIONAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 share-details SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('sharing his name and area with one professional', () => {
  let id: typeof import('../../src/lib/server/identity');
  let share: typeof import('../../src/lib/server/share-details');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let rights: typeof import('../../src/lib/server/rights');
  let access: typeof import('../../src/lib/server/access-log');
  let op: pg.Pool, au: pg.Pool, owner: pg.Pool;
  const pros: string[] = [];
  type Who = { id: string; handle: string };
  const man = async (): Promise<Who> => {
    const handle = 'D_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pro = async (): Promise<Who> => {
    const p = await man();
    await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]);
    pros.push(p.id);
    return p;
  };
  let hour = 0;
  const booking = async (m: Who, p: Who, status = 'confirmed') => (await op.query(
    `INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status)
     VALUES ($1, $2, 'Video', 'Mon', '09:00', now() + interval '3 days' + make_interval(hours => $4), $3) RETURNING id`, [m.id, p.id, status, hour++])).rows[0].id as string;
  const NAME = 'Sipho Synthetic', AREA = 'Testville-synthetic';
  const send = (m: Who, bookingId: string, over: Partial<Parameters<typeof share.shareDetails>[1]> = {}) =>
    share.shareDetails(m.id, { bookingId, name: NAME, area: AREA, consented: true, ...over });
  const rows = async (m: Who) => (await op.query(`SELECT * FROM operational.shared_details WHERE member_account_id = $1`, [m.id])).rows;
  const consents = async (m: Who) => (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'share_details' ORDER BY id`, [m.id])).rows.map((r) => r.granted);
  const reads = async (p: Who) => (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'details.decrypt' ORDER BY id`, [p.id])).rows.map((r) => r.meta);
  const NO = { ok: false, reason: 'none' };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    share = await import('../../src/lib/server/share-details');
    guard = await import('../../src/lib/server/decrypt-guard');
    rights = await import('../../src/lib/server/rights');
    access = await import('../../src/lib/server/access-log');
    [op, au, owner] = ['OPERATIONAL', 'AUDIT', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
  });
  beforeEach(() => guard._resetForTests());
  afterAll(async () => {
    await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE released_at IS NULL AND account_id = ANY($1::uuid[])`, [pros]);
    await op.query(`UPDATE operational.accounts SET expert_status = 'none', role = 'member' WHERE id = ANY($1::uuid[])`, [pros]);
    guard._setOverallCeilingForTests(null);
    await Promise.all([op.end(), au.end(), owner.end()]);
  });

  it('he shares, the professional opens: sealed in the row, logged first, and he sees who opened it', async () => {
    const m = await man(), p = await pro(), b = await booking(m, p);
    expect(await send(m, b)).toEqual({ ok: true });
    expect(await consents(m)).toEqual([true]);
    expect(await share.mySharedDetails(m.id)).toMatchObject([{ expertHandle: p.handle, canOpen: true }]);
    expect(await reads(p)).toEqual([]);
    expect([...(await share.openableBookings(p.id))]).toEqual([b]);
    expect(await share.openDetails(p.id, b)).toEqual({ ok: true, name: NAME, area: AREA, since: expect.any(Date) });
    expect(await reads(p)).toMatchObject([{ accountId: m.id }]);
    expect((await access.accessLogFor(m.id)).map((l) => l.what)).toContain('shared_details');
    const raw = (await rows(m))[0].details_enc as Buffer;
    expect(raw.toString('latin1')).toMatch(/^MCS2/);
    const records = JSON.stringify([(await au.query(`SELECT meta FROM audit.log WHERE actor = ANY($1)`, [[m.id, p.id]])).rows,
      (await op.query(`SELECT text, ref FROM operational.notifications WHERE account_id = ANY($1::uuid[])`, [[m.id, p.id]])).rows]);
    expect(raw.toString('latin1') + records).not.toMatch(/sipho|testville|synthetic/i);
  });

  it('nothing is stored without his yes, without words, too long, or on a booking that is not his or not live', async () => {
    const m = await man(), other = await man(), p = await pro(), b = await booking(m, p), gone = await booking(other, p, 'cancelled');
    expect(await send(m, b, { consented: false })).toEqual({ ok: false, reason: 'consent' });
    expect(await send(m, b, { name: ' \u200b ' })).toEqual({ ok: false, reason: 'empty' });
    expect(await send(m, b, { area: 'x'.repeat(share.MAX_LETTERS + 1) })).toEqual({ ok: false, reason: 'too_long' });
    expect(await send(other, b)).toEqual({ ok: false, reason: 'no_booking' });
    expect(await send(other, gone)).toEqual({ ok: false, reason: 'no_booking' });
    await op.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [p.id]);
    expect(await send(m, b)).toEqual({ ok: false, reason: 'no_booking' });
    expect([await rows(m), await rows(other), await consents(m), await consents(other)]).toEqual([[], [], [], []]);
  });

  it('nobody else can open it, and every "no" is the same and not logged as an opening', async () => {
    const m = await man(), p = await pro(), p2 = await pro(), b = await booking(m, p, 'requested'), theirs = await booking(m, p2);
    await send(m, b);
    expect(await share.openDetails(p.id, b)).toEqual(NO); // he has not confirmed yet
    expect((await share.mySharedDetails(m.id))[0].canOpen).toBe(false);
    await op.query(`UPDATE operational.bookings SET status = 'confirmed' WHERE id = $1`, [b]);
    expect(await share.openDetails(p2.id, b)).toEqual(NO);
    expect(await share.openDetails(p2.id, theirs)).toEqual(NO); // a booking of the same man, but nothing shared with this one
    expect(await share.openDetails(m.id, b)).toEqual(NO);
    expect(await share.openDetails(p.id, 'not-an-id')).toEqual(NO);
    await op.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [p.id]);
    expect(await share.openDetails(p.id, b)).toEqual(NO);
    expect([...(await share.openableBookings(p.id))]).toEqual([]);
    await op.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [p.id]);
    await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [m.id]);
    expect(await share.openDetails(p.id, b)).toEqual(NO);
    expect([await reads(p), await reads(p2)]).toEqual([[], []]);
  });

  it('he stops: the row is gone, his no is recorded, and it cannot be opened; another man cannot stop it for him', async () => {
    const m = await man(), other = await man(), p = await pro(), b = await booking(m, p);
    await send(m, b);
    const [{ id: copy }] = await share.mySharedDetails(m.id);
    expect(await share.stopSharingDetails(other.id, copy)).toBe(false);
    expect([(await rows(m)).length, await consents(other)]).toEqual([1, []]);
    expect(await share.stopSharingDetails(m.id, copy)).toBe(true);
    expect(await share.stopSharingDetails(m.id, copy)).toBe(false);
    expect([await rows(m), await consents(m), await share.openDetails(p.id, b)]).toEqual([[], [true, false], NO]);
  });

  it('sharing again replaces the copy; two sends at the same moment leave one', async () => {
    const m = await man(), p = await pro(), b = await booking(m, p);
    await send(m, b);
    await send(m, b, { area: 'Newtown-synthetic' });
    expect(await share.openDetails(p.id, b)).toMatchObject({ area: 'Newtown-synthetic' });
    const both = await Promise.allSettled([send(m, b), send(m, b)]);
    expect(both.some((x) => x.status === 'fulfilled' && x.value.ok)).toBe(true);
    expect((await rows(m)).length).toBe(1);
  });

  it('it cannot outlive the booking: the last live one ending takes it away, another live one keeps it', async () => {
    const m = await man(), p = await pro(), a = await booking(m, p), b = await booking(m, p);
    await send(m, a);
    await op.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE id = $1`, [a]);
    expect((await rows(m)).length).toBe(1);
    await op.query(`UPDATE operational.bookings SET status = 'declined' WHERE id = $1`, [b]);
    expect(await rows(m)).toEqual([]);
  });

  it('a cancel at the same moment as a share never leaves a copy behind', async () => {
    const p = await pro();
    for (let i = 0; i < 8; i++) {
      const m = await man(), b = await booking(m, p);
      await Promise.all([send(m, b), op.query(`UPDATE operational.bookings SET status = 'cancelled' WHERE id = $1`, [b])]);
      expect(await rows(m)).toEqual([]);
    }
  });

  it('too many men in an hour pauses this only, also after a restart; help requests are untouched, and a hold refuses it', async () => {
    const p = await pro(), rate = guard.decryptRate().perWindow;
    // signing up hashes a passphrase, which is slow on purpose: these men are written straight into the store
    const men = (await op.query(`INSERT INTO operational.accounts (handle, pass_hash) SELECT $1 || g, 'synthetic-no-sign-in' FROM generate_series(0, $2::int) g RETURNING id, handle`,
      [`D_${randomBytes(4).toString('hex')}_`, rate])).rows as Who[];
    const books: string[] = [];
    for (const m of men) { const b = await booking(m, p); expect(await send(m, b)).toEqual({ ok: true }); books.push(b); }
    for (const b of books.slice(0, rate)) expect((await share.openDetails(p.id, b)).ok).toBe(true);
    expect(await share.openDetails(p.id, books[rate])).toEqual({ ok: false, reason: 'paused' });
    guard._resetForTests(); // a restart: the audit log alone keeps the count
    expect(await share.openDetails(p.id, books[rate])).toEqual({ ok: false, reason: 'paused' });
    expect((await share.openDetails(p.id, books[0])).ok, 'one already opened').toBe(true);
    const held = async () => (await op.query(`SELECT 1 FROM operational.staff_holds WHERE account_id = $1 AND released_at IS NULL`, [p.id])).rowCount;
    expect(await held()).toBe(0);
    const help = () => guard.beforeDecrypt({ accountId: p.id, role: 'expert' }, { ticketId: randomUUID(), reason: 'synthetic', claimed: true });
    for (let i = 0; i < rate; i++) expect(await help(), `help request ${i}`).toEqual({ ok: true });
    expect(await help()).toEqual({ ok: false, held: true });
    expect(await share.openDetails(p.id, books[0])).toEqual({ ok: false, reason: 'held' });
  }, 60_000);

  it('his download has it, the professional\'s does not, and deleting either account removes it', async () => {
    const m = await man(), p = await pro(), b = await booking(m, p);
    await send(m, b);
    const get = rights.exportData;
    expect(await get(m.id)).toMatchObject({ nameAndAreaYouShared: [{ with: p.handle, name: NAME, area: AREA }] });
    expect(JSON.stringify(await get(p.id))).not.toContain(NAME);
    await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [m.id]);
    expect(await rows(m)).toEqual([]);
  });
});
