import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F303: a professional answers a session request and the server fails. He gets a line on the desk, not the general error page, and it claims neither "saved" nor "not saved". Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 desk-booking-error SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('answering a session request when the server fails', () => {
  let owner: pg.Client, page: typeof import('../../src/routes/expert/+page.server'), getPool: typeof import('../../src/lib/server/db').getPool;
  const account = async (role: string, status: string) => { const handle = 'bk_' + randomBytes(5).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string }; };
  const asked = async (member: string, expert: string) => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, day, time, mode) VALUES ($1, $2, 'Fri', '18:00', 'Call') RETURNING id`, [member, expert])).rows[0].id as string;
  const status = async (id: string) => (await owner.query(`SELECT status FROM operational.bookings WHERE id = $1`, [id])).rows[0].status as string;
  const answer = (me: { id: string; handle: string }, id: string) => { const form = new FormData(); form.set('id', id); form.set('decision', 'confirmed');
    return page.actions.book!({ locals: { session: { id: 's', accountId: me.id, handle: me.handle, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, request: new Request('http://x/expert?/book', { method: 'POST', body: form }) } as never) as Promise<{ status?: number; data?: { message: string }; booked?: string }>; };
  const LINE = /^We can't tell if your answer was saved\. Look at the session requests below before you try again\.$/;
  /** the first query on this store whose text matches fails */
  const failing = (store: 'operational' | 'audit', match: RegExp) => { const pool = getPool(store), real = pool.query.bind(pool) as (...a: unknown[]) => unknown; vi.spyOn(pool, 'query').mockImplementation(((...a: unknown[]) => match.test(String((a[0] as { text?: string })?.text ?? a[0])) ? Promise.reject(new Error('synthetic failure')) : real(...a)) as never); };

  beforeAll(async () => {
    page = await import('../../src/routes/expert/+page.server'); ({ getPool } = await import('../../src/lib/server/db'));
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'bk\\_%'`); await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('saving fails: a line on the desk, and the request is still there to answer', async () => {
    const me = await account('expert', 'verified'), id = await asked((await account('member', 'none')).id, me.id);
    failing('operational', /UPDATE operational\.bookings/); const r = await answer(me, id); vi.restoreAllMocks();
    expect(r.status).toBe(503); expect(r.data?.message).toMatch(LINE); expect(await status(id)).toBe('requested');
    expect(await answer(me, id)).toEqual({ booked: 'confirmed' });
  });

  it('it was saved and a later step fails: the same line, which does not say it was not saved', async () => {
    const me = await account('expert', 'verified'), id = await asked((await account('member', 'none')).id, me.id);
    const bookings = await import('../../src/lib/server/bookings'), pool = getPool('operational'), real = pool.query.bind(pool) as (...a: unknown[]) => Promise<unknown>;
    expect(typeof bookings.decideBooking).toBe('function');
    vi.spyOn(pool, 'query').mockImplementation((async (...a: unknown[]) => { const out = await real(...a); if (/UPDATE operational\.bookings/.test(String(a[0]))) throw new Error('synthetic: the answer was lost'); return out; }) as never);
    const r = await answer(me, id); vi.restoreAllMocks();
    expect(r.status).toBe(503); expect(r.data?.message).toMatch(LINE); expect(await status(id)).toBe('confirmed');
  });
});
