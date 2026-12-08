import { describe, it, expect, vi, beforeEach } from 'vitest';
import { randomUUID } from 'node:crypto';

/**
 * L402 pre-gate (mutation testing on src/routes/expert/+page.server.ts): the exact values the Tier-1 tests leave loose,
 * which need more than 50 open tickets or a failing sweep to show. Here the stores are stubbed (the queue order, the
 * claim, the close and the guard are each proven against the database in tests/tier1/*): the snapshot is one read-only
 * repeatable-read transaction; page N reads from (N-1)*50; the count line's from/to/next; any page number lands on a real
 * page; a failed sweep is logged by error name only; tickets with no deadline or wait time; bookings by named fields;
 * the ticket id must be a whole uuid on close and view. Synthetic values only.
 */
const st = vi.hoisted(() => ({
  total: 0, tier1: 0, sql: [] as string[], asked: [] as [number, number][], rows: [] as Record<string, unknown>[],
  sweep: async () => {}, logs: [] as unknown[][], bookings: [] as Record<string, unknown>[], poolSql: [] as string[], contact: true,
  mine: [] as Record<string, unknown>[], closeRes: { ok: true } as { ok: boolean; reason?: string }
}));
vi.mock('$lib/server/db', () => ({
  getPool: () => ({
    connect: async () => ({
      query: async (sql: string) => { st.sql.push(sql); return sql.includes('count(*)') ? { rows: [{ total: st.total, tier1: st.tier1 }] } : { rows: [] }; },
      release: () => {}
    }),
    query: async (sql: string) => { st.poolSql.push(sql); return { rows: sql.includes('AS contacted') ? st.mine : [] }; }
  })
}));
vi.mock('$lib/server/triage', () => ({
  expertQueue: async (limit: number, offset: number) => { st.asked.push([limit, offset]); return st.rows; },
  sweepTimeouts: () => st.sweep(),
  claimResult: async () => 'won', recordProgress: async () => ({ ok: true }), closeTicket: async () => st.closeRes,
  CLOSE_OUTCOMES: ['reached'], CLOSE_OUTCOME_CHOICES: [{ value: 'reached', label: 'Reached (synthetic)' }],
  returnedFor: async () => [], handBackHeld: async () => false, heldOutOf: async () => false, RETURNED_LINE: 'returned (synthetic)',
  contactOnClaim: async () => st.contact
}));
vi.mock('$lib/server/queue-watch', () => ({ queueMark: async () => ({ open: st.total, latest: null }) }));
vi.mock('$lib/server/bookings', () => ({ expertBookingsWithMembers: async () => st.bookings, decideBooking: async () => ({ ok: true }), setOnCall: async () => ({ ok: true, active: true }), onCallState: async () => ({ active: false }) }));
vi.mock('$lib/server/staff-read', () => ({ recordStaffRead: async () => {} }));
vi.mock('$lib/server/decrypt-guard', () => ({ beforeDecrypt: async () => ({ ok: true }), isHeld: async () => false }));
vi.mock('$lib/server/audit', () => ({ auditEvent: async () => {} }));
vi.mock('$lib/server/crypto', () => ({ decryptField: () => 'words (synthetic)' }));
vi.mock('$lib/server/log', () => ({ log: { error: (...a: unknown[]) => { st.logs.push(a); }, info: () => {}, warn: () => {} } }));

const expert = { id: randomUUID(), accountId: randomUUID(), handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true };
const route = () => import('../../src/routes/expert/+page.server');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const load = async (q = '', setHeaders: (h: Record<string, string>) => void = () => {}) => ((await route()).load as any)({ locals: { session: expert }, url: new URL('http://x/expert' + q), setHeaders });
const act = async (name: 'close' | 'view', o: Record<string, string>) => {
  const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((await route()).actions[name] as any)({ locals: { session: expert }, request: new Request('http://x/expert?/' + name, { method: 'POST', body: f }) });
};
const row = (i: number) => ({ id: 'r' + i, source: 'help', severity_tier: 1, status: 'broadcast', created_at: new Date(0), timeout_at: null, waiting_since: null });
beforeEach(() => { Object.assign(st, { total: 0, tier1: 0, sql: [], asked: [], rows: [], sweep: async () => {}, logs: [], bookings: [], poolSql: [], contact: true, mine: [], closeRes: { ok: true } }); });

