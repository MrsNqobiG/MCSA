import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F473 (N45, N66) — two people agreed on a shift and one of them drops out, or the shift goes: the other one is told. Otherwise he thinks a colleague has it, and at that hour nobody comes. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 swap left hanging SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('nobody counts on a swap that is gone (Tier 1)', () => {
  type Who = { accountId: string; role: string; h: string };
  let r: typeof import('../../src/lib/server/rota'), w: typeof import('../../src/lib/server/rota-swaps'), rr: typeof import('../../src/lib/server/role-removal'), rights: typeof import('../../src/lib/server/rights'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Client, admin: Who;
  const H = 3_600_000;
  const person = async (role: string): Promise<Who> => { const h = 'sl_' + randomBytes(4).toString('hex'); return { h, role, accountId: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id }; };
  const why = async (who: Who) => (await n.listNotifications(who.accountId)).map((x) => x.why);
  /** ann asked, and with `taken` ben said he would */
  const agreed = async (taken = true) => {
    const ann = await person('expert'), ben = await person('expert');
    expect(await r.putOn(admin, ann.h, 'first', new Date((Math.floor(Date.now() / H) + 200) * H), 4)).toBe('ok');
    const [shift] = await r.myRota(ann.accountId); expect(await w.askSwap(ann, shift.id)).toBe(true); const [one] = (await w.swapsFor(ann)).asked;
    if (taken) expect(await w.takeSwap(ben, one.id)).toBe('ok');
    return { ann, ben, shift: shift.id, swap: one.id };
  };
  beforeAll(async () => {
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    [r, w, rr, rights, n] = await Promise.all([import('../../src/lib/server/rota'), import('../../src/lib/server/rota-swaps'), import('../../src/lib/server/role-removal'), import('../../src/lib/server/rights'), import('../../src/lib/server/notifications')]); admin = await person('admin');
  });
  afterAll(async () => { await owner.end(); });

  it('the colleague can\'t after all: the one who asked is told, once', async () => {
    const { ann, ben, swap } = await agreed(); expect(await w.letSwapGo(ben, swap)).toBe(true); await expect.poll(() => why(ann)).toContain('rotaSwapOpen');
    expect(await w.letSwapGo(ben, swap)).toBe(false); expect((await why(ann)).filter((x) => x === 'rotaSwapOpen')).toHaveLength(1); expect(await why(ben)).not.toContain('rotaSwapOpen');
  });
  it('the colleague\'s role ends: the one who asked is told', async () => {
    const { ann, ben } = await agreed(); expect(await rr.takeRoleAway(admin, ben.accountId, 'expert', 'synthetic')).toEqual({ ok: true }); await expect.poll(() => why(ann)).toContain('rotaSwapOpen');
  });
  it('the colleague asks for his account to be deleted: the one who asked is told', async () => {
    const { ann, ben } = await agreed(); await rights.requestDeletion(ben.accountId); await expect.poll(() => why(ann)).toContain('rotaSwapOpen');
  });
  it('an admin takes the shift off the plan: the colleague who would take it is told', async () => {
    const { ben, shift } = await agreed(); expect(await r.takeOff(admin, shift)).toBe(true); await expect.poll(() => why(ben)).toContain('rotaSwapGone');
  });
  it('the role of the one who asked ends, and his shift with it: the colleague is told', async () => {
    const { ann, ben } = await agreed(); expect(await rr.takeRoleAway(admin, ann.accountId, 'expert', 'synthetic')).toEqual({ ok: true }); await expect.poll(() => why(ben)).toContain('rotaSwapGone');
  });
  it('nobody had said he would take it: nobody but the one whose shift it was hears of it', async () => {
    const { ann, ben, shift } = await agreed(false); expect(await r.takeOff(admin, shift)).toBe(true); await expect.poll(() => why(ann)).toContain('rotaOff');
    expect(await why(ann)).not.toContain('rotaSwapGone'); expect(await why(ben)).toEqual([]);
  });
});
