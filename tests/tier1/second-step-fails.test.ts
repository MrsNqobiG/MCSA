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
  /** The first query that matches fails, once. The test must see it happen. */
  const failOnce = (store: 'operational' | 'clinical', match: RegExp) => {
    const pool = db.getPool(store), real = pool.query.bind(pool) as (...a: unknown[]) => unknown; let failed = 0;
    vi.spyOn(pool, 'query').mockImplementation(((...a: unknown[]) => (!failed && match.test(String(a[0])) ? (failed++, Promise.reject(new Error('connection lost'))) : real(...a))) as never);
    return () => failed;
  };
  const press = async (run: () => Promise<unknown>) => { try { return { got: await run() }; } catch { return { error: true }; } };
  const lineFor = (who: string, why: string) => count('SELECT 1 FROM operational.notifications WHERE account_id = $1 AND why = $2', [who, why]);

  beforeAll(async () => {
    db = await import('../../src/lib/server/db'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('care: his message in a closed conversation opens it again and reaches the professional, on the second press', async () => {
    const care = await import('../../src/lib/server/care'), he = randomUUID(), pro = randomUUID(), t = randomUUID(), ref = randomUUID(), told: string[] = [];
    await owner.query(`INSERT INTO clinical.crisis_tickets (id, raised_by, source, severity_tier, status, claimed_by, claimed_at, lease_until) VALUES ($1, $2, 'help', 1, 'claimed', $3, now(), now() + interval '1 hour')`, [t, he, pro]);
    await owner.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', '{"source":"help","tier":1,"hint":"not_safe"}')`, [t]);
    expect(await care.closeThread(t, he)).toBe(true);
    const failed = failOnce('clinical', /'thread_reopened'\)$/);
    const say = () => care.postCareMessage({ ticketId: t, senderId: he, text: 'Are you there?', clientRef: ref }, async (who) => told.push(who));
    expect(await press(say)).toEqual({ error: true }); expect(failed()).toBe(1);
    expect(await press(say)).toMatchObject({ got: { ok: true } });
    expect.soft(told).toEqual([pro]);
    expect((await care.ownThreads(he))[0].closed).toBe(false);
  });

  it('recovery: a code that did not change his passphrase is still his to use', async () => {
    const id = await import('../../src/lib/server/identity'), me = await one(), [code] = await id.regenerateRecoveryCodes(me.accountId);
    const failed = failOnce('operational', /SET pass_hash/), go = () => id.recoverWithCode({ handle: me.handle, code, newPassphrase: 'a new passphrase' });
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    expect(await press(go)).toMatchObject({ got: { ok: true } });
  });

  it('a called-off event: the men who are coming are told, on the second press', async () => {
    const ev = await import('../../src/lib/server/events'), admin = await one('admin'), man = await one(), from = new Date(Date.now() + 3 * 86_400_000);
    const e = await ev.postEvent(admin, { kind: 'braai', title: 'Braai', about: 'Bring your own meat, we bring the fire.', host: 'MCSA team', province: 'Gauteng', place: 'The park', tickets: null, from, to: new Date(from.getTime() + 3_600_000) } as never);
    await owner.query('INSERT INTO operational.event_coming (event_id, account_id) VALUES ($1, $2)', [e, man.accountId]);
    const failed = failOnce('operational', /FROM operational\.event_coming WHERE event_id/), go = () => ev.callOffEvent(admin, e, 'Rain');
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    await expect.poll(() => lineFor(man.accountId, 'eventOff'), { timeout: 2000 }).toBe(1);
  });

  it('a power cut: the people on the plan are told, on the second press', async () => {
    const pc = await import('../../src/lib/server/power-cuts'), admin = await one('admin'), pro = await one('expert', 'verified'), from = new Date(Math.ceil(Date.now() / 3_600_000 + 5 + Math.random() * 600) * 3_600_000), heard = Object.keys(pc.HEARD)[0] as import('../../src/lib/server/power-cuts').Heard;
    await owner.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at, put_by) VALUES ($1, 'first', $2, $3, $4)`, [pro.accountId, from, new Date(from.getTime() + 4 * 3_600_000), admin.accountId]);
    const failed = failOnce('operational', /FROM operational\.rota_shifts WHERE taken_off_at/), go = () => pc.addCut(admin, null, from, 2, heard);
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    await expect.poll(() => lineFor(pro.accountId, 'powerCut'), { timeout: 2000 }).toBe(1);
  });

  it('a second look that gives a role back: he is told so only when another admin has it to decide', async () => {
    const rr = await import('../../src/lib/server/role-removal'), [took, admin, man] = [await one('admin'), await one('admin'), await one()];
    const id = (await owner.query(`INSERT INTO operational.role_removals (account_id, was, reason, removed_by, look_enc, look_at) VALUES ($1, 'moderator', 'A reason', $2, '\\x00', now()) RETURNING id`, [man.accountId, took.accountId])).rows[0].id;
    const failed = failOnce('operational', /lower\(handle\) = lower\(\$1\) AND role = 'member'/), go = () => rr.answerLook(admin, id, 'changes', 'He was right');
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    expect(await count(`SELECT 1 FROM operational.approvals WHERE subject_id = $1 AND kind = 'give_role' AND outcome IS NULL`, [man.accountId])).toBe(1);
  });

  it('a post that asks for a rally: the ask is there after he sends it again', async () => {
    const posts = await import('../../src/lib/server/posts'), me = await one(), room = 'father', clientRef = randomUUID();
    const failed = failOnce('operational', /INTO operational\.rally_requests/), go = () => posts.createPost({ accountId: me.accountId, roomId: room, body: 'Looking for work, brothers.', rally: true, clientRef });
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    expect(await press(go)).toMatchObject({ got: { ok: true } });
    expect(await count('SELECT 1 FROM operational.rally_requests WHERE account_id = $1', [me.accountId])).toBe(1);
  });

  it('a brother asks for a rally on his post: if the line to him is lost, the next ask tells him', async () => {
    const [posts, rally] = [await import('../../src/lib/server/posts'), await import('../../src/lib/server/rally')], [me, a, b] = [await one(), await one(), await one()];
    const room = 'father';
    const p = await posts.createPost({ accountId: me.accountId, roomId: room, body: 'Lost my job today.' }) as { postId: string };
    const failed = failOnce('operational', /INTO operational\.notifications/);
    await rally.requestRally(a.accountId, p.postId, true); await expect.poll(failed).toBe(1);
    await rally.requestRally(b.accountId, p.postId, true);
    await expect.poll(() => lineFor(me.accountId, 'rally_ask'), { timeout: 2000 }).toBe(1);
  });

  it('a closed account that can not be deleted does not keep the next man’s from going', async () => {
    const rights = await import('../../src/lib/server/rights'), [stuck, next] = [await one(), await one()];
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = ANY($1)`, [[stuck.accountId, next.accountId]]);
    await owner.query(`CREATE FUNCTION operational.t_stuck() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'stuck'; END $$`);
    await owner.query(`CREATE TRIGGER t_stuck BEFORE DELETE ON operational.accounts FOR EACH ROW WHEN (OLD.id = '${stuck.accountId}') EXECUTE FUNCTION operational.t_stuck()`);
    try {
      await press(() => rights.purgeDueDeletions());
      expect(await count('SELECT 1 FROM operational.accounts WHERE id = $1', [next.accountId])).toBe(0);
    } finally { await owner.query('DROP TRIGGER t_stuck ON operational.accounts; DROP FUNCTION operational.t_stuck()'); await owner.query('DELETE FROM operational.accounts WHERE id = $1', [stuck.accountId]); }
  });

  it('the clinical lead’s job is taken away: his sessions end, on the second press', async () => {
    const sup = await import('../../src/lib/server/supervision'), admin = await one('admin'), lead = await one('expert', 'verified');
    await owner.query('DELETE FROM operational.supervisors'); await owner.query(`INSERT INTO operational.supervisors (account_id, derived_from) VALUES ($1, 'test')`, [lead.accountId]);
    await owner.query(`INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, [randomBytes(32).toString('hex'), lead.accountId]);
    const failed = failOnce('operational', /DELETE FROM operational\.sessions/), go = () => sup.takeSupervision(admin, 'A reason');
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    await press(go);
    expect(await count('SELECT 1 FROM operational.sessions WHERE account_id = $1', [lead.accountId])).toBe(0);
  });

  it('a claimed request: the log says who took it, on the second press', async () => {
    const triage = await import('../../src/lib/server/triage'), pro = randomUUID(), { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    const failed = failOnce('clinical', /VALUES \(\$1, 'claimed', \$2\)/), go = () => triage.claimResult(ticketId, pro);
    expect(await press(go)).toEqual({ error: true }); expect(failed()).toBe(1);
    expect(await press(go)).toEqual({ got: 'yours' });
    expect(await count(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'claimed'`, [ticketId])).toBe(1);
  });
});
