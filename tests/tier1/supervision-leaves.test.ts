import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { letters } from '../e2e/made-up';

/** F470 (N48) — support times booked with the clinical lead, when the lead or the professional who booked one stops being staff. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 supervision-leaves SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('nobody waits for a support time that is not coming (Tier 1)', () => {
  let sv: typeof import('../../src/lib/server/supervision'), rr: typeof import('../../src/lib/server/role-removal'), sb: typeof import('../../src/lib/server/staff-step-back'), rights: typeof import('../../src/lib/server/rights'), n: typeof import('../../src/lib/server/notifications'), db: pg.Client;
  type Who = { accountId: string; role: string };
  const one = async (role: string): Promise<Who> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['sl_' + letters(), role, role === 'expert' ? 'verified' : 'none'])).rows[0].id });
  const told = async (w: Who, why: string) => (await n.listNotifications(w.accountId)).filter((x) => x.why === why).length;
  const soon = (h: number) => new Date(Date.now() + h * 3_600_000);
  /** the lead, a professional with a time booked, and one with nothing booked */
  const setUp = async () => {
    await db.query('DELETE FROM operational.supervisors'); const [admin, lead, pro, other] = [await one('admin'), await one('expert'), await one('expert'), await one('expert')];
    await db.query('INSERT INTO operational.supervisors (account_id) VALUES ($1)', [lead.accountId]);
    expect(await sv.offerTime(lead, soon(48), 30, 'A call, set up by the team')).toBe('ok'); expect(await sv.offerTime(lead, soon(72), 30, 'A call, set up by the team')).toBe('ok');
    const time = (await db.query('SELECT id FROM operational.supervision_times WHERE supervisor_id = $1 ORDER BY starts_at', [lead.accountId])).rows[0].id as string;
    expect(await sv.book(pro, time)).toBe(true); await expect.poll(() => told(lead, 'supervisionTime')).toBe(1); return { admin, lead, pro, other, time };
  };
  const ways: [string, (who: Who, admin: Who) => Promise<unknown>][] = [
    ['asks for his account to be deleted', (w) => rights.requestDeletion(w.accountId)],
    ['loses his role', (w, a) => rr.takeRoleAway(a, w.accountId, 'expert', 'synthetic reason')],
    ['steps back, and the undo time is over', async (w) => { expect(await sb.stepBackAsStaff(w.accountId)).toBe('ok'); await db.query(`UPDATE operational.staff_step_backs SET takes_effect_at = now() - interval '1 minute' WHERE account_id = $1`, [w.accountId]); await sb.finishStaffStepBacks(); }]
  ];
  beforeAll(async () => {
    [sv, rr, sb, rights, n] = await Promise.all([import('../../src/lib/server/supervision'), import('../../src/lib/server/role-removal'), import('../../src/lib/server/staff-step-back'), import('../../src/lib/server/rights'), import('../../src/lib/server/notifications')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); return async () => { await db.query('DELETE FROM operational.supervisors'); await db.end(); };
  });

  it.each(ways)('the clinical lead %s: the one who booked a time is told once, nobody else is', async (_w, go) => {
    const { admin, lead, pro, other } = await setUp(); await go(lead, admin);
    expect(await sv.whoSupervises()).toBeNull(); await expect.poll(() => told(pro, 'supervisionEnded')).toBe(1); expect(await told(other, 'supervisionEnded')).toBe(0);
  });
  it.each(ways)('the professional who booked %s: the time is free again and the lead is told', async (_w, go) => {
    const { admin, lead, pro, other, time } = await setUp(); await go(pro, admin);
    await expect.poll(() => told(lead, 'supervisionTime')).toBe(2); expect(await sv.book(other, time)).toBe(true);
  });
  it('a time that has been stays on record as it was', async () => {
    const { pro, time } = await setUp(); await db.query(`UPDATE operational.supervision_times SET starts_at = now() - interval '1 day' WHERE id = $1`, [time]); await rights.requestDeletion(pro.accountId);
    expect((await db.query('SELECT booked_by FROM operational.supervision_times WHERE id = $1', [time])).rows[0].booked_by).toBe(pro.accountId);
  });
});
