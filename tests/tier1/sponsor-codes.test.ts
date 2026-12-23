// F62 (ST-20): sponsor codes. Real database.
import { describe, it, expect, afterAll, beforeEach } from 'vitest';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 sponsor-codes SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F62: sponsor codes', async () => {
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await owner.connect();
  const wipe = () => owner.query('DELETE FROM operational.sponsors');
  beforeEach(wipe);
  afterAll(async () => { await wipe(); await owner.end(); });
  const { signUp } = await import('../../src/lib/server/identity');
  const s = await import('../../src/lib/server/sponsor-codes');
  const man = async () => {
    const r = await signUp({ handle: 'sc_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    return r.accountId;
  };
  const sponsor = async (admin: string, name = 'Synthetic Works', sessions = 40) => { const r = await s.addSponsor(admin, name, 6, sessions); if (!r.ok) throw new Error('not added'); return r.id; };
  const code = async (admin: string, id: string, days = 30) => { const r = await s.issueCode(admin, id, days); if (!r.ok) throw new Error('no code'); return r.code; };

  it('a code is 12 letters and numbers in three groups, kept only as a hash, and typed any way it still works', async () => {
    const admin = await man(), a = await man(), id = await sponsor(admin);
    const c = await code(admin, id);
    expect(c).toMatch(/^[A-HJKMNP-TV-Z2-9]{4}-[A-HJKMNP-TV-Z2-9]{4}-[A-HJKMNP-TV-Z2-9]{4}$/);
    const stored = (await owner.query('SELECT code_hash FROM operational.sponsor_codes')).rows;
    expect(stored).toHaveLength(1);
    expect(stored[0].code_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify((await owner.query('SELECT * FROM operational.sponsor_codes')).rows)).not.toContain(c.replace(/-/g, ''));
    expect(await s.mySponsor(a)).toBeNull();
    const r = await s.enterCode(a, '  ' + c.toLowerCase().replace(/-/g, ' ') + ' ');
    expect(r).toMatchObject({ ok: true, mine: { sponsor: 'Synthetic Works', perYear: 6, usedThisYear: 0, poolEmpty: false } });
    expect((await owner.query('SELECT sponsor_id FROM operational.sponsor_members WHERE account_id = $1', [a])).rows).toEqual([{ sponsor_id: id }]);
    expect(await s.mySponsor(admin)).toBeNull(); // his own only
  });

  it('a wrong code and a taken-back code answer the same; an expired one says so; none of them saves anything', async () => {
    const admin = await man(), a = await man(), id = await sponsor(admin);
    const back = await code(admin, id), old = await code(admin, id);
    const rows = (await owner.query('SELECT id FROM operational.sponsor_codes ORDER BY captured_at')).rows;
    expect(await s.takeBackCode(admin, rows[0].id)).toBe(true);
    expect(await s.takeBackCode(admin, rows[0].id)).toBe(false);
    await owner.query("UPDATE operational.sponsor_codes SET expires_at = now() - interval '1 minute' WHERE id = $1", [rows[1].id]);
    expect(await s.enterCode(a, 'ABCD-EFGH-JKMN')).toEqual({ ok: false, reason: 'not_valid' });
    expect(await s.enterCode(a, back)).toEqual({ ok: false, reason: 'not_valid' });
    expect(await s.enterCode(a, old)).toEqual({ ok: false, reason: 'expired' });
    expect((await owner.query('SELECT 1 FROM operational.sponsor_members')).rowCount).toBe(0);
    expect(await s.issueCode(admin, '00000000-0000-4000-8000-000000000000', 30)).toEqual({ ok: false, reason: 'not_found' });
  });

  it('one sponsor at a time; removing it puts him back on the general pool; men already in stay when the code is taken back', async () => {
    const admin = await man(), a = await man(), one = await sponsor(admin), two = await sponsor(admin, 'Synthetic Mine');
    const c1 = await code(admin, one), c2 = await code(admin, two);
    expect((await s.enterCode(a, c1)).ok).toBe(true);
    expect(await s.enterCode(a, c2)).toEqual({ ok: false, reason: 'already' });
    expect((await s.mySponsor(a))?.sponsor).toBe('Synthetic Works');
    const both = await Promise.all([s.enterCode(await man(), c2), s.enterCode(a, c2)]); // his second try changes nothing, another man's lands
    expect(both.map((r) => r.ok)).toEqual([true, false]);
    // the same code again (a lost answer, a second tap) is said as on, and saved once
    expect(await s.enterCode(a, c1)).toMatchObject({ ok: true, mine: { sponsor: 'Synthetic Works' } });
    const twin = await man(), twice = await Promise.all([s.enterCode(twin, c2), s.enterCode(twin, c2)]);
    expect(twice.map((r) => r.ok)).toEqual([true, true]);
    expect((await owner.query('SELECT 1 FROM operational.sponsor_members WHERE account_id = $1', [twin])).rowCount).toBe(1);
    await s.takeBackCode(admin, (await owner.query('SELECT id FROM operational.sponsor_codes WHERE sponsor_id = $1', [one])).rows[0].id);
    expect((await s.mySponsor(a))?.sponsor).toBe('Synthetic Works');
    expect(await s.removeCode(a)).toBe(true);
    expect(await s.removeCode(a)).toBe(false);
    expect(await s.mySponsor(a)).toBeNull();
    expect((await owner.query('SELECT 1 FROM operational.sponsor_members WHERE account_id = $1', [a])).rowCount).toBe(0);
  });

  it('an empty pool still takes his code and says the pool is empty; topping it up opens it', async () => {
    const admin = await man(), a = await man(), id = await sponsor(admin, 'Synthetic Works', 0);
    expect(await s.enterCode(a, await code(admin, id))).toMatchObject({ ok: true, mine: { poolEmpty: true } });
    expect(await s.setPool(admin, id, 12)).toBe(true);
    expect((await s.mySponsor(a))?.poolEmpty).toBe(false);
    expect(await s.setPool(admin, '00000000-0000-4000-8000-000000000000', 1)).toBe(false);
  });

  it('sessions this year are his own confirmed bookings since January, nobody else\'s', async () => {
    const admin = await man(), a = await man(), b = await man(), pro = await man(), id = await sponsor(admin), c = await code(admin, id);
    await s.enterCode(a, c); await s.enterCode(b, c);
    const book = (who: string, status: string, at: string) => owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status, created_at) VALUES ($1, $2, 'Call', 'Mon', '10:00', $3, ${at})`, [who, pro, status]);
    const newYear = "(date_trunc('year', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg')"; // midnight on 1 January in South Africa: 22:00 the day before in UTC
    await book(a, 'confirmed', 'now()'); await book(a, 'requested', 'now()'); await book(a, 'confirmed', "now() - interval '2 years'"); await book(b, 'confirmed', 'now()'); await book(b, 'confirmed', 'now()');
    expect((await s.mySponsor(a))?.usedThisYear).toBe(1);
    await book(a, 'confirmed', `${newYear} + interval '30 minutes'`); // counts: a boundary in UTC would leave it out
    await book(a, 'confirmed', `${newYear} - interval '30 minutes'`); // last year
    expect((await s.mySponsor(a))?.usedThisYear).toBe(2);
    expect((await s.mySponsor(b))?.usedThisYear).toBe(2);
  });

  it('the desk shows a total only from 10 men up, never who; a second sponsor of the same name is refused', async () => {
    const admin = await man(), id = await sponsor(admin), c = await code(admin, id);
    expect(await s.addSponsor(admin, 'synthetic works', 6, 1)).toEqual({ ok: false, reason: 'already' });
    const men = await Promise.all(Array.from({ length: 10 }, man));
    for (const m of men.slice(0, 9)) await s.enterCode(m, c);
    let desk = await s.sponsorDesk();
    expect(desk.sponsors).toHaveLength(1);
    expect(desk.sponsors[0]).toMatchObject({ name: 'Synthetic Works', perYear: 6, sessionsLeft: 40, men: null });
    expect(desk.sponsors[0].codes).toMatchObject([{ state: 'live' }]);
    await s.enterCode(men[9], c);
    desk = await s.sponsorDesk();
    expect(desk.sponsors[0].men).toBe(10);
    const more = await Promise.all(Array.from({ length: 10 }, man)); // made together: each sign-up hashes a passphrase, which is slow by design
    for (const m of more.slice(0, 9)) await s.enterCode(m, c); // 19: still said as 10, so one man more or fewer does not show
    expect((await s.sponsorDesk()).sponsors[0].men).toBe(10);
    await s.enterCode(more[9], c);
    expect((await s.sponsorDesk()).sponsors[0].men).toBe(20);
    await owner.query('DELETE FROM operational.sponsor_members WHERE account_id <> ALL($1)', [men.slice(0, 9)]);
    expect((await s.sponsorDesk()).sponsors[0].men).toBeNull(); // back under ten: no number again
    desk = await s.sponsorDesk();
    const text = JSON.stringify(desk);
    for (const m of men) expect(text).not.toContain(m);
    expect(text).not.toContain(c.replace(/-/g, ''));
  }, 60_000); // 21 sign-ups

  it('the audit log says that a man joined and left, never who or which sponsor; his download names it; deleting his account takes the row', async () => {
    const admin = await man(), a = await man(), id = await sponsor(admin);
    const au = new pg.Client({ connectionString: process.env.PG_URL_AUDIT }); await au.connect();
    try {
      const last = (await au.query('SELECT coalesce(max(id), 0) AS n FROM audit.log')).rows[0].n;
      const c = await code(admin, id);
      await s.enterCode(a, c);
      await s.enterCode(a, c); // the same code again writes nothing more
      const rights = await import('../../src/lib/server/rights');
      expect((await rights.exportData(a) as unknown as { sponsorCode: { sponsor: string; joinedAt: string } }).sponsorCode).toMatchObject({ sponsor: 'Synthetic Works' });
      expect((await rights.exportData(admin) as unknown as { sponsorCode: unknown }).sponsorCode).toBeNull();
      await s.removeCode(a);
      // every row since, whoever wrote it: with one sponsor, a join under his name would say whose it was
      const { rows } = await au.query("SELECT actor, event_type, meta::text AS d FROM audit.log WHERE id > $1 AND event_type IN ('sponsor.joined', 'sponsor.left') ORDER BY id", [last]);
      expect(rows.map((r) => [r.actor, r.event_type])).toEqual([['system', 'sponsor.joined'], ['system', 'sponsor.left']]);
      for (const r of rows) for (const secret of [a, id, 'Synthetic']) expect(r.d).not.toContain(secret);
      expect((await au.query("SELECT 1 FROM audit.log WHERE id > $1 AND event_type LIKE 'sponsor.%' AND (actor = $2 OR meta::text LIKE '%' || $2 || '%')", [last, a])).rowCount).toBe(0);
      // the real deletion path (s24), past the grace period
      await s.enterCode(a, c);
      await rights.requestDeletion(a);
      const out = await rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * 24 * 60 * 60 * 1000)); // sweeps the whole test database; only his row is asserted
      expect(out.purged).toContain(a);
      expect((await owner.query('SELECT 1 FROM operational.sponsor_members WHERE account_id = $1', [a])).rowCount).toBe(0);
    } finally { await au.end(); }
  });

  it('guessing is limited: after 8 tries an hour (times the test multiplier) the answer is 429, and nothing was saved', async () => {
    const a = await man();
    const { POST } = await import('../../src/routes/api/sponsor-code/+server');
    const tryOne = async () => (await (POST as unknown as (e: unknown) => Promise<Response>)({ locals: { session: { accountId: a, role: 'member' } }, request: new Request('https://localhost/', { method: 'POST', body: JSON.stringify({ code: 'ABCD-EFGH-JKMN' }) }) })).status;
    const n = 8 * Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1);
    const seen = new Set<number>();
    for (let i = 0; i < n; i++) seen.add(await tryOne());
    expect([...seen]).toEqual([409]);
    expect(await tryOne()).toBe(429);
    expect(await s.mySponsor(a)).toBeNull();
  });
});
