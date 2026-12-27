import { describe, it, expect, vi, beforeEach } from 'vitest';

/** A phone's clock can jump (a flat battery, a hand-set date). How long ago he pressed is then nonsense, and that must never
 *  be why his request for a person, or a heavy check-in, is refused: the phone deletes what our server refuses. */
const raise = vi.hoisted(() => vi.fn(async (..._a: unknown[]): Promise<unknown> => { throw new Error('past the check'); }));
const store = vi.hoisted(() => vi.fn(async (..._a: unknown[]) => ({ ok: true })));
vi.mock('$lib/server/triage', async (orig) => ({ ...(await orig<object>()), raiseTicket: raise, ticketByRef: async () => null }));
vi.mock('$lib/server/checkin', () => ({ storeCheckin: store }));
const session = { accountId: 'a', handle: 'synthetic_man' };
const call = async (path: string, body: unknown, s: unknown = session) => {
  const { POST } = (await import(/* @vite-ignore */ path)) as { POST: (e: unknown) => Promise<Response> };
  return POST({ request: new Request('https://mcsa.test/x', { method: 'POST', body: JSON.stringify(body) }), locals: { session: s }, getClientAddress: () => '198.51.100.9' });
};
beforeEach(() => vi.clearAllMocks());
const nonsense = [['set back', -5000], ['a year and more on', 367 * 24 * 3600], ['not a number', 'x'], ['a part of a second', 1.5]] as const;

describe('a clock that jumped', () => {
  it.each(nonsense)('%s: the check-in is saved, with no age', async (_w, s) => {
    const r = await call('../../src/routes/api/checkin/+server.ts', { moodId: 'm1', queuedSeconds: s });
    expect(r.status).toBe(200);
    expect(store.mock.calls[0].slice(0, 3)).toEqual(['a', 'm1', undefined]);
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
});
