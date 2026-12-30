import { letterRead } from '../helpers/made-up-letter';
import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F371 (RS-05). Real database. Totals of who said yes and who stopped: each man once, his last word counts, small numbers hidden, and only an admin reads it. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 research consent SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('who said yes to research', () => {
  let C: typeof import('../../src/lib/server/research-consent'), T: typeof import('../../src/lib/server/studies'), db: pg.Client; type Me = { accountId: string; role: string }; let a: Me, b: Me;
  const one = async (role = 'member'): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [`rc_${randomBytes(5).toString('hex')}`, role])).rows[0].id });
  const men = (n: number) => Promise.all(Array.from({ length: n }, () => one())), say = (m: Me, yes: boolean) => db.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, 'research', $2, 'rc-test')`, [m.accountId, yes]);
  const study = async (tier: 'B' | 'C') => { const r = await T.startStudy(a, tier, 'Made-up consent study'); if (!r.ok) throw new Error(r.reason); await T.saveStudy(a, r.id, 1, { title: 'Made-up consent study', about: 'x', collects: 'x', ethicsBy: 'x', ethicsRef: 'x' }); await letterRead(a, b, r.id); await T.openStudy(b, r.id, 2, 'Read it.'); return r.id; };
  beforeAll(async () => {
    [C, T] = [await import('../../src/lib/server/research-consent'), await import('../../src/lib/server/studies')]; db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b] = [await one('admin'), await one('admin')];
    await db.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ('rc-test', 'research', 'Made-up words') ON CONFLICT DO NOTHING`);
    return async () => { await db.query(`DELETE FROM operational.studies WHERE title = 'Made-up consent study'`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'rc\\_%'`); await db.query(`DELETE FROM operational.consent_wordings WHERE version = 'rc-test'`); await db.end(); };
  });

  it('his last word counts, once; a no that was never a yes is not "stopped"', async () => {
    const before = await C.consentTiers(a), group = await men(40), n = (x: number | null) => x ?? 0;
    for (const m of group.slice(0, 30)) { await say(m, true); await say(m, true); } for (const m of group.slice(20, 30)) await say(m, false); for (const m of group.slice(30)) await say(m, false);
    const now = await C.consentTiers(a); expect(now.ever).toBe(true); expect(Math.abs(n(now.a) - n(before.a) - 20)).toBeLessThanOrEqual(10); expect(n(now.aStopped)).toBeGreaterThanOrEqual(10); expect(n(now.aStopped) - n(before.aStopped), 'the ten who never said yes are not in it').toBeLessThanOrEqual(15);
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = ANY($1)', [group.map((m) => m.accountId)]); expect(await C.consentTiers(a), 'men who asked to be deleted are not counted').toEqual(before);
  });
  it('a man in two studies counts once; one who leaves moves from "in" to "left"; nine are not shown', async () => {
    const [s1, s2] = [await study('B'), await study('B')], clean = (await C.consentTiers(a)).b === null, group = await men(12); for (const m of group.slice(0, 9)) for (const s of [s1, s2]) expect(await T.answerStudy(m, s, null, true, 2)).toEqual({ ok: true });
    if (clean) expect((await C.consentTiers(a)).b, 'nine men, eighteen yeses').toBeNull(); for (const m of group.slice(9)) await T.answerStudy(m, s1, null, true, 2); const t = await C.consentTiers(a); if (clean) expect(t.b).toBe(10); expect(t.b).not.toBeNull();
    for (const m of group) for (const s of [s1, s2]) await T.leaveStudy(m, s, null); const u = await C.consentTiers(a); if (clean) expect(u.b).toBeNull(); expect(u.bcStopped).not.toBeNull();
  });
  it('only an admin, checked in the database too', async () => {
    for (const role of ['member', 'expert', 'moderator']) await expect(C.consentTiers(await one(role))).rejects.toThrow('forbidden'); await expect(C.consentTiers({ accountId: (await one()).accountId, role: 'admin' })).rejects.toThrow('forbidden');
  });
});
