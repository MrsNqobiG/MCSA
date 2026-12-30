import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { GROUPS, groupsIn, quarters, safeFigures, type Count } from '../../src/lib/server/transparency';

/** F230 (N69) — no small number, no number that is mostly one person, and nothing that can be worked out; two different admins. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 transparency SKIPPED: database not configured. Not closable on a skip.');
const KEYS = GROUPS.flatMap((g) => g.items.map(([k]) => k)), all = (n: number): Record<string, Count> => Object.fromEntries(KEYS.map((k) => [k, { n, most: 1 }]));

describe('the disclosure check', () => {
  it('under ten and none look the same; ten is shown', () => { for (const n of [0, 1, 9]) expect(Object.values(safeFigures(all(n)))).toEqual(KEYS.map(() => null)); expect(Object.values(safeFigures(all(10)))).toEqual(KEYS.map(() => 10)); });
  it('a hidden part hides its sum, so it can\'t be worked out; other groups stay', () => {
    const f = safeFigures({ ...all(50), removed: { n: 4, most: 1 }, changed: { n: 9, most: 1 } }); expect(f).toMatchObject({ filed: null, removed: null, kept: 50, asked: null, changed: null, stayed: 50, copies: 50 });
  });
  it('more than half from one person is hidden; exactly half is shown', () => { expect(safeFigures({ ...all(20), paused: { n: 20, most: 11 } }).paused).toBeNull(); expect(safeFigures({ ...all(20), paused: { n: 20, most: 10 } }).paused).toBe(20); });
  it('only quarters that are over, by the clock in South Africa', () => { expect(quarters(new Date('2026-12-25T00:00:00Z'))).toEqual(['2026-Q3', '2026-Q2', '2026-Q1', '2025-Q4']); expect(quarters(new Date('2026-12-31T21:59:00Z'))[0]).toBe('2026-Q3'); expect(quarters(new Date('2026-12-31T22:00:00Z'))[0]).toBe('2026-Q4'); });
});
describe.skipIf(!HAVE_DB)('the report (Tier 1)', () => {
  let t: typeof import('../../src/lib/server/transparency'), owner: pg.Client; const Q = quarters()[3];
  const account = async (role = 'member') => { const handle = 'tr_' + randomBytes(4).toString('hex'); return { handle, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [handle, role])).rows[0].id as string }; };
  const first = `${Q.slice(0, 4)}-${String(Number(Q.slice(6)) * 3 - 2).padStart(2, '0')}-01`;
  beforeAll(async () => { t = await import('../../src/lib/server/transparency'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); await owner.query('DELETE FROM operational.transparency_reports'); return async () => { await owner.end(); }; });

  it('counts real rows in the right quarter, by the South African day; the draft holds no hidden number', async () => {
    const [admin, mod] = [await account('admin'), await account('moderator')], ids: string[] = [];
    const warn = async (at: string, n: number) => { for (let i = 0; i < n; i++) ids.push((await owner.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, reason, decided_by, created_at) VALUES ($1, 'warning', 'post', gen_random_uuid(), 'x', $2, $3::timestamp AT TIME ZONE 'Africa/Johannesburg') RETURNING id`, [(await account()).accountId, mod.accountId, at])).rows[0].id); };
    await warn(`${first} 00:30`, 9); expect((await t.draft(admin, Q)).warned).toBeNull(); expect(JSON.stringify(await t.draft(admin, Q))).not.toContain('9');
    await warn(`${first} 00:30`, 1); expect((await t.draft(admin, Q)).warned).toBe(10); const before = new Date(`${first}T00:00:00Z`); before.setUTCDate(before.getUTCDate() - 1); await warn(`${before.toISOString().slice(0, 10)} 23:30`, 3); expect((await t.draft(admin, Q)).warned).toBe(10);
    await expect(t.draft(mod, Q)).rejects.toThrow('forbidden'); await expect(t.send(mod, Q)).rejects.toThrow('forbidden');

    const other = await account('admin'); expect((await Promise.all([t.send(admin, Q), t.send(other, Q)])).sort()).toEqual(['already', 'ok']); expect(await t.send(admin, '2031-Q1')).toBe('not_yet');
    const r = (await t.reports(admin))[0], [sender, second] = r.mine ? [admin, other] : [other, admin]; expect(r).toMatchObject({ quarter: Q, state: 'waiting' }); expect(await t.published()).toEqual([]); expect(r.figures.warned).toBe(10);
    await warn(`${first} 09:00`, 5); expect((await t.reports(admin))[0].figures.warned).toBe(10); // what was sent is what is agreed to
    expect(await t.decide(sender, r.id, 'agreed')).toBe('own'); expect(await t.decide(second, r.id, 'withdrawn')).toBe('gone'); expect(await t.decide(second, r.id, 'refused', ' ')).toBe('bad_request');
    await expect(owner.query(`UPDATE operational.transparency_reports SET outcome = 'agreed', decided_at = now(), decided_by = sent_by WHERE id = $1`, [r.id])).rejects.toThrow(/check constraint/);
    expect(await t.decide(second, r.id, 'refused', 'the months are wrong')).toBe('ok'); expect((await t.reports(sender))[0]).toMatchObject({ state: 'refused', note: 'the months are wrong' });
    expect(await t.send(sender, Q)).toBe('ok'); const again = (await t.reports(sender))[0]; expect(await t.reportsWaiting()).toBe(1); expect(await t.decide(sender, again.id, 'withdrawn')).toBe('ok'); expect(await t.send(sender, Q)).toBe('ok');
    const last = (await t.reports(sender))[0]; await owner.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [sender.accountId]); expect(await t.decide(second, last.id, 'agreed')).toBe('gone'); // it takes two people who are admins now
    await owner.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [sender.accountId]); expect(await t.decide(second, last.id, 'agreed')).toBe('ok'); expect(await t.decide(second, last.id, 'refused', 'late')).toBe('gone'); expect(await t.send(sender, Q)).toBe('already');
    const seen = await t.published(); expect(seen).toHaveLength(1); expect(Object.keys(seen[0]).sort()).toEqual(['at', 'figures', 'quarter']); expect(seen[0]).toMatchObject({ quarter: Q, figures: { banned: null } }); // F262 (N78): of all those sent, only the agreed one, and nobody's name
    await owner.query('DELETE FROM operational.staff_notices WHERE id = ANY($1)', [ids]); await owner.query('DELETE FROM operational.transparency_reports');
  });
});

/** F374 (N74). What men did with other people: each man once, only men who said yes to research, to the ten below. Real database. */
describe.skipIf(!HAVE_DB)('what men did with other people (Tier 1)', () => {
  it('counts men, not times; a man who said no, took it back, or never answered is not in it; the numbers go down to the ten', async () => {
    const t = await import('../../src/lib/server/transparency'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), Q = quarters()[2], tag = randomBytes(4).toString('hex'), day = `${Q.slice(0, 4)}-${String(Number(Q.slice(6)) * 3 - 1).padStart(2, '0')}-10`; await db.connect();
    const make = async (n: number, role = 'member') => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) SELECT 'ti_${tag}_' || gen_random_uuid(), $2, 'x' FROM generate_series(1, $1) RETURNING id`, [n, role])).rows.map((r) => r.id as string);
    const say = (ids: string[], yes: boolean) => db.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) SELECT unnest($1::uuid[]), 'research', $2, $3`, [ids, yes, `ti-${tag}`]);
    const [pro] = await make(1, 'expert'), [ad] = await make(1, 'admin'), me = { accountId: ad, role: 'admin' }; let slot = 0;
    const book = async (ids: string[], status: string, notMet = false) => { for (const id of ids) await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status, created_at, starts_at, not_met_at) VALUES ($1, $2, 'Call', 'Mon', '10:00', $3, $4::date, $4::date + make_interval(mins => $5), CASE WHEN $6 THEN $4::date + interval '2 days' END)`, [id, pro, status, day, 60 + 60 * slot++, notMet]); };
    try {
      await db.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, 'research', 'Made-up words')`, [`ti-${tag}`]);
      const base = await t.draft(me, Q); expect(base).toMatchObject({ asked_pro: null, met_pro: null, got_grootman: null });
      const yes = await make(14), no = await make(12), back = await make(12), quiet = await make(12); await say(yes, true); await say(no, false); await say(back, true); await say(back, false);
      await book([...no, ...back, ...quiet], 'confirmed'); await book(yes.slice(0, 9), 'confirmed'); await book(yes.slice(0, 9), 'confirmed'); expect((await t.draft(me, Q)).asked_pro, 'nine men, eighteen sessions').toBeNull();
      await book(yes.slice(9), 'cancelled'); let f = await t.draft(me, Q); expect(f.asked_pro, 'fourteen men').toBe(10); expect(f.met_pro, 'nine had it').toBeNull();
      await book(yes.slice(9, 10), 'confirmed', true); expect((await t.draft(me, Q)).met_pro, 'one where they did not meet').toBeNull(); await book(yes.slice(9, 10), 'confirmed'); expect((await t.draft(me, Q)).met_pro).toBe(10);
      const groot = await make(14); for (let i = 0; i < 14; i++) await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, status, created) VALUES ($1, $2, 'test', 'ended', $3::date)`, [yes[i], groot[i], day]); f = await t.draft(me, Q); expect(f.got_grootman).toBe(10); expect(JSON.stringify(f)).not.toContain('14');
      await say(yes.slice(0, 5), false); expect((await t.draft(me, Q)).got_grootman, 'five switched it off').toBeNull(); expect((await t.draft(me, quarters()[0])).asked_pro, 'other months').toBeNull();
    } finally { await db.query('DELETE FROM operational.bookings WHERE expert_account_id = $1', [pro]); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ti\\_${tag}\\_%'`); await db.query('DELETE FROM operational.consent_wordings WHERE version = $1', [`ti-${tag}`]); await db.end(); }
  });
  it('a report from before these were counted has no such part, so nothing says "not shown" for what was never counted', () => { expect(groupsIn({ filed: null, kept: 20 }).map((g) => g.id)).toEqual(['reports']); expect(groupsIn(safeFigures(all(10))).map((g) => g.id)).toEqual(GROUPS.map((g) => g.id)); });
});
