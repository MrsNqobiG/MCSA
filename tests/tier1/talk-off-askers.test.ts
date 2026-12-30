// F474 (BM-16, N12, PR-39): a talk is called off. A man who sent a question ahead is waiting for it as much as one who said he is coming, so he is told too, once. Real database.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 talk-off-askers SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F474: who hears that a talk is off', async () => {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await db.connect();
  afterAll(() => db.end());
  const [E, q, n] = await Promise.all([import('../../src/lib/server/events'), import('../../src/lib/server/talk-questions'), import('../../src/lib/server/notifications')]);
  const person = async (role = 'member') => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['ta_' + randomBytes(5).toString('hex'), role, role === 'expert' ? 'verified' : 'none'])).rows[0].id as string });
  const off = async (m: { accountId: string }) => (await n.listNotifications(m.accountId)).filter((x) => x.why === 'eventOff');

  it('the man who asked is told, once also when he is coming too; one who took his question back is not', async () => {
    const [admin, pro, asked, both, coming, back] = [await person('admin'), await person('expert'), await person(), await person(), await person(), await person()];
    const t = (await db.query(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record, status) VALUES ($1, 'A synthetic talk', 'Something to talk about', now() + interval '3 days', 45, 'audio', 'A written copy', true, false, 'scheduled') RETURNING id`, [pro.accountId])).rows[0].id;
    const e = (await db.query(`INSERT INTO operational.events (kind, title, about, host, starts_at, ends_at, talk_id) VALUES ('talk', 'A synthetic talk', 'Something to talk about', 'A host', now() + interval '3 days', now() + interval '3 days 45 minutes', $1) RETURNING id`, [t])).rows[0].id as string;
    for (const m of [asked, both, both, back]) expect(await q.ask(m.accountId, e, 'How do I begin?', randomUUID())).toEqual({ ok: true });
    for (const m of [both, coming]) expect(await E.setComing(m.accountId, e, true)).toBe(true);
    const [his] = (await q.askPage(back.accountId, e))!.mine; expect(await q.takeBack(back.accountId, e, his.id)).toBe(true);
    expect(await E.callOffEvent(admin, e, 'The professional is ill.')).toBe(true);
    for (const m of [asked, both, coming]) await expect.poll(async () => (await off(m)).length).toBe(1);
    expect(await off(back)).toEqual([]);
  });
});
