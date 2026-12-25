import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { STEPS } from '../../src/routes/expert/practice/steps';

/** PR-19, the practice record (operator, 25 Dec: "keep records") — Tier 1, real database. */
const HAVE_DB = ['OPERATIONAL', 'AUDIT'].every((n) => process.env[`PG_URL_${n}`]);
if (!HAVE_DB) console.error('TIER-1 practice-log SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('practice records', () => {
  let p: typeof import('../../src/lib/server/practice'), op: pg.Pool;
  const last = STEPS.length;
  const man = async () => {
    const id = await import('../../src/lib/server/identity'), handle = 'P_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  beforeAll(async () => { p = await import('../../src/lib/server/practice'); op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }); });
  afterAll(() => op?.end());

  it('keeps when he began, how far he got and when he finished; one step at a time', async () => {
    const a = await man(), run = await p.startPractice(a.id);
    expect((await p.practiceOf(a.id))[0]).toMatchObject({ reached: 2, finishedAt: null });
    await p.reachPractice(a.id, run, last); // a step he skipped to is not a step he did
    expect((await p.practiceOf(a.id))[0]).toMatchObject({ reached: 2, finishedAt: null });
    for (let s = 3; s <= last; s++) await p.reachPractice(a.id, run, s);
    const done = (await p.practiceOf(a.id))[0];
    expect(done.reached).toBe(last); expect(done.finishedAt).toBeInstanceOf(Date);
    await p.reachPractice(a.id, run, last);
    expect((await p.practiceOf(a.id))[0]).toEqual(done);
  });
  it('nobody can move another professional\'s record; admins see all of them, by handle', async () => {
    const a = await man(), b = await man(), run = await p.startPractice(a.id);
    await p.reachPractice(b.id, run, 3); await p.reachPractice(a.id, 'not-an-id', 3);
    expect((await p.practiceOf(a.id))[0].reached).toBe(2);
    expect(await p.practiceOf(b.id)).toEqual([]);
    expect((await p.practiceLog()).filter((r) => r.by === a.handle)).toHaveLength(1);
  });
  it('has nowhere to put what he typed, a score, or a man; it is in his download and goes with his account', async () => {
    const cols = (await op.query(`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'operational' AND table_name = 'practice_runs' ORDER BY 1`)).rows.map((r) => r.c);
    expect(cols).toEqual(['account_id', 'captured_at', 'derived_from', 'finished_at', 'id', 'pipeline_version', 'reached', 'source', 'started_at']);
    const a = await man(); await p.startPractice(a.id);
    const rights = await import('../../src/lib/server/rights');
    expect(((await rights.exportData(a.id)) as any).practiceShifts).toHaveLength(1);
    expect((await op.query(`SELECT confdeltype AS d FROM pg_constraint WHERE conrelid = 'operational.practice_runs'::regclass AND contype = 'f'`)).rows).toEqual([{ d: 'c' }]);
  });
  it('only a verified professional can practise, and only an admin opens the list', async () => {
    const page = await import('../../src/routes/expert/practice/+page.server'), list = await import('../../src/routes/admin/practice/+page.server');
    const ask = (fn: any, role: string) => (async () => fn({ locals: { session: { accountId: '0', handle: 'x', role, expertStatus: 'verified', mfaEnrolled: true } }, setHeaders() {}, url: new URL('http://x/'), request: new Request('http://x/', { method: 'POST', body: new FormData() }) }))();
    for (const role of ['member', 'moderator', 'admin']) await expect(ask(page.actions.go, role), role).rejects.toMatchObject({ status: 403 });
    for (const role of ['member', 'moderator', 'expert']) await expect(ask(list.load, role), role).rejects.toMatchObject({ status: 403 });
  });
});
