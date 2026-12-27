import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F346 (N49) — men see a professional's real name, council and number only after his own yes and a person's check. Real database, synthetic names. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 professional names SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('his real name (Tier 1)', () => {
  let n: typeof import('../../src/lib/server/pro-name'), ex: typeof import('../../src/lib/server/experts'), owner: pg.Client; const ids: string[] = [], NUMBER = 'SYN-REG-' + randomBytes(3).toString('hex');
  const person = async (role: string, status = 'none') => { const handle = 'pn_' + randomBytes(4).toString('hex'), accountId = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; ids.push(accountId); return { accountId, handle, role }; };
  const pro = async (status = 'verified', number: string | null = NUMBER) => { const p = await person('expert', status), { encryptField } = await import('../../src/lib/server/crypto'); await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages, registration_number_enc) VALUES ($1, 'Counsellor', '3–5', '{English}', $2)`, [p.accountId, number ? encryptField(number) : null]); return p; };
  const shown = async (h: string) => (await ex.listVerifiedExperts()).find((e) => e.handle === h), waits = async (id: string) => (await n.namesToCheck(500)).find((x) => x.id === id);
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); [n, ex] = await Promise.all([import('../../src/lib/server/pro-name'), import('../../src/lib/server/experts')]); });
  afterAll(async () => { await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [ids]); await owner.end(); });

  it('nothing shows on his word alone; after a check all three show; a change hides it again; taken back, it is gone from the database', async () => {
    const p = await pro(), mod = await person('moderator'); expect((await shown(p.handle))!.real).toBeNull();
    expect(await n.askName(p.accountId, '  Sipho   Synthetic ', 'SACSSP')).toEqual({ ok: true }); expect((await shown(p.handle))!.real).toBeNull(); const w = (await waits(p.accountId))!; expect(w).toMatchObject({ name: 'Sipho Synthetic', council: 'SACSSP' }); expect(JSON.stringify(w)).not.toContain(NUMBER);
    expect(await n.decideName(mod, p.accountId, w.seen, true)).toEqual({ ok: true }); expect((await shown(p.handle))!.real).toEqual({ name: 'Sipho Synthetic', council: 'SACSSP', number: NUMBER });
    expect((await owner.query(`SELECT count(*)::int AS n FROM audit.log WHERE event_type = 'registration.decrypt' AND actor = $1`, [mod.accountId])).rows[0].n).toBe(1);
    expect((await owner.query(`SELECT count(*)::int AS n FROM audit.log WHERE meta::text LIKE '%Sipho Synthetic%' OR meta::text LIKE $1`, [`%${NUMBER}%`])).rows[0].n, 'never in the log').toBe(0);
    expect(await n.askName(p.accountId, 'Sipho Synthetic', 'SACSSP')).toEqual({ ok: true }); expect((await shown(p.handle))!.real, 'the same again takes nothing down').not.toBeNull();
    const { exportData } = await import('../../src/lib/server/rights'); expect(JSON.stringify(await exportData(p.accountId))).toContain('"name":"Sipho Synthetic"');
    await n.askName(p.accountId, 'Sipho Other', 'SACSSP'); expect((await shown(p.handle))!.real).toBeNull(); expect(await n.takeNameBack(p.accountId)).toBe(true); expect(await waits(p.accountId)).toBeUndefined();
    expect((await owner.query('SELECT real_name, council, name_asked_at, registration_shown FROM operational.expert_profiles WHERE account_id = $1', [p.accountId])).rows[0]).toEqual({ real_name: null, council: null, name_asked_at: null, registration_shown: null });
  });
  it('sent back: he reads why, it leaves the list, and sending it again asks again; a changed name is not approved unread', async () => {
    const p = await pro(), mod = await person('moderator'); await n.askName(p.accountId, 'Thabo Test', 'HPCSA'); const seen = (await waits(p.accountId))!.seen;
    expect(await n.decideName(mod, p.accountId, seen, false, ' ')).toEqual({ ok: false, reason: 'words' }); await n.askName(p.accountId, 'Thabo Testing', 'HPCSA'); expect(await n.decideName(mod, p.accountId, seen, true)).toEqual({ ok: false, reason: 'gone' });
    expect(await n.decideName(mod, p.accountId, (await waits(p.accountId))!.seen, false, 'the paper has another surname')).toEqual({ ok: true }); expect(await n.myName(p.accountId)).toMatchObject({ state: 'back', toHim: 'the paper has another surname' }); expect(await waits(p.accountId)).toBeUndefined();
    await n.askName(p.accountId, 'Thabo Testing', 'HPCSA'); expect((await n.myName(p.accountId))!.state).toBe('waiting');
  });
  it('who may not: a member or another professional can not check, one not checked yet or with no number can not ask, and nonsense is refused', async () => {
    const p = await pro(), other = await pro(), wait = await pro('pending'), bare = await pro('verified', null), man = await person('member'); await n.askName(p.accountId, 'Neo Name', 'HPCSA'); const seen = (await waits(p.accountId))!.seen;
    for (const s of [other, man, p]) expect(await n.decideName(s, p.accountId, seen, true)).toEqual({ ok: false, reason: 'forbidden' });
    expect(await n.askName(wait.accountId, 'Neo Name', 'HPCSA')).toEqual({ ok: false, reason: 'not_verified' }); expect(await n.askName(bare.accountId, 'Neo Name', 'HPCSA')).toEqual({ ok: false, reason: 'no_number' });
    for (const bad of ['', 'ab', 'x'.repeat(81), 'Call 12345', 'www.me.com', '<b>me</b>']) expect(await n.askName(other.accountId, bad, 'HPCSA'), bad).toEqual({ ok: false, reason: 'name' }); expect(await n.askName(other.accountId, 'Neo Name', 'MCSA')).toEqual({ ok: false, reason: 'council' });
  });
  it('"I am a man": off until he says it, and only on his own word', async () => {
    const p = await pro(), wait = await pro('pending'); expect((await shown(p.handle))!.man).toBe(false); expect(await n.sayMan(p.accountId, true)).toBe(true); expect((await shown(p.handle))!.man).toBe(true); await n.sayMan(p.accountId, false); expect((await shown(p.handle))!.man).toBe(false); expect(await n.sayMan(wait.accountId, true)).toBe(false);
    expect((await owner.query(`SELECT meta::text AS t FROM audit.log WHERE event_type = 'expert.man_set' AND actor = $1`, [p.accountId])).rows.map((r) => r.t).join()).not.toMatch(/true|false/);
  });
});
