import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { eachInTurn } from '../../src/lib/server/run-once';

/** F513 — the jobs that go down a list: one that fails is tried again next time, and everybody after him still gets his turn. Real database, the real jobs. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 jobs-one-each SKIPPED: database not configured. Not closable on a skip.');

it('every one gets a turn, in order, and the first fault is the one that is thrown', async () => {
  const seen: number[] = [];
  await expect(eachInTurn([1, 2, 3, 4], async (n) => { seen.push(n); if (n % 2) throw new Error(`fault ${n}`); })).rejects.toThrow('fault 1');
  expect(seen).toEqual([1, 2, 3, 4]); await expect(eachInTurn([1, 2], async () => {})).resolves.toBeUndefined();
});

describe.skipIf(!HAVE_DB)('one that fails stops nobody else (Tier 1, F513)', () => {
  let owner: pg.Pool; const made: string[] = [];
  const person = async (role = 'member') => { const id = randomUUID(); made.push(id); await owner.query(`INSERT INTO operational.accounts (id, handle, pass_hash, role) VALUES ($1, $2, 'x', $3)`, [id, 'jo_' + id.slice(0, 8), role]); return id; };
  /** any change to this row fails, until `go` */
  const stop = (table: string, column: string, id: string) => owner.query(`CREATE OR REPLACE FUNCTION operational.jo_stop() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'synthetic'; END $$; CREATE TRIGGER jo_stop BEFORE UPDATE ON operational.${table} FOR EACH ROW WHEN (OLD.${column} = '${id}') EXECUTE FUNCTION operational.jo_stop()`);
  const go = () => owner.query('DROP FUNCTION IF EXISTS operational.jo_stop() CASCADE');
  const done = async (table: string, column: string, id: string) => (await owner.query(`SELECT done_at IS NOT NULL AS d FROM operational.${table} WHERE ${column} = $1`, [id])).rows[0].d as boolean;
  beforeAll(() => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); });
  afterAll(async () => { await go(); await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [made]); await owner.end(); });

  it('grootmen who step back: the one behind him still ends, and his men are free to ask again', async () => {
    const { finishStepBacks } = await import('../../src/lib/server/grootman-step-back'), [bad, g, man] = [await person(), await person(), await person()];
    await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [man, g]);
    for (const x of [bad, g]) await owner.query(`INSERT INTO operational.grootman_step_backs (grootman_id, takes_effect_at) VALUES ($1, now() - interval '1 minute')`, [x]);
    await stop('grootman_step_backs', 'grootman_id', bad);
    try { await expect(finishStepBacks()).rejects.toThrow('synthetic'); expect([await done('grootman_step_backs', 'grootman_id', bad), await done('grootman_step_backs', 'grootman_id', g)]).toEqual([false, true]); } finally { await go(); }
    expect((await owner.query('SELECT status FROM operational.mentorship WHERE member_id = $1', [man])).rows[0].status).toBe('ended');
    await finishStepBacks(); expect(await done('grootman_step_backs', 'grootman_id', bad)).toBe(true);
  });

  it('staff who step back: the one behind him still loses the role', async () => {
    const { finishStaffStepBacks } = await import('../../src/lib/server/staff-step-back'), [bad, m] = [await person('moderator'), await person('moderator')];
    for (const x of [bad, m]) await owner.query(`INSERT INTO operational.staff_step_backs (account_id, was, takes_effect_at) VALUES ($1, 'moderator', now() - interval '1 minute')`, [x]);
    const role = async (id: string) => (await owner.query('SELECT role FROM operational.accounts WHERE id = $1', [id])).rows[0].role;
    await stop('staff_step_backs', 'account_id', bad);
    try { await expect(finishStaffStepBacks()).rejects.toThrow('synthetic'); expect([await role(bad), await role(m)]).toEqual(['moderator', 'member']); } finally { await go(); }
    await finishStaffStepBacks(); expect(await role(bad)).toBe('member');
  });
});
