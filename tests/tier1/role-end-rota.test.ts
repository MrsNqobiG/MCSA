import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F459 (N66, MD-25, PR-47) — when a staff role ends, the hours he was planned for count as covered by nobody from that moment, so an admin sees the gap. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 role-end-rota SKIPPED: databases not configured. Not closable on a skip.');
const H = 3_600_000;
describe.skipIf(!HAVE_DB)('the plan when a role ends (Tier 1)', () => {
  let rota: typeof import('../../src/lib/server/rota'), swaps: typeof import('../../src/lib/server/rota-swaps'), rr: typeof import('../../src/lib/server/role-removal'), db: pg.Client;
  type Staff = { accountId: string; role: string; handle: string };
  const person = async (role: string): Promise<Staff> => { const handle = 're_' + randomBytes(4).toString('hex'); return { handle, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id }; };
  beforeAll(async () => {
    [rota, swaps, rr] = await Promise.all([import('../../src/lib/server/rota'), import('../../src/lib/server/rota-swaps'), import('../../src/lib/server/role-removal')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.end(); };
  });
  // a week of its own, far ahead, so no other test's shifts are in it
  const start = rota_monday(), at = (h: number) => new Date(start + h * H);
  function rota_monday() { const d = Date.now() + 40 * 24 * H + 2 * H, day = Math.floor(d / (24 * H)) * 24 * H; return day - ((new Date(day).getUTCDay() + 6) % 7) * 24 * H - 2 * H; }

  it('his planned hours become a gap at once, whichever way the role ends', async () => {
    const admin = await person('admin');
    for (const [i, kind] of (['ended', 'paused', 'lapsed'] as const).entries()) {
      const pro = await person('expert'), from = at(24 * i + 8); expect(await rota.putOn(admin, pro.handle, 'first', from, 4)).toBe('ok');
      const [shift] = await rota.myRota(pro.accountId); expect(await rota.answerRota(pro.accountId, shift.id, true)).toBe('ok');
      const open = async () => (await rota.week(admin, new Date(start))).gaps.first.some((g) => Date.parse(g.from) <= from.getTime() && Date.parse(g.to) >= from.getTime() + 4 * H);
      expect(await open(), kind).toBe(false);
      expect(await rr.takeRoleAway(admin, pro.accountId, 'expert', 'synthetic', kind)).toEqual({ ok: true });
      expect(await open(), kind).toBe(true); expect((await rota.week(admin, new Date(start))).shifts.map((s) => s.who)).not.toContain(pro.handle);
    }
  });

  it('a shift he is in the middle of ends now: the hours he worked stay his, the rest is a gap', async () => {
    const admin = await person('admin'), mod = await person('moderator');
    const id = (await db.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at, answer, answered_at) VALUES ($1, 'moderator', now() - interval '2 hours', now() + interval '6 hours', 'yes', now() - interval '1 day') RETURNING id`, [mod.accountId])).rows[0].id;
    await rr.takeRoleAway(admin, mod.accountId, 'moderator', 'synthetic');
    const s = (await db.query('SELECT taken_off_at, ends_at <= now() AS over, extract(epoch FROM ends_at - starts_at)::int AS secs FROM operational.rota_shifts WHERE id = $1', [id])).rows[0];
    expect(s).toMatchObject({ taken_off_at: null, over: true }); expect(Math.abs(s.secs - 7200)).toBeLessThan(60);
  });

  it('a shift he said he would take from a colleague is open to the others again', async () => {
    const admin = await person('admin'), [a, b, c] = [await person('expert'), await person('expert'), await person('expert')];
    expect(await rota.putOn(admin, a.handle, 'backup', at(100), 4)).toBe('ok'); const [shift] = await rota.myRota(a.accountId); expect(await swaps.askSwap(a, shift.id)).toBe(true);
    const [w] = (await swaps.swapsFor(a)).asked; expect(await swaps.takeSwap(b, w.id)).toBe('ok'); expect((await swaps.swapsToDecide(admin)).map((x) => x.id)).toContain(w.id);
    await rr.takeRoleAway(admin, b.accountId, 'expert', 'synthetic');
    expect((await swaps.swapsToDecide(admin)).map((x) => x.id)).not.toContain(w.id); expect((await swaps.swapsFor(c)).open.map((x) => x.id)).toContain(w.id);
    expect((await rota.myRota(a.accountId)).map((x) => x.id)).toContain(shift.id); // still the first one's until somebody takes it
  });
});
