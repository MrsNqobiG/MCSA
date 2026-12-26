import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** G58 (N46): the professional's sessions page. Real database: only his own bookings, only once a person verified him, only he decides. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 expert-sessions SKIPPED: database not configured.');

describe.skipIf(!HAVE_DB)('/expert/sessions (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let bk: typeof import('../../src/lib/server/bookings');
  let page: typeof import('../../src/routes/expert/sessions/+page.server');
  let owner: pg.Client, au: pg.Pool;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    bk = await import('../../src/lib/server/bookings');
    page = await import('../../src/routes/expert/sessions/+page.server');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await owner.end(); await au.end(); };
  });

  async function account(role: 'member' | 'expert', verified = false) {
    const handle = 'exs_' + randomBytes(4).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] });
    const s = (await auth.getSession((res as { sessionId: string }).sessionId))!;
    if (verified) await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [s.accountId]);
    return { ...s, expertStatus: verified ? 'verified' as const : s.expertStatus, mfaEnrolled: true };
  }
  type Who = Awaited<ReturnType<typeof account>> | null;
  const load = (session: Who) => page.load({ locals: { session }, setHeaders: () => {} } as never) as Promise<{ waiting: { id: string; handle: string; past: boolean }[]; coming: { id: string }[]; past: { id: string }[]; days: unknown[] }>;
  const seen = async (bid: string) => (await owner.query('SELECT starts_at FROM operational.bookings WHERE id::text = $1', [bid])).rows[0]?.starts_at?.toISOString() ?? '';
  const decide = async (session: Who, bid: string, decision: string, startsAt?: string) => {
    const form = new FormData(); form.set('startsAt', startsAt ?? await seen(bid)); form.set('id', bid); form.set('decision', decision);
    return page.actions.decide({ locals: { session }, request: new Request('http://x/', { method: 'POST', body: form }) } as never) as Promise<{ done?: string; status?: number }>;
  };
  async function booked(m: NonNullable<Who>, ex: NonNullable<Who>) {
    const r = await bk.requestBooking(m.accountId, ex.handle, { mode: 'Text', day: 'Thu 18', time: '10:00' });
    expect(r.ok).toBe(true);
    return (r as { id: string }).id;
  }

  it('signed out, a man, a pending professional and a moderator without the role are all refused', async () => {
    await expect(load(null)).rejects.toMatchObject({ status: 403 });
    await expect(load(await account('member'))).rejects.toMatchObject({ status: 403 });
    await expect(load(await account('expert'))).rejects.toMatchObject({ status: 303, location: '/?screen=pro3' });
    await expect(decide(await account('expert'), randomUUID(), 'confirmed')).rejects.toMatchObject({ status: 403 });
    await expect(load({ ...(await account('member')), role: 'moderator' })).rejects.toMatchObject({ status: 403 });
  });

  it('G61: the three demo pages open for a verified professional only', async () => {
    const pages = await Promise.all([import('../../src/routes/expert/prepare/+page.server'), import('../../src/routes/expert/questions/+page.server'), import('../../src/routes/expert/task/+page.server')]);
    const [man, pending, pro] = [await account('member'), await account('expert'), await account('expert', true)];
    for (const p of pages) {
      const open = async (session: Who) => p.load({ locals: { session }, setHeaders: () => {} } as never);
      await expect(open(null)).rejects.toMatchObject({ status: 403 });
      await expect(open(man)).rejects.toMatchObject({ status: 403 });
      await expect(open({ ...man, role: 'moderator' })).rejects.toMatchObject({ status: 403 });
      await expect(open(pending)).rejects.toMatchObject({ status: 303, location: '/?screen=pro3' });
      await expect(open(pro)).resolves.toBeUndefined();
    }
  });

  it('G62: the demo address opens for a verified professional only, and an unknown page is not found', async () => {
    const p = await import('../../src/routes/expert/demo/[[page]]/+page.server');
    const open = async (session: Who, page: string) => p.load({ locals: { session }, params: { page }, setHeaders: () => {} } as never);
    const [man, pending, pro] = [await account('member'), await account('expert'), await account('expert', true)];
    await expect(open(null, 'pause')).rejects.toMatchObject({ status: 403 });
    await expect(open(man, 'pause')).rejects.toMatchObject({ status: 403 });
    await expect(open({ ...man, role: 'moderator' }, 'pause')).rejects.toMatchObject({ status: 403 });
    await expect(open(pending, 'pause')).rejects.toMatchObject({ status: 303, location: '/?screen=pro3' });
    await expect(open(pro, 'pause')).resolves.toMatchObject({ page: { code: 'PR-45' } });
    for (const bad of ['nope', 'constructor', '__proto__']) await expect(open(pro, bad)).rejects.toMatchObject({ status: 404 });
  });

  it('he sees and decides only his own bookings, and the read is recorded without the name', async () => {
    const m = await account('member'), ex = await account('expert', true), other = await account('expert', true);
    const bid = await booked(m, ex);
    expect((await load(other)).waiting).toEqual([]);
    expect(await decide(other, bid, 'confirmed')).toMatchObject({ status: 400 });
    expect(await decide(ex, bid, 'cancelled')).toMatchObject({ status: 400 }); // only the two answers, never a third state
    expect(await decide(ex, 'not-an-id', 'confirmed')).toMatchObject({ status: 400 });
    const seen = await load(ex);
    expect(seen.waiting).toMatchObject([{ id: bid, handle: m.handle, past: false }]);
    expect(JSON.stringify(seen)).not.toContain(m.accountId); // the account id stays on the server
    expect(seen.days).toHaveLength(5);
    const log = (await au.query(`SELECT meta FROM audit.log WHERE event_type = 'record.read' AND actor = $1`, [ex.accountId])).rows;
    expect(log).toHaveLength(1);
    expect(log[0].meta).toMatchObject({ what: 'booking', subjects: [m.accountId] });
    expect(JSON.stringify(log)).not.toContain(m.handle);
    // G78: he moved it after the page was opened: neither answer counts until the new time has been seen
    for (const d of ['confirmed', 'declined']) expect(await decide(ex, bid, d, '2026-01-01T08:00:00.000Z')).toMatchObject({ status: 409 });
    expect((await load(ex)).waiting).toHaveLength(1);
    expect(await decide(ex, bid, 'confirmed')).toEqual({ done: 'confirmed' });
    expect((await load(ex)).coming.map((b) => b.id)).toEqual([bid]);
  });

  it('a request whose time has passed can be declined but never confirmed', async () => {
    const m = await account('member'), ex = await account('expert', true);
    const bid = await booked(m, ex);
    await owner.query(`UPDATE operational.bookings SET starts_at = now() - interval '2 hours' WHERE id = $1`, [bid]);
    expect((await load(ex)).waiting).toMatchObject([{ id: bid, past: true }]);
    expect(await decide(ex, bid, 'confirmed')).toMatchObject({ status: 400 });
    expect(await decide(ex, bid, 'declined')).toEqual({ done: 'declined' });
  });
});