describe('/expert load: one snapshot, exact paging and count line', () => {
  it('the count and the page are read in ONE read-only repeatable-read transaction; never cached', async () => {
    const h: Record<string, string>[] = [];
    await load('', (x) => h.push(x));
    expect(st.sql[0]).toBe('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    expect(st.sql.at(-1)).toBe('COMMIT');
    expect(h).toEqual([{ 'cache-control': 'no-store' }]);
  });
  it('page 2 of 120: reads from 50, shows 51–100, 20 more after it', async () => {
    st.total = 120; st.tier1 = 7; st.rows = Array.from({ length: 50 }, (_, i) => row(i));
    const d = await load('?page=2');
    expect(st.asked).toEqual([[50, 50]]);
    expect(d.queue).toEqual({ total: 120, tier1: 7, page: 2, pages: 3, from: 51, to: 100, nextCount: 20, size: 50 });
  });
  it('the last page of 120: 101–120, none after; a page past the end lands on it; page 1 when none or junk is asked', async () => {
    st.total = 120; st.rows = Array.from({ length: 20 }, (_, i) => row(i));
    expect((await load('?page=3')).queue).toMatchObject({ page: 3, from: 101, to: 120, nextCount: 0 });
    expect((await load('?page=99')).queue).toMatchObject({ page: 3, pages: 3 });
    expect((await load('')).queue).toMatchObject({ page: 1 });
    expect((await load('?page=abc')).queue).toMatchObject({ page: 1 });
    expect(st.asked).toEqual([[50, 100], [50, 100], [50, 0], [50, 0]]);
  });
  it('an empty queue is one page, 0–0, none after', async () => {
    expect((await load()).queue).toEqual({ total: 0, tier1: 0, page: 1, pages: 1, from: 0, to: 0, nextCount: 0, size: 50 });
  });
  it('a ticket with no deadline and no wait time reads as nulls (never a crash); dates as ISO', async () => {
    st.total = 1; st.rows = [row(1), { ...row(2), timeout_at: new Date(1000), waiting_since: new Date(2000) }];
    const d = await load();
    expect(d.tickets).toEqual([
      { id: 'r1', source: 'help', severity_tier: 1, status: 'broadcast', created_at: new Date(0).toISOString(), timeout_at: null, waiting_since: null },
      { id: 'r2', source: 'help', severity_tier: 1, status: 'broadcast', created_at: new Date(0).toISOString(), timeout_at: new Date(1000).toISOString(), waiting_since: new Date(2000).toISOString() }
    ]);
  });
  it('a failed sweep is logged by its error NAME only, and the list still loads', async () => {
    st.sweep = async () => { throw new TypeError('secret detail (synthetic)'); };
    const d = await load();
    expect(d.swept).toBe(false);
    expect(st.logs).toEqual([['expert sweep failed', { route: '/expert', reason: 'TypeError' }]]);
    expect(d.queueFailed).toBe(false);
  });
  it('his claims (gate 8 #37): contacted only when the read says true; no lease reads as null', async () => {
    st.mine = [{ id: 'm1', created_at: new Date(0), severity_tier: null, lease_until: null, contacted: false },
      { id: 'm2', created_at: new Date(0), severity_tier: 1, lease_until: new Date(5000), contacted: true },
      { id: 'm3', created_at: new Date(0), severity_tier: 2, lease_until: null, contacted: 't' }];
    expect((await load()).mine).toEqual([
      { id: 'm1', created_at: new Date(0).toISOString(), severity_tier: null, lease_until: null, contacted: false },
      { id: 'm2', created_at: new Date(0).toISOString(), severity_tier: 1, lease_until: new Date(5000).toISOString(), contacted: true },
      { id: 'm3', created_at: new Date(0).toISOString(), severity_tier: 2, lease_until: null, contacted: false }
    ]);
  });
  it('bookings reach the page by named fields only: the member id stays on the server', async () => {
    st.bookings = [{ id: 'b1', memberId: 'm-secret', memberHandle: 'h', mode: 'call', day: 'Mon', time: '10:00', startsAt: null, status: 'pending', createdAt: 0, extra: 'x' }];
    expect((await load()).bookings).toEqual([{ id: 'b1', memberHandle: 'h', mode: 'call', day: 'Mon', time: '10:00', startsAt: null, status: 'pending', createdAt: new Date(0).toISOString() }]);
  });
});

describe('/expert close and view: the ticket id must be a whole uuid', () => {
  const t = randomUUID();
  const bad = ['x' + t.slice(1) + 'x', 'x' + t, t + 'x', t.slice(0, 35)];
  it('close: a part-uuid or an unknown outcome is "Bad request."; a whole uuid (any case) is asked to confirm', async () => {
    for (const id of bad) expect((await act('close', { ticketId: id, outcome: 'reached' })).data, id).toEqual({ message: 'Bad request.' });
    expect((await act('close', { ticketId: t, outcome: 'nope' })).data).toEqual({ message: 'Bad request.' });
    expect(await act('close', { ticketId: t.toUpperCase(), outcome: 'reached' })).toEqual({ confirmClose: { ticketId: t.toUpperCase(), outcome: 'reached' } });
  });
  it('close (gate 8 #37): with no contact on his claim, the asking step is refused with the reason, never a confirm', async () => {
    st.contact = false;
    const r = await act('close', { ticketId: t, outcome: 'reached' });
    expect([r.status, r.data]).toEqual([409, { message: 'Record first contact before closing: a ticket is never closed on a man nobody has reached.' }]);
  });
  it('close confirmed (gate 8): each refusal from the close reads in its own words', async () => {
    const said = async (res: { ok: boolean; reason?: string }) => { st.closeRes = res; const r = await act('close', { ticketId: t, outcome: 'reached', confirm: 'yes' }); return [r.status, r.data?.message ?? r]; };
    expect(await said({ ok: true })).toEqual([undefined, { closed: true }]);
    expect(await said({ ok: false, reason: 'no_contact' })).toEqual([409, 'Record first contact before closing: a ticket is never closed on a man nobody has reached.']);
    expect(await said({ ok: false, reason: 'returned' })).toEqual([409, 'returned (synthetic)']);
    expect(await said({ ok: false, reason: 'held' })).toEqual([403, 'Your reads are on hold, so you cannot close tickets. An admin can release the hold.']);
    expect(await said({ ok: false, reason: 'bad_outcome' })).toEqual([400, 'Bad request.']);
    expect(await said({ ok: false, reason: 'not_claimed' })).toEqual([400, 'That ticket is not claimed by you.']);
  });
  it('view: a part-uuid is "Bad request." and nothing is read; a whole uuid is looked up', async () => {
    for (const id of bad) {
      const r = await act('view', { ticketId: id, why: 'follow up (synthetic)' });
      expect([r.status, r.data], id).toEqual([400, { message: 'Bad request.' }]);
    }
    expect(st.poolSql).toEqual([]);
    expect((await act('view', { ticketId: t.toUpperCase(), why: 'follow up (synthetic)' })).status).toBe(404);
  });
});
