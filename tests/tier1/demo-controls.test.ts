import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F244 (AD-16) — demo is on only by the server's own setting; made-up accounts are the seeded ones; a walk is kept as a step number only. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 demo-controls SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('demo controls (Tier 1)', () => {
  let D: typeof import('../../src/lib/server/demo-controls'), db: pg.Client, me: { accountId: string; role: string }; const tag = randomBytes(4).toString('hex');
  const make = async (role: string, source: string) => { const h = `dc_${role}_${source.replace(/\W/g, '')}_${tag}`; await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, source) VALUES ($1, $2, 'x', $3)`, [h, role, source]); return h; };
  beforeAll(async () => { D = await import('../../src/lib/server/demo-controls'); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); me = { role: 'admin', accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'admin', 'x') RETURNING id`, ['dc_' + tag])).rows[0].id }; return () => db.end(); });
  afterEach(() => vi.unstubAllEnvs());

  it('lists the seeded accounts by role, and never one a person made', async () => {
    const seeded = await make('member', 'seed-demo'), real = await make('member', 'app'), all = (await D.demo(me)).accounts, names = all.flatMap((r) => r.handles);
    expect(all.find((r) => r.role === 'member')!.handles).toContain(seeded); expect(names).not.toContain(real); expect(names).not.toContain('dc_' + tag); expect(Object.keys(all[0]).sort()).toEqual(["handles", "more", "role"]);
  });
  it('says what must still be signed before real men, from the launch list', async () => {
    const g = (await import('../../config/prelaunch-gates.v0.json')).default.gates; expect((await D.demo(me)).open).toEqual(g.filter((x) => x.blockingForProduction && !x.signedOff).map((x) => x.title));
  });
  it('keeps a walk: the last one counts, with the step that went wrong; nothing else gets in', async () => {
    expect(await D.walked(me, 'help', 2)).toBe(true); expect((await D.demo(me)).last.help).toMatchObject({ stuckAt: 2, who: 'dc_' + tag }); expect(await D.walked(me, 'help', null)).toBe(true); expect((await D.demo(me)).last.help.stuckAt).toBeNull();
    for (const [p, s] of [['nope', null], ['help', 4], ['help', 0], ['help', 1.5], ['constructor', null]] as const) expect(await D.walked(me, p, s), `${p} ${s}`).toBe(false);
    expect((await db.query(`SELECT count(*)::int n FROM operational.demo_runs WHERE walked_by = $1`, [me.accountId])).rows[0].n).toBe(2);
  });
  it('admins only', async () => { for (const role of ['member', 'moderator', 'expert']) for (const f of [D.demo({ ...me, role }), D.walked({ ...me, role }, 'help', null)]) await expect(f).rejects.toThrow('forbidden'); });
});
