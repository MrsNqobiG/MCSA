import { describe, it, expect, vi, beforeEach } from 'vitest';

/** A phone's clock can jump (a flat battery, a hand-set date). How long ago he pressed is then nonsense, and that must never
 *  be why his request for a person, or a heavy check-in, is refused: the phone deletes what our server refuses. */
const raise = vi.hoisted(() => vi.fn(async (..._a: unknown[]): Promise<unknown> => { throw new Error('past the check'); }));
const store = vi.hoisted(() => vi.fn(async (..._a: unknown[]) => ({ ok: true })));
vi.mock('$lib/server/triage', async (orig) => ({ ...(await orig<object>()), raiseTicket: raise, ticketByRef: async () => null }));
vi.mock('$lib/server/checkin', () => ({ storeCheckin: store }));
vi.mock('$lib/server/crisis-consent', () => ({ ticketIdentity: async () => ({ ok: true, raisedBy: 'a' }) }));
const session = { accountId: 'a', handle: 'synthetic_man' };
const call = async (path: string, body: unknown, s: unknown = session) => {
  const { POST } = (await import(/* @vite-ignore */ path)) as { POST: (e: unknown) => Promise<Response> };
  return POST({ request: new Request('https://mcsa.test/x', { method: 'POST', body: JSON.stringify(body) }), locals: { session: s }, getClientAddress: () => '198.51.100.9' });
};
beforeEach(() => vi.clearAllMocks());
const nonsense = [['set back', -5000], ['a year and more on', 367 * 24 * 3600], ['not a number', 'x'], ['a part of a second', 1.5]] as const;

describe('a clock that jumped', () => {
  it.each(nonsense)('%s: the check-in is saved, and says that its age is not known', async (_w, s) => {
    const r = await call('../../src/routes/api/checkin/+server.ts', { moodId: 'm1', queuedSeconds: s });
    expect(r.status).toBe(200);
    expect(store.mock.calls[0].slice(0, 3)).toEqual(['a', 'm1', 'unknown']); // it did wait: he is never shown as checking in now
  });
  it('a real age still goes with the check-in', async () => {
    await call('../../src/routes/api/checkin/+server.ts', { moodId: 'm1', queuedSeconds: 60 });
    expect(store.mock.calls[0][2]).toBe(60);
  });
  it.each(nonsense)('%s: the request for a person is taken, never a 400', async (_w, s) => {
    const r = await call('../../src/routes/api/crisis/tickets/+server.ts', { source: 'help', hint: 'not_safe', attemptedSeconds: s }, null).catch(() => ({ status: 0 }));
    expect(raise).toHaveBeenCalled();
    expect(r.status).not.toBe(400);
  });
  it('the phone says itself that it cannot tell; a live check-in says nothing at all', async () => {
    await call('../../src/routes/api/checkin/+server.ts', { moodId: 'm1', ageUnknown: true });
    await call('../../src/routes/api/checkin/+server.ts', { moodId: 'm1' });
    expect(store.mock.calls.map((c) => c[2])).toEqual(['unknown', undefined]);
  });
  const T = '../../src/routes/api/crisis/tickets/+server.ts', ok = { ticketId: 't', tier: 1, broadcast: false, created: true };
  it.each([['the phone says so', { ageUnknown: true }], ['kept, with an age that cannot be true', { queuedBy: 'synthetic_man', attemptedSeconds: 367 * 24 * 3600 }], ['kept, with none', { queuedBy: 'synthetic_man' }]])('a request for a person, %s: the team is told that nobody knows how old it is', async (_w, extra) => {
    raise.mockResolvedValueOnce(ok);
    const r = await call(T, { source: 'help', hint: 'not_safe', ...extra });
    expect((raise.mock.calls[0][0] as { meta: object }).meta).toMatchObject({ ageUnknown: true });
    if ('queuedBy' in extra) expect((await r.json()).notice).toBe('Your request for help has reached the on-call team.');
  });
  it('a known age is never called unknown, and a request pressed now says neither', async () => {
    raise.mockResolvedValue(ok);
    try {
      const kept = await call(T, { source: 'help', hint: 'not_safe', queuedBy: 'synthetic_man', attemptedSeconds: 120, ageUnknown: true });
      expect((await kept.json()).notice).toBe('Your request for help from 2 minutes ago has reached the on-call team.');
      await call(T, { source: 'help', hint: 'not_safe', attemptedSeconds: 0 });
      expect(raise.mock.calls.map((c) => { const { floodGroup: _f, ...m } = (c[0] as { meta: { floodGroup?: string } }).meta; return m; })).toEqual([{ attemptedSeconds: 120 }, {}]);
    } finally { raise.mockReset(); raise.mockImplementation(async () => { throw new Error('past the check'); }); }
  });
});

describe('how long ago, by a phone whose clock may have been changed', () => {
  const now = Date.now();
  it.each([['now', 0, 0], ['a minute and a bit', 61_900, 61], ['a small step back', -59_000, 0], ['set back an hour', -3600_000, undefined]])('%s', async (_w, ms, out) => {
    vi.useFakeTimers({ now });
    try { expect((await import('../../src/lib/offline-queue.js')).secondsSince(now - ms)).toBe(out); } finally { vi.useRealTimers(); }
  });
  it.each([undefined, null, 0, 'x', NaN])('%s is no time at all', async (v) => { expect((await import('../../src/lib/offline-queue.js')).secondsSince(v)).toBeUndefined(); });
  it('kept, and pressed "in the future": just stuck, never new; a small step counts from now', async () => {
    const { helpAgesOf } = await import('../../src/lib/offline-queue.js');
    const at = (t: number) => helpAgesOf([{ id: 1, msg: { path: '/api/crisis/tickets', queuedAt: 1, body: { tappedAt: t } } }], 1_000_000)[0].ageSeconds;
    expect([at(1_301_000), at(1_300_000), at(1_002_000), at(940_000)]).toEqual([300, 0, 0, 60]);
  });
  it('the live request leaves the age out and says so; it never says "now"', async () => {
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
    vi.useFakeTimers({ now });
    try {
      const { createHelpRequester } = await import('../../src/lib/help-request.js');
      const bodies: Record<string, unknown>[] = [];
      const r = createHelpRequester({ enqueue: async () => { vi.setSystemTime(now - 7200_000); }, removeQueued: async () => {}, setState: () => {}, fetchImpl: (async (_u: string, o: { body: string }) => { bodies.push(JSON.parse(o.body)); return Response.json({ ok: true }); }) as unknown as typeof fetch });
      await r.start();
      expect(bodies[0].ageUnknown).toBe(true);
      expect(bodies[0]).not.toHaveProperty('attemptedSeconds');
    } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
  });
});
