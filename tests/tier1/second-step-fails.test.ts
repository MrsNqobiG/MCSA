import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * One tap that saves in two steps, when the first is saved and the second fails: he presses again (or the job runs again), and what he
 * was owed must then be there. Each test fails one query, once, as a dropped connection would. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 second-step-fails SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the second step fails', () => {
  let owner: pg.Client, db: typeof import('../../src/lib/server/db');
  const count = async (sql: string, v: unknown[]) => (await owner.query(sql, v)).rowCount;
  const one = async (role = 'member', status = 'none') => {
    const handle = 'ss_' + randomBytes(5).toString('hex');
    const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string;
    return { accountId: id, role, handle };
  };
  /** The first query that matches fails, once, in a step of its own or inside a longer one. The test must see it happen. */
  const failOnce = (store: 'operational' | 'clinical', match: RegExp) => {
    const pool = db.getPool(store), connect = pool.connect.bind(pool) as (...a: unknown[]) => unknown; let failed = 0;
    const wrap = (on: object) => { const real = (Object.getPrototypeOf(on).query as (...a: unknown[]) => unknown).bind(on);
      vi.spyOn(on as { query: () => unknown }, 'query').mockImplementation(((...a: unknown[]) => (!failed && match.test(String(a[0])) ? (failed++, Promise.reject(new Error('connection lost'))) : real(...a))) as never); };
    wrap(pool);
    vi.spyOn(pool, 'connect').mockImplementation(((...a: unknown[]) => (a.length ? connect(...a) : (connect() as Promise<pg.PoolClient>).then((c) => { wrap(c); return c; }))) as never);
    return () => failed;
  };
  const press = async (run: () => Promise<unknown>) => { try { return { got: await run() }; } catch { return { error: true }; } };
  const lineFor = (who: string, why: string) => count('SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = $2', [who, why]);

  beforeAll(async () => {
    db = await import('../../src/lib/server/db'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { // other files read the newest role, event and power cut
      for (const [t, by] of [['power_cuts', 'put_by'], ['events', 'posted_by']]) await owner.query(`DELETE FROM operational.${t} WHERE ${by} IN (SELECT id FROM operational.accounts WHERE handle LIKE 'ss\\_%')`);
      await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'ss\\_%'`); await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it.each([/FROM operational\.event_coming WHERE event_id/, /INTO operational\.notifications/])('a called-off event: the men who are coming are told, on the second press', async (at) => {
    const ev = await import('../../src/lib/server/events'), admin = await one('admin'), man = await one(), from = new Date(Date.now() + 3 * 86_400_000);
    const e = await ev.postEvent(admin, { kind: 'braai', title: 'Braai', about: 'Bring your own meat, we bring the fire.', host: 'MCSA team', province: 'Gauteng', place: 'The park', tickets: null, from, to: new Date(from.getTime() + 3_600_000) } as never);
    await owner.query('INSERT INTO operational.event_coming (event_id, account_id) VALUES ($1, $2)', [e, man.accountId]);
    const failed = failOnce('operational', at), go = () => ev.callOffEvent(admin, e, 'Rain');
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    await expect.poll(() => lineFor(man.accountId, 'eventOff'), { timeout: 2000 }).toBe(1);
    expect(await press(go)).not.toEqual({ error: true }); expect(await lineFor(man.accountId, 'eventOff')).toBe(1); // and only once
  });

  it.each([/INTO operational\.approvals/, /INTO operational\.notifications/])('a second look that gives a role back: he is told so only when another admin has it to decide', async (at) => {
    const rr = await import('../../src/lib/server/role-removal'), [took, admin, man] = [await one('admin'), await one('admin'), await one()];
    const id = (await owner.query(`INSERT INTO operational.role_removals (account_id, was, reason, removed_by, look_enc, look_at) VALUES ($1, 'moderator', 'A reason', $2, '\\x00', now()) RETURNING id`, [man.accountId, took.accountId])).rows[0].id;
    const failed = failOnce('operational', at), go = () => rr.answerLook(admin, id, 'changes', 'He was right');
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    expect(await lineFor(man.accountId, 'lookAnswered')).toBe(0); // nothing was saved, so nobody is told
    expect(await press(go)).toEqual({ got: { ok: true, next: 'approval' } }); expect(await lineFor(man.accountId, 'lookAnswered')).toBe(1);
    expect(await count(`SELECT 1 FROM operational.approvals WHERE subject_id = $1 AND kind = 'give_role' AND outcome IS NULL`, [man.accountId])).toBe(1);
  });

  it.each([/FROM operational\.rota_shifts WHERE taken_off_at/, /INTO operational\.notifications/])('a power cut: the people on the plan are told, on the second press', async (at) => {
    const pc = await import('../../src/lib/server/power-cuts'), admin = await one('admin'), pro = await one('expert', 'verified'), from = new Date(Math.ceil(Date.now() / 3_600_000 + 5 + Math.random() * 600) * 3_600_000), heard = Object.keys(pc.HEARD)[0] as import('../../src/lib/server/power-cuts').Heard;
    await owner.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at, put_by) VALUES ($1, 'first', $2, $3, $4)`, [pro.accountId, from, new Date(from.getTime() + 4 * 3_600_000), admin.accountId]);
    const failed = failOnce('operational', at), go = () => pc.addCut(admin, null, from, 2, heard);
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    await expect.poll(() => lineFor(pro.accountId, 'powerCut'), { timeout: 2000 }).toBe(1);
    expect(await press(go)).not.toEqual({ error: true }); expect(await lineFor(pro.accountId, 'powerCut')).toBe(1); // and only once
  });

  it('a brother asks for a rally on his post: if the line to him is lost, the next ask tells him', async () => {
    const [posts, rally] = [await import('../../src/lib/server/posts'), await import('../../src/lib/server/rally')], [me, a, b] = [await one(), await one(), await one()];
    const p = await posts.createPost({ accountId: me.accountId, roomId: 'father', body: 'Lost my job today.' }) as { postId: string };
    const failed = failOnce('operational', /INTO operational\.notifications/);
    expect(await press(() => rally.requestRally(a.accountId, p.postId, true))).toEqual({ error: true }); expect(failed()).toBe(1);
    expect(await count('SELECT 1 FROM operational.rally_requests WHERE post_id = $1', [p.postId])).toBe(0); // told it was not saved, and it was not
    await rally.requestRally(b.accountId, p.postId, true); await rally.requestRally(a.accountId, p.postId, true);
    await expect.poll(() => lineFor(me.accountId, 'rally_ask'), { timeout: 2000 }).toBe(1);
  });

  it('a post that asks for a rally: the ask is there after he sends it again', async () => {
    const posts = await import('../../src/lib/server/posts'), me = await one(), room = 'father', clientRef = randomUUID();
    const failed = failOnce('operational', /INTO operational\.rally_requests/), go = () => posts.createPost({ accountId: me.accountId, roomId: 'father', body: 'Looking for work, brothers.', rally: true, clientRef });
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    expect(await press(go)).toMatchObject({ got: { ok: true } });
    expect(await count('SELECT 1 FROM operational.rally_requests WHERE account_id = $1', [me.accountId])).toBe(1);
  });

  it('the clinical lead’s job is taken away: his sessions end, on the second press', async () => {
    const sup = await import('../../src/lib/server/supervision'), admin = await one('admin'), lead = await one('expert', 'verified');
    await owner.query('DELETE FROM operational.supervisors'); await owner.query(`INSERT INTO operational.supervisors (account_id, derived_from) VALUES ($1, 'test')`, [lead.accountId]);
    await owner.query(`INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, [randomBytes(32).toString('hex'), lead.accountId]);
    const failed = failOnce('operational', /DELETE FROM operational\.sessions/), go = () => sup.takeSupervision(admin, 'A reason');
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    expect(await lineFor(lead.accountId, 'supervisionEnded')).toBe(1);
    expect(await count('SELECT 1 FROM operational.sessions WHERE account_id = $1', [lead.accountId])).toBe(0);
  });

  it('a second look that can not give the role back is not saved, and nobody is told that it was', async () => {
    const rr = await import('../../src/lib/server/role-removal'), ap = await import('../../src/lib/server/approvals'), [took, admin] = [await one('admin'), await one('admin')];
    const look = async (man: { accountId: string }, was: string) => (await owner.query(`INSERT INTO operational.role_removals (account_id, was, reason, removed_by, look_enc, look_at) VALUES ($1, $2, 'A reason', $3, '\\x00', now()) RETURNING id`, [man.accountId, was, took.accountId])).rows[0].id as string;
    const open = (id: string) => count('SELECT 1 FROM operational.role_removals WHERE id = $1 AND look_outcome IS NULL', [id]);
    for (const was of ['moderator', 'expert']) { // a staff member again since
      const man = await one('moderator'), id = await look(man, was);
      expect(await rr.answerLook(admin, id, 'changes', 'He was right')).toEqual({ ok: false, reason: 'no_such' });
      expect([await open(id), await lineFor(man.accountId, 'lookAnswered')]).toEqual([1, 0]);
      expect(await rr.answerLook(admin, id, 'stays', 'He has a role again')).toEqual({ ok: true, next: 'none' });
    }
    const other = await one(), a = await look(other, 'moderator'); await ap.askRole(took, other.handle, 'admin', 'A different role');
    expect(await rr.answerLook(admin, a, 'changes', 'He was right')).toEqual({ ok: false, reason: 'already' }); expect([await open(a), await lineFor(other.accountId, 'lookAnswered')]).toEqual([1, 0]);
    const same = await one(), b = await look(same, 'moderator'); await ap.askRole(took, same.handle, 'moderator', 'The same role'); // it already waits: a yes
    expect(await rr.answerLook(admin, b, 'changes', 'He was right')).toEqual({ ok: true, next: 'approval' }); expect(await lineFor(same.accountId, 'lookAnswered')).toBe(1);
    expect(await count('SELECT 1 FROM operational.approvals WHERE subject_id = $1', [same.accountId])).toBe(1);
  });
});
