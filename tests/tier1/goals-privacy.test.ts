import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L436 — PRIVACY DEFECT (session B gate on L433, 25 Nov): /goals server-rendered his decrypted shared-goal words and his
 * handle into the page HTML, and the service worker keeps /goals (PRECACHED_PAGES + KEPT_PAGE, fetched with his cookie).
 * Log-out keeps the shell cache, so the next man on a shared phone could read them offline.
 * The guarantees, against a real database:
 *  - the /goals page load returns NOTHING about him (no share words, no handle, no grootman), signed in or not;
 *  - his shares come only from GET /api/goals/shares: no-store, his own shares only, no handle, 401 signed out.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 goals-privacy SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('/goals holds no personal data in its page', () => {
  let id: typeof import('../../src/lib/server/identity');
  let gm: typeof import('../../src/lib/server/grootman');
  let op: pg.Pool;

  const join = async () => {
    const handle = 'GP_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { id: res.accountId, handle };
  };
  /** a man with a grootman and one shared goal whose words are a marker */
  const sharer = async () => {
    const man = await join(), groot = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.id, groot.id]);
    const marker = 'LEAKMARK' + randomBytes(4).toString('hex');
    const r = await gm.shareGoal(man.id, { title: marker + ' walk', step: marker + ' step', daysShowedUp: 2, consented: true });
    if (!r.ok) throw new Error('share failed');
    return { man, groot, marker };
  };
  const headersOf = () => { const h: Record<string, string> = {}; return { h, setHeaders: (x: Record<string, string>) => Object.assign(h, x) }; };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    gm = await import('../../src/lib/server/grootman');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('the page load returns nothing about him: no share words, no handle, no grootman', async () => {
    const { man, groot, marker } = await sharer();
    const page = await import('../../src/routes/goals/+page.server');
    const { setHeaders } = headersOf();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = await (page.load as any)({ locals: { session: { accountId: man.id } }, setHeaders });
    const text = JSON.stringify(data ?? {});
    expect(text).not.toContain(marker);
    expect(text).not.toContain(man.handle);
    expect(text).not.toContain(groot.handle);
    expect(text).not.toMatch(/shares|hasGrootman/);
    // the kept page must be the same page for everyone: signed in equals signed out
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const anon = await (page.load as any)({ locals: { session: null }, setHeaders: headersOf().setHeaders });
    expect(data ?? {}).toEqual(anon ?? {});
  });

  it('GET /api/goals/shares gives his own shares, no-store, without any handle', async () => {
    const { man, groot, marker } = await sharer();
    const other = await sharer();
    const api = await import('../../src/routes/api/goals/shares/+server');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res: Response = await (api.GET as any)({ locals: { session: { accountId: man.id } } });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(Object.keys(body).sort()).toEqual(['hasGrootman', 'ok', 'shares']);
    expect(body.hasGrootman).toBe(true);
    expect(body.shares).toHaveLength(1);
    expect(body.shares[0].title).toContain(marker);
    expect(Object.keys(body.shares[0]).sort()).toEqual(['cosignedAt', 'current', 'shareId', 'title', 'tweak']);
    expect(body.shares[0].current).toBe(true);
    const text = JSON.stringify(body);
    expect(text).not.toContain(man.handle);
    expect(text).not.toContain(groot.handle);
    expect(text).not.toContain(other.marker);
  });

  it('GET /api/goals/shares refuses a signed-out request, no-store', async () => {
    const api = await import('../../src/routes/api/goals/shares/+server');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res: Response = await (api.GET as any)({ locals: { session: null } });
    expect(res.status).toBe(401);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('a share under an ENDED mentorship is listed, marked not current, and can be stopped; one share per title stays the rule', async () => {
    const { man, marker } = await sharer();
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = $1`, [man.id]);
    const api = await import('../../src/routes/api/goals/shares/+server');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let body = await ((await (api.GET as any)({ locals: { session: { accountId: man.id } } })) as Response).json();
    expect(body.hasGrootman).toBe(false);
    expect(body.shares).toHaveLength(1);
    expect(body.shares[0].current).toBe(false);
    // with no grootman now, the server refuses a share (the page no longer offers the form; this is the backstop)
    expect(await gm.shareGoal(man.id, { title: 'another goal', step: 'a step', daysShowedUp: 0, consented: true })).toEqual({ ok: false, reason: 'no_grootman' });
    // a new grootman: ONE share per title stays the rule (L436 re-gate). Sharing the same goal again hands back the copy
    // he already has (under the ended mentorship); the page shows it with Stop, not Share. He stops it: the row is gone
    // (direct read) and the withdrawal is recorded. Then the goal can be shared with the new grootman.
    const groot2 = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man.id, groot2.id]);
    const oldId = body.shares[0].shareId;
    const again = await gm.shareGoal(man.id, { title: marker + ' walk', step: marker + ' step', daysShowedUp: 2, consented: true });
    expect(again, 'L402 gate 8: marked stale, so the page never says his new grootman has it').toEqual({ ok: true, shareId: oldId, stale: true });
    expect((await op.query(`SELECT count(*)::int AS n FROM operational.goal_shares WHERE member_id = $1`, [man.id])).rows[0].n).toBe(1);
    expect(await gm.stopSharing(man.id, oldId)).toBe(true);
    expect((await op.query(`SELECT 1 FROM operational.goal_shares WHERE id = $1`, [oldId])).rowCount).toBe(0);
    expect((await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'grootman_share' ORDER BY at DESC, captured_at DESC LIMIT 1`, [man.id])).rows[0].granted).toBe(false);
    const fresh = await gm.shareGoal(man.id, { title: marker + ' walk', step: marker + ' step', daysShowedUp: 2, consented: true });
    expect(fresh.ok).toBe(true);
    expect((await gm.sharedForGrootman(groot2.id)).length).toBe(1);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body = await ((await (api.GET as any)({ locals: { session: { accountId: man.id } } })) as Response).json();
    expect(body.hasGrootman).toBe(true);
    expect(body.shares.map((s: { current: boolean }) => s.current)).toEqual([true]);
  });

  it('GET /api/goals/shares: a failure reading the shares is 503, no-store, and carries no data', async () => {
    const api = await import('../../src/routes/api/goals/shares/+server');
    // a non-uuid account id makes PostgreSQL refuse the query (a stand-in for the database failing)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res: Response = await (api.GET as any)({ locals: { session: { accountId: 'not-a-uuid' } } });
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ ok: false, reason: 'unavailable' });
  });
});
