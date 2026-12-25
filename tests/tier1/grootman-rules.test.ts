import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F158 (GM-27, GM-31) — the rules a grootman has read, and his own log. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 grootman-rules SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('grootman rules and his own record', () => {
  let id: typeof import('../../src/lib/server/identity'), t: typeof import('../../src/lib/server/grootman-task'), r: typeof import('../../src/lib/server/grootman-rules');
  let rights: typeof import('../../src/lib/server/rights'), op: pg.Pool, audit: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'T_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pair = async (talk = true) => {
    const [man, g] = [await join(), await join()];
    const m = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test') RETURNING id`, [man.id, g.id])).rows[0].id as string;
    if (talk) await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)', [man.id, g.id]);
    return { man, g, m };
  };
  beforeAll(async () => {
    [id, t, r, rights] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/grootman-task'), import('../../src/lib/server/grootman-rules'), import('../../src/lib/server/rights')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }); audit = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await op.end(); await audit.end(); };
  });

  it('F161 (N106): what he did is his own: his men past and present, the goals he co-signed, the tasks he stood by for', async () => {
    const { man, g, m } = await pair(), other = await pair();
    await op.query('UPDATE operational.mentorship SET status = $2 WHERE id = $1', [m, 'ended']);
    const second = await join(); await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'test')`, [second.id, g.id]);
    for (const [who, what] of [[g.id, 'goal.cosigned'], [g.id, 'goal.cosigned'], [g.id, 'grootman.task_confirmed'], [g.id, 'grootman.task_set'], [other.g.id, 'goal.cosigned']]) await audit.query('INSERT INTO audit.log (actor, event_type) VALUES ($1, $2)', [who, what]);
    expect(await r.whatHeDid(g.id)).toEqual({ men: 2, goals: 2, tasks: 1 });
    expect(await r.whatHeDid(man.id)).toEqual({ men: 0, goals: 0, tasks: 0 });
  });

  it('a grootman says once that he read this version; a man who is not one, or an old page, records nothing', async () => {
    const { man, g } = await pair(), v = r.RULES.version;
    expect(await r.readRules(man.id, v)).toBe('not_grootman'); expect(await r.rulesRead(man.id)).toBeNull();
    for (const old of [v - 1, v + 1]) expect(await r.readRules(g.id, old)).toBe('changed');
    expect(await r.rulesRead(g.id)).toBeNull();
    expect(await Promise.all([1, 2, 3].map(() => r.readRules(g.id, v)))).toEqual(['ok', 'ok', 'ok']);
    const first = await r.rulesRead(g.id); expect(first).toMatchObject({ version: v });
    await r.readRules(g.id, v); expect(await r.rulesRead(g.id)).toEqual(first); // the date is when he first read it
    expect((await r.myRoleLog(g.id)).lines.map((l) => l.did)).toEqual([r.DID['grootman.rules_read']]);
    await op.query('UPDATE operational.grootman_rules_read SET version = $2 WHERE grootman_id = $1', [g.id, v - 1]); // he read an older one
    expect(await r.readRules(g.id, v)).toBe('ok'); expect(await r.rulesRead(g.id)).toMatchObject({ version: v });
    expect((await rights.exportData(g.id) as unknown as { grootman: { rulesRead: unknown } }).grootman.rulesRead).toMatchObject({ version: v });
  });

  it('a man asked to walk with somebody may read and say so before he has said yes', async () => {
    const [g, man] = [await join(), await join()];
    const ask = (await op.query('INSERT INTO operational.grootman_asks (member_id) VALUES ($1) RETURNING id', [man.id])).rows[0].id;
    expect(await r.isGrootman(g.id)).toBe(false);
    await op.query('INSERT INTO operational.grootman_matches (ask_id, grootman_id) VALUES ($1, $2)', [ask, g.id]);
    expect(await r.readRules(g.id, r.RULES.version)).toBe('ok');
  });

  it('his log holds what he did, newest first; never another man\'s, a name or a line; and it pages without a gap', async () => {
    const { man, g, m } = await pair(), two = await pair();
    await t.setTask(g.id, m, { kind: 'fix', line: 'Fix the gate', day: null }); await t.setTask(two.g.id, two.m, { kind: 'fix', line: 'Other', day: null });
    const [{ id: k }] = await t.myTasks(man.id); await t.answerTask(man.id, k, 'yes'); await t.removeTask(g.id, m, k);
    const log = await r.myRoleLog(g.id);
    expect(log.lines.map((l) => l.did)).toEqual([r.DID['grootman.task_removed'], r.DID['grootman.task_set']]);
    expect(JSON.stringify(log)).not.toMatch(new RegExp(`${man.handle}|${man.id}|Fix the gate`));
    expect((await r.myRoleLog(man.id)).lines).toEqual([]); // his answer is his, not a grootman's work
    await audit.query(`INSERT INTO audit.log (actor, event_type, meta) SELECT $1, 'goal.cosigned', '{}' FROM generate_series(1, 60)`, [g.id]);
    const a = await r.myRoleLog(g.id), b = await r.myRoleLog(g.id, a.older);
    expect([a.lines.length, b.lines.length, b.older]).toEqual([50, 12, null]);
    expect((await r.myRoleLog(two.g.id, a.older)).lines.every((l) => l.did === r.DID['grootman.task_set'])).toBe(true); // another man's place opens nothing of his
  });

  it('it goes with his account', async () => {
    const { g } = await pair(); await r.readRules(g.id, r.RULES.version);
    await op.query('DELETE FROM operational.accounts WHERE id = $1', [g.id]);
    expect((await op.query('SELECT 1 FROM operational.grootman_rules_read WHERE grootman_id = $1', [g.id])).rowCount).toBe(0);
  });
});
