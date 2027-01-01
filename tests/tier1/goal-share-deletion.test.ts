import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L830 — goal sharing with a grootman once either man has asked for his account to be deleted. Operator, 1 and 8 Dec 2026:
 * "Stop sharing at once", "Refuse new shares", "Grootman deleting too", "Stay stopped on cancel"; 17 Dec: when a grootman
 * cancels, the men's shares stay hidden from him until each man shares again. Real database, the real deletion calls, and
 * the grootman's own pages and actions, because this is private data.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 goal-share-deletion SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('goal sharing once a deletion is planned (L830)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let gm: typeof import('../../src/lib/server/grootman');
  let rights: typeof import('../../src/lib/server/rights');
  let home: typeof import('../../src/routes/grootman/+page.server');
  let one: typeof import('../../src/routes/grootman/[id]/+page.server');
  let ask: typeof import('../../src/routes/grootman/[id]/cosign/[shareId]/+page.server');
  let goals: typeof import('../../src/routes/goals/+page.server');
  let choose: typeof import('../../src/routes/better-man/plans/cosign/choose/+page.server');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'D_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { id: res.accountId, handle };
  };
  type Man = Awaited<ReturnType<typeof join>>;
  const GOAL = { title: 'Walk daily', step: 'before work', daysShowedUp: 3, consented: true };
  const pair = async () => {
    const man = await join(), groot = await join();
    const link = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2) RETURNING id`, [man.id, groot.id])).rows[0].id as string;
    const r = await gm.shareGoal(man.id, GOAL);
    if (!r.ok) throw new Error('share failed');
    return { man, groot, link, shareId: r.shareId };
  };
  const event = (who: Man, params: Record<string, string> = {}, form: Record<string, string> = {}, search = '') => {
    const body = new FormData();
    for (const [k, v] of Object.entries(form)) body.set(k, v);
    return { locals: { session: { accountId: who.id, handle: who.handle, role: 'member' } }, params, setHeaders: () => {}, url: new URL('https://x.test/' + search), request: new Request('https://x.test/', { method: 'POST', body }) } as never;
  };
  /** everything the grootman can ask the server for about this man's goal */
  const whatHeSees = async (groot: Man, link: string, shareId: string) => ({
    home: ((await home.load(event(groot))) as { men: unknown[] }).men,
    list: await gm.sharedForGrootman(groot.id),
    page: await Promise.resolve(one.load(event(groot, { id: link }))).then(() => 'opened', (e) => e.status),
    request: await Promise.resolve(ask.load(event(groot, { id: link, shareId }))).then(() => 'opened', (e) => e.status)
  });
  const NOTHING = { home: [], list: [], page: 404, request: 404 };
  const stored = async (memberId: string) => (await op.query(`SELECT 1 FROM operational.goal_shares WHERE member_id = $1`, [memberId])).rowCount;
  const said = async (memberId: string) => (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' ORDER BY id`, [memberId])).rows.map((r) => r.granted as boolean);

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    gm = await import('../../src/lib/server/grootman');
    rights = await import('../../src/lib/server/rights');
    home = await import('../../src/routes/grootman/+page.server');
    one = await import('../../src/routes/grootman/[id]/+page.server');
    ask = await import('../../src/routes/grootman/[id]/cosign/[shareId]/+page.server');
    goals = await import('../../src/routes/goals/+page.server');
    choose = await import('../../src/routes/better-man/plans/cosign/choose/+page.server');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('"Stop sharing at once": from the request on, his grootman can read and write nothing of his', async () => {
    const { man, groot, link, shareId } = await pair();
    const before = await whatHeSees(groot, link, shareId);
    expect(before.home).toHaveLength(1);
    expect(before.list.map((s) => s.title)).toEqual(['Walk daily']);
    expect([before.page, before.request]).toEqual(['opened', 'opened']);

    await rights.requestDeletion(man.id);

    expect(await whatHeSees(groot, link, shareId)).toEqual(NOTHING);
    expect(await gm.coSign(groot.id, shareId)).toBe(false);
    expect(await gm.suggestTweak(groot.id, shareId, 'still here?')).toBe(false);
    expect(await stored(man.id), 'the copy itself is gone, not only hidden').toBe(0);
    expect(await said(man.id), 'one withdrawal on record').toEqual([true, false]);
    await rights.requestDeletion(man.id); // asked twice
    expect(await said(man.id)).toEqual([true, false]);
  });

  it('another man with the same grootman is not touched', async () => {
    const a = await pair(), other = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [other.id, a.groot.id]);
    await gm.shareGoal(other.id, { ...GOAL, title: 'Budget' });
    await rights.requestDeletion(a.man.id);
    expect((await gm.sharedForGrootman(a.groot.id)).map((s) => s.title)).toEqual(['Budget']);
    expect((await gm.myMen(a.groot.id)).map((m) => m.handle)).toEqual([other.handle]);
  });

  it('a man who never shared gets no withdrawal on record', async () => {
    const man = await join();
    await rights.requestDeletion(man.id);
    expect(await said(man.id)).toEqual([]);
  });

  it('"Refuse new shares": nothing new is shared while his deletion is planned, and both pages say why', async () => {
    const { man } = await pair();
    await rights.requestDeletion(man.id);
    expect(await gm.shareGoal(man.id, { ...GOAL, title: 'New one' })).toEqual({ ok: false, reason: 'deleting' });
    const form = { title: 'New one', step: 'tonight', days: '1', consented: 'on' };
    const a = (await goals.actions.share(event(man, {}, form))) as { status: number; data: { message: string } };
    const b = (await choose.actions.share(event(man, {}, form, '?plan=1'))) as { status: number; data: { message: string } };
    for (const r of [a, b]) {
      expect(r.status).toBe(409);
      expect(r.data.message).toMatch(/asked us to delete your account.*Privacy/);
    }
    expect(await stored(man.id)).toBe(0);
    expect(await said(man.id), 'no consent is recorded for a share that was refused').toEqual([true, false]);
  });

  it('a share and a deletion at the same moment: the share is refused or removed, never left behind', async () => {
    for (let i = 0; i < 12; i++) {
      const { man, groot, shareId } = await pair();
      const shares = [1, 2, 3].map((n) => gm.shareGoal(man.id, { ...GOAL, title: `Race ${n}` }));
      const gone = i % 3 === 0 ? [man, groot] : [i % 3 === 1 ? man : groot]; // with his phone's code, as the app sends it
      await Promise.all([...shares, gm.stopSharing(man.id, shareId), ...gone.map((g) => rights.requestDeletion(g.id, randomBytes(8).toString('hex')))]);
      expect(await stored(man.id)).toBe(0);
    }
  }, 60_000); // 24 sign-ups take most of the time (hashing), too near the default 20 s on a busy machine

  it('"Stay stopped on cancel": he shares again himself, and only then is it seen', async () => {
    const { man, groot, link, shareId } = await pair();
    await rights.requestDeletion(man.id);
    expect(await rights.cancelDeletion(man.id)).toBe(true);
    expect(await gm.mySharedGoals(man.id)).toEqual([]);
    expect(await gm.sharedForGrootman(groot.id)).toEqual([]);
    const again = await gm.shareGoal(man.id, GOAL);
    expect(again.ok && again.shareId !== shareId).toBe(true);
    expect((await gm.menteeShares(groot.id, link))?.shares.map((s) => s.title)).toEqual(['Walk daily']);
  });

  it('"Grootman deleting too": he sees nothing and is sent nothing; the man is not recorded as having taken his yes back', async () => {
    const { man, groot, link, shareId } = await pair();
    await rights.requestDeletion(groot.id);
    expect(await whatHeSees(groot, link, shareId)).toEqual(NOTHING);
    expect(await gm.coSign(groot.id, shareId)).toBe(false);
    expect(await gm.suggestTweak(groot.id, shareId, 'x')).toBe(false);
    expect(await gm.myGrootman(man.id)).toBeNull();
    expect(await gm.shareGoal(man.id, { ...GOAL, title: 'New one' })).toEqual({ ok: false, reason: 'no_grootman' });
    expect(await said(man.id)).toEqual([true]);
  });

  it('17 Dec: a grootman who cancels sees nothing until each man shares again', async () => {
    const { man, groot } = await pair();
    await rights.requestDeletion(groot.id);
    await rights.cancelDeletion(groot.id);
    expect(await gm.sharedForGrootman(groot.id)).toEqual([]);
    expect((await gm.mySharedGoals(man.id)).map((x) => [x.title, x.ended]), 'his own page says it is no longer shared, and he can share it again').toEqual([['Walk daily', true]]);
    expect((await gm.shareGoal(man.id, GOAL)).ok).toBe(true);
    expect((await gm.sharedForGrootman(groot.id)).map((s) => s.title)).toEqual(['Walk daily']);
  });

  it('a deletion asked for before this change: the copy is not readable, and a cancel does not bring it back', async () => {
    for (const leaver of ['man', 'groot'] as const) {
      const p = await pair();
      const own = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
      await own.connect();
      try { // as an account stood before the trigger existed: only this transaction skips it
        await own.query('BEGIN');
        await own.query(`SET LOCAL session_replication_role = 'replica'`);
        await own.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [p[leaver].id]);
        await own.query('COMMIT');
      } finally { await own.end(); }
      expect(await stored(p.man.id)).toBe(1);
      expect(await whatHeSees(p.groot, p.link, p.shareId)).toEqual(NOTHING);
      expect(await gm.coSign(p.groot.id, p.shareId)).toBe(false);
      expect(await gm.suggestTweak(p.groot.id, p.shareId, 'x')).toBe(false);
      await rights.cancelDeletion(p[leaver].id);
      expect(await gm.sharedForGrootman(p.groot.id)).toEqual([]);
    }
  });
});
