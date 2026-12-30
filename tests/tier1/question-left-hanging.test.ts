import { afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F475 (HP-22, HP-23, AD-03) — he asked a professional a question and that professional's role ends: he is told, so he can ask somebody else. One question of a kind may wait at a time, so an unanswerable one also stands in his way. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 question-left-hanging SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('a question to a professional who leaves (Tier 1)', async () => {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); if (HAVE_DB) await db.connect(); afterAll(() => db.end());
  const [ask, rr, rights, n, back] = await Promise.all([import('../../src/lib/server/ask-expert'), import('../../src/lib/server/role-removal'), import('../../src/lib/server/rights'), import('../../src/lib/server/notifications'), import('../../src/lib/server/staff-step-back')]);
  type Who = { accountId: string; role: string; handle: string };
  const person = async (role = 'member'): Promise<Who> => {
    const handle = 'ql_' + randomBytes(5).toString('hex'), accountId = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id;
    if (role === 'expert') await db.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Psychologist', '6–10', ARRAY['English'])`, [accountId]);
    return { accountId, role, handle };
  };
  const send = async (m: Who, p: Who) => { const r = await ask.askExpert({ accountId: m.accountId, expertHandle: p.handle, text: 'synthetic question', consented: true }); if (!r.ok) throw new Error(r.reason); return r.id; };
  const told = async (m: Who) => (await n.listNotifications(m.accountId)).filter((x) => x.why === 'questionLeft');

  it('told once, however the role ends; and the line leads to his questions, without his words in it', async () => {
    const admin = await person('admin');
    for (const kind of ['ended', 'paused', 'lapsed'] as const) {
      const pro = await person('expert'), man = await person(); await send(man, pro);
      expect(await rr.takeRoleAway(admin, pro.accountId, 'expert', 'synthetic', kind)).toEqual({ ok: true });
      await expect.poll(async () => (await told(man)).length, { message: kind }).toBe(1); const [line] = await told(man);
      expect(line.href).toBe('/ask-expert/mine'); expect(line.text).not.toContain('synthetic'); expect(line.text).not.toContain(pro.handle);
    }
  });
  it('also when the professional asks for his account to be deleted', async () => {
    const pro = await person('expert'), man = await person(); await send(man, pro); await rights.requestDeletion(pro.accountId); await expect.poll(async () => (await told(man)).length).toBe(1);
  });
  it('also when he steps back himself', async () => {
    const pro = await person('expert'), man = await person(); await send(man, pro); await db.query(`INSERT INTO operational.staff_step_backs (account_id, was, takes_effect_at) VALUES ($1, 'expert', now() - interval '1 minute')`, [pro.accountId]);
    await back.finishStaffStepBacks(); await expect.poll(async () => (await told(man)).length).toBe(1);
  });
  it('not a man who has his answer, took his question back, or asked somebody else', async () => {
    const admin = await person('admin'), [pro, other] = [await person('expert'), await person('expert')], [a, b, c, waits] = [await person(), await person(), await person(), await person()];
    const q = await send(a, pro); expect(await ask.answerQuestion({ id: q, expertId: pro.accountId, text: 'synthetic answer' })).toEqual({ ok: true });
    expect(await ask.withdrawQuestion(b.accountId, await send(b, pro))).toBe(true); await send(c, other); await send(waits, pro);
    await rr.takeRoleAway(admin, pro.accountId, 'expert', 'synthetic'); await expect.poll(async () => (await told(waits)).length).toBe(1);
    for (const m of [a, b, c]) expect(await told(m)).toEqual([]);
  });
});
