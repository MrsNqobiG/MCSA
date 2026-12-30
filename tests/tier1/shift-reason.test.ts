import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** One typed reason per queue per shift (L985, operator, 25 Oct). Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 shift-reason SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('one reason per queue per shift', () => {
  let s: typeof import('../../src/lib/server/shift-reason'), shifts: typeof import('../../src/lib/server/shifts'), owner: pg.Client;
  beforeAll(async () => {
    s = await import('../../src/lib/server/shift-reason'); shifts = await import('../../src/lib/server/shifts');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  const moderator = async () => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'moderator', 'x') RETURNING id`, ['sr_' + randomBytes(5).toString('hex')])).rows[0].id as string;
  const url = (q = '') => new URL('http://x/moderate' + q);

  it('off shift it is asked every time, and nothing is kept', async () => {
    const me = await moderator();
    expect(await s.reasonFor(me, 'reports', url('?why=%20first%20look%20'))).toBe('first look');
    expect(await s.reasonFor(me, 'reports', url())).toBe('');
  });

  it('on shift it is asked once for each queue; a new one replaces it; another moderator is still asked', async () => {
    const me = await moderator(), mate = await moderator(); await shifts.startShift(me); await shifts.startShift(mate);
    expect(await s.reasonFor(me, 'reports', url())).toBe('');
    await Promise.all([s.reasonFor(me, 'reports', url('?why=morning%20reports')), s.reasonFor(me, 'held', url('?why=held%20ones'))]); // two tabs at once: neither is lost
    expect([await s.reasonFor(me, 'reports', url()), await s.reasonFor(me, 'held', url()), await s.reasonFor(me, 'burst', url())]).toEqual(['morning reports', 'held ones', '']);
    expect(await s.reasonFor(mate, 'reports', url())).toBe('');
    await s.reasonFor(me, 'reports', url('?why=second%20round')); expect(await s.reasonFor(me, 'reports', url())).toBe('second round');
    expect(await s.reasonFor(me, 'reports', url('?ask'))).toBe(''); // he wants to write a different one
    expect(await s.reasonFor(me, 'held', url('?why=' + 'x'.repeat(500)))).toHaveLength(200);
  });

  it('it ends with the shift: the next one asks again, and so does one that ran past its longest', async () => {
    const me = await moderator(); await shifts.startShift(me); await s.reasonFor(me, 'reports', url('?why=mine'));
    await shifts.endShift(me, ''); expect(await s.reasonFor(me, 'reports', url())).toBe('');
    await shifts.startShift(me); expect(await s.reasonFor(me, 'reports', url())).toBe('');
    await s.reasonFor(me, 'reports', url('?why=mine')); await owner.query(`UPDATE operational.staff_shifts SET started_at = now() - interval '13 hours' WHERE account_id = $1 AND ended_at IS NULL`, [me]);
    expect(await s.reasonFor(me, 'reports', url())).toBe('');
  });

  it('it is stored sealed, and it is in his own data', async () => {
    const me = await moderator(); await shifts.startShift(me); await s.reasonFor(me, 'reports', url('?why=plainwords'));
    expect(JSON.stringify((await owner.query('SELECT * FROM operational.staff_shifts WHERE account_id = $1', [me])).rows)).not.toContain('plainwords');
    expect((await shifts.shiftsExport(me))[0].reasons).toEqual({ reports: 'plainwords' });
  });
});
