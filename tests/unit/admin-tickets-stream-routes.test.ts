import { describe, it, expect, vi, beforeEach } from 'vitest';
import { randomUUID } from 'node:crypto';

/**
 * L402 pre-gate (mutation testing on the route handlers): the exact values the Tier-1 route tests leave loose. The admin
 * list's page arithmetic past page 1 (needs more than 50 unreachable requests, so the store is stubbed here: the store
 * itself is proven against the database in tests/tier1/admin-delete-routes.test.ts), its no-store header, the id check's
 * anchors, the refusal's words; the stream's exact headers on refusal and on success. Synthetic ids only.
 */
const triage = vi.hoisted(() => ({ total: 0, asked: [] as [number, number][], closed: [] as unknown[], opened: [] as unknown[] }));
vi.mock('$lib/server/triage', () => ({
  unreachableCount: async () => triage.total,
  unreachableTickets: async (limit: number, offset: number) => { triage.asked.push([limit, offset]); return []; },
  closeUnreachable: async (...a: unknown[]) => { triage.closed.push(a); return { ok: true }; }
}));
vi.mock('$lib/server/audit', () => ({ auditEvent: async () => {} }));
vi.mock('$lib/server/expert-stream', () => ({
  openExpertStream: async (o: unknown) => { triage.opened.push(o); return new ReadableStream({ start(c) { c.close(); } }); },
  isStillVerifiedExpert: async () => true
}));

const admin = { id: randomUUID(), accountId: randomUUID(), handle: 'adm', role: 'admin', expertStatus: 'none', mfaEnrolled: true };
const member = { ...admin, role: 'member' };
const route = () => import('../../src/routes/admin/tickets/+page.server');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const load = async (q: string, session: unknown = admin, setHeaders: (h: Record<string, string>) => void = () => {}) => ((await route()).load as any)({ locals: { session }, url: new URL('http://x/admin/tickets' + q), setHeaders });
const close = async (o: Record<string, string>, session: unknown = admin) => {
  const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((await route()).actions.close as any)({ locals: { session }, request: new Request('http://x/admin/tickets?/close', { method: 'POST', body: f }) });
};
beforeEach(() => { triage.total = 0; triage.asked = []; triage.closed = []; triage.opened = []; });

describe('/admin/tickets: exact paging, header, id check and refusal', () => {
  it('page N asks the store for 50 from (N-1)*50; no page asked is page 1; the list is never cached', async () => {
    triage.total = 175;
    const headers: Record<string, string>[] = [];
    expect(await load('?page=2', admin, (h) => headers.push(h))).toMatchObject({ page: 2, pages: 4, total: 175 });
    expect(await load('?page=4')).toMatchObject({ page: 4 });
    expect(await load('')).toMatchObject({ page: 1 });
    expect(triage.asked).toEqual([[50, 50], [50, 150], [50, 0]]);
    expect(headers).toEqual([{ 'cache-control': 'no-store' }]);
  });
  it('anyone but an admin is refused in plain words, on the list and on close', async () => {
    await expect(load('', member)).rejects.toMatchObject({ status: 403, body: { message: 'admin role required' } });
    await expect(close({ ticketId: randomUUID(), reason: 'x'.repeat(20) }, member)).rejects.toMatchObject({ status: 403, body: { message: 'admin role required' } });
    expect(triage.closed).toEqual([]);
  });
  it('the id must be a whole uuid: nothing before it, nothing after it', async () => {
    const t = randomUUID();
    for (const bad of ['x' + t, t + 'x', ' ' + t]) {
      expect((await close({ ticketId: bad, reason: 'a reason long enough', confirmed: 'yes' })).status, bad).toBe(400);
    }
    expect(await close({ ticketId: t.toUpperCase(), reason: 'a reason long enough', confirmed: 'yes' })).toEqual({ closed: t.toUpperCase() });
    expect(triage.closed).toEqual([[t.toUpperCase(), admin.accountId, 'a reason long enough']]);
  });
  it('a body that fails the check is refused as not found with no id; a reason must be 10 to 300 characters once trimmed', async () => {
    const no = await close({ ticketId: 'nope', reason: 'x' });
    expect([no.status, no.data]).toEqual([400, { error: 'not_found', ticketId: '' }]);
    const t = randomUUID();
    for (const n of [9, 301]) expect((await close({ ticketId: t, reason: 'r'.repeat(n) })).data, String(n)).toEqual({ error: 'bad_reason', ticketId: t });
    for (const n of [10, 300]) expect(await close({ ticketId: t, reason: ` ${'r'.repeat(n)} ` }), String(n)).toEqual({ confirm: { ticketId: t, reason: 'r'.repeat(n) } });
    expect(triage.closed, 'asking never closes').toEqual([]);
  });
});

describe('/expert/stream: exact headers', () => {
  it('a refusal is a plain, uncached 403; the stream is an uncached, untransformed, unbuffered event stream', async () => {
    const { GET } = await import('../../src/routes/expert/stream/+server');
    const no = await GET({ locals: { session: member } } as never);
    expect([no.status, await no.text(), no.headers.get('content-type'), no.headers.get('cache-control')])
      .toEqual([403, 'Forbidden', 'text/plain; charset=utf-8', 'no-store']);
    const ok = await GET({ locals: { session: { ...admin, role: 'expert', expertStatus: 'verified' } } } as never);
    expect([ok.status, ok.headers.get('content-type'), ok.headers.get('cache-control'), ok.headers.get('x-accel-buffering')])
      .toEqual([200, 'text/event-stream; charset=utf-8', 'no-store, no-transform', 'no']);
    await ok.body?.cancel();
    const { isStillVerifiedExpert } = await import('$lib/server/expert-stream');
    expect(triage.opened, 'one stream, for THIS session, re-checked by the route\'s own rule').toEqual([{ sessionId: admin.id, stillExpert: isStillVerifiedExpert }]);
  });
});
