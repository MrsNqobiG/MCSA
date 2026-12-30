import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F247 (PR-44) — thanks reach one professional, once; his numbers are his own. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 staff-thanks SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('thanks and his own numbers (Tier 1)', () => {
  let T: typeof import('../../src/lib/server/staff-thanks'), db: pg.Client; type Me = { accountId: string; role: string; h: string }; let a: Me, b: Me, boss: Me, man: Me;
  const make = async (role: string): Promise<Me> => { const h = `st_${randomBytes(4).toString('hex')}`; return { h, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id }; };
  beforeAll(async () => { T = await import('../../src/lib/server/staff-thanks'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b, boss, man] = [await make('expert'), await make('expert'), await make('admin'), await make('member')]; return () => db.end(); });
  it('he reads it once, with who wrote it, however often it is sent; nobody else does; he is told once', async () => {
    const key = randomUUID(); await Promise.all([1, 2, 3].map(() => T.thank(boss, key, a.h.toUpperCase(), ' You stayed late. ', 'Steady hands'))); expect((await T.myThanks(a)).thanks).toEqual([expect.objectContaining({ words: 'You stayed late.', award: 'Steady hands', by: boss.h })]); expect((await T.myThanks(b)).thanks).toEqual([]);
    const { listNotifications } = await import('../../src/lib/server/notifications'); await expect.poll(async () => (await listNotifications(a.accountId)).filter((n) => n.why === 'thanked').length).toBe(1);
  });
  it('refused: no words, too many, a bad award name, a man who is not a checked professional', async () => {
    const t = (who: string, w: string, x = '') => T.thank(boss, randomUUID(), who, w, x); expect(await t(a.h, ' ')).toEqual({ ok: false, reason: 'words' }); expect(await t(a.h, 'x'.repeat(501))).toEqual({ ok: false, reason: 'words' }); expect(await t(a.h, 'Thanks', 'x')).toEqual({ ok: false, reason: 'award' }); expect(await t(man.h, 'Thanks')).toEqual({ ok: false, reason: 'who' }); expect((await T.toThank(boss)).who).not.toContain(man.h);
  });
  it('his months: only sessions that were set and are past, his own, in South African time', async () => {
    const book = (who: Me, status: string, at: string) => db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, status, day, time, mode, starts_at) VALUES ($1, $2, $3, 'Mon', '10:00', 'Text', $4)`, [man.accountId, who.accountId, status, at]);
    expect((await T.myThanks(a)).months).toEqual({ now: 0, most: 0, when: null }); await book(a, 'confirmed', '2026-02-28T22:30:00Z'); await book(a, 'confirmed', '2026-03-10T10:00:00Z'); await book(a, 'confirmed', '2026-02-10T10:00:00Z'); await book(a, 'cancelled', '2026-02-11T10:00:00Z'); await book(a, 'confirmed', '2099-01-01T10:00:00Z'); await book(b, 'confirmed', '2026-02-12T10:00:00Z');
    expect((await T.myThanks(a)).months).toEqual({ now: 0, most: 2, when: '2026-03' });
  });
  it('in his download, gone with his account, and each part only for its own role', async () => {
    const { exportData } = await import('../../src/lib/server/rights'); expect(((await exportData(a.accountId)) as { staffThanks: unknown[] }).staffThanks).toHaveLength(1); const c = await make('expert'), key = randomUUID(); await T.thank(boss, key, c.h, 'Thank you', ''); await db.query('DELETE FROM operational.accounts WHERE id = $1', [c.accountId]); expect((await db.query('SELECT 1 FROM operational.staff_thanks WHERE id = $1', [key])).rowCount).toBe(0);
    for (const f of [T.myThanks(man), T.myThanks(boss), T.toThank(a), T.thank(a, randomUUID(), b.h, 'Thanks', '')]) await expect(f).rejects.toThrow('forbidden');
  });
});
