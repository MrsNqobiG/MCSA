import { describe, it, expect, vi, beforeEach } from 'vitest';

/** A phone's clock can jump (a flat battery, a hand-set date). How long ago he pressed is then nonsense, and that must never
 *  be why his request for a person, or a heavy check-in, is refused: the phone deletes what our server refuses. */
const raise = vi.hoisted(() => vi.fn(async (..._a: unknown[]): Promise<unknown> => { throw new Error('past the check'); }));
const prior = vi.hoisted(() => vi.fn(async (): Promise<unknown> => null));
const store = vi.hoisted(() => vi.fn(async (..._a: unknown[]) => ({ ok: true })));
vi.mock('$lib/server/triage', async (orig) => ({ ...(await orig<object>()), raiseTicket: raise, ticketByRef: prior }));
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
    if ('queuedBy' in extra) expect((await r.json()).notice).toBe("Your request for help that was saved on this phone earlier has reached the on-call team. We can't tell how old it is.");
  });
  it.each([[0, '1 minute'], [89, '1 minute'], [90, '2 minutes'], [5399, '90 minutes'], [5400, '2 hours'], [129_599, '36 hours'], [129_600, '2 days'], [366 * 24 * 3600, '366 days']])('kept %i s: "%s ago"; without a name it says so', async (s, words) => {
    raise.mockResolvedValue(ok);
    try {
      const notice = async (who: unknown, more = {}) => (await (await call(T, { source: 'help', hint: 'not_safe', queuedBy: 'synthetic_man', attemptedSeconds: s, ...more }, who)).json()).notice;
      expect(await notice(session)).toBe(`Your request for help from ${words} ago has reached the on-call team.`);
      expect(await notice(session, { consented: true, pageHandle: 'another_man' })).toBe(`Your request for help from ${words} ago has reached the on-call team, without your name.`);
    } finally { raise.mockReset(); raise.mockImplementation(async () => { throw new Error('past the check'); }); }
  });
  it('the server can not check who he is: his own request goes at once without his name, and his phone comes back with it (F336, "do both"); so does one that is not marked as his', async () => {
    raise.mockResolvedValue(ok);
    try {
      const { POST } = await import('../../src/routes/api/crisis/tickets/+server');
      const press = async (body: object, session: unknown = null) => { const r = await POST({ request: new Request('https://mcsa.test/x', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', ...body }) }), locals: { session, sessionUnknown: true }, getClientAddress: () => '198.51.100.9' } as never); return [r.status, await r.json(), raise.mock.calls.length]; };
      for (const his of [{ consented: true }, { askedNow: true }]) expect(await press(his)).toEqual([200, { ok: true, tier: 1, named: false, line: 'sentNoReply', helpUrl: '/help' }, expect.any(Number)]);
      expect((await press({}))[0]).toBe(200);
      expect((raise.mock.calls[0][0] as { meta: object }).meta, 'pressed now, no age given: nothing is said about its age').not.toHaveProperty('ageUnknown');
      expect((await press({ consented: true }, session))[0], 'we do know him').toBe(200);
    } finally { raise.mockReset(); raise.mockImplementation(async () => { throw new Error('past the check'); }); }
  });
  it('"I\'m not <name>" while we can not check who is signed in: it goes at once without a name; if the team has it under that name, the phone asks again until the name is off', async () => {
    raise.mockResolvedValue(ok);
    try {
      const { POST } = await import('../../src/routes/api/crisis/tickets/+server');
      const press = async () => { const r = await POST({ request: new Request('https://mcsa.test/x', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true, notHim: true, clientRef: '00000000-0000-4000-8000-000000000001' }) }), locals: { session: null, sessionUnknown: true }, getClientAddress: () => '198.51.100.9' } as never); return [r.status, (await r.json()).line, raise.mock.calls.length]; };
      expect(await press(), 'no name to wait for').toEqual([200, 'sentNoReply', 1]);
      expect(raise.mock.calls[0][0]).toMatchObject({ raisedBy: null });
      prior.mockResolvedValue({ raisedBy: 'a', tier: 1 });
      expect(await press(), 'never "sent" while his page still says the wrong name').toEqual([503, undefined, 1]);
      prior.mockResolvedValue({ raisedBy: null, tier: 1 });
      expect(await press(), 'there already, without a name: not raised twice').toEqual([200, 'sentNoReply', 1]);
    } finally { prior.mockReset(); prior.mockResolvedValue(null); raise.mockReset(); raise.mockImplementation(async () => { throw new Error('past the check'); }); }
  });
  it('his one-time number goes with it only when it is one', async () => {
    raise.mockResolvedValue(ok);
    try {
      const ref = '00000000-0000-4000-8000-000000000001';
      for (const clientRef of [ref, 'not-one']) await call(T, { source: 'help', hint: 'not_safe', clientRef });
      expect(raise.mock.calls.map((c) => (c[0] as { clientRef?: string }).clientRef)).toEqual([ref, undefined]);
    } finally { raise.mockReset(); raise.mockImplementation(async () => { throw new Error('past the check'); }); }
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

describe('what a kept item says when it is sent at last: exactly this, and nothing else of his', () => {
  const now = 1_800_000_000_000, id = 'synthetic_man';
  const say = async (path: string, body: Record<string, unknown> | undefined, ago: number) => {
    vi.useFakeTimers({ now });
    try { return (await import('../../src/lib/offline-queue.js')).bodyToSend({ path, owner: id, queuedAt: now - ago, ...(body ? { body } : {}) }); } finally { vi.useRealTimers(); }
  };
  it.each(['/api/checkin', '/api/consent'])('%s: how long it waited', async (path) => {
    expect(await say(path, { a: 1 }, 61_900)).toEqual({ a: 1, queuedBy: id, queuedSeconds: 61 });
    expect(await say(path, { a: 1 }, -3600_000)).toEqual({ a: 1, queuedBy: id, ageUnknown: true });
    expect(await say(path, undefined, 0)).toEqual({ queuedBy: id, queuedSeconds: 0 });
    expect(await say(path, { queuedBy: 'another' }, 0), 'the owner is who kept it, whatever the item says').toEqual({ queuedBy: id, queuedSeconds: 0 });
  });
  it('a request for a person: since his tap, or since it was kept when the tap is not there; never the raw time', async () => {
    const T = '/api/crisis/tickets';
    expect(await say(T, { source: 'help', tappedAt: now - 120_000 }, 5000)).toEqual({ source: 'help', queuedBy: id, attemptedSeconds: 120 });
    expect(await say(T, { source: 'help' }, 5000)).toEqual({ source: 'help', queuedBy: id, attemptedSeconds: 5 });
    expect(await say(T, { source: 'help', tappedAt: now + 3600_000 }, 5000)).toEqual({ source: 'help', queuedBy: id, ageUnknown: true });
  });
  it('an item with no true time is not counted among those that wait', async () => {
    const { helpAgesOf } = await import('../../src/lib/offline-queue.js');
    const item = (queuedAt: unknown) => ({ id: 1, msg: { path: '/api/crisis/tickets', queuedAt } }) as never;
    expect([undefined, 'x', 0, -5, Infinity].map((t) => helpAgesOf([item(t)], 1_000_000).length)).toEqual([0, 0, 0, 0, 0]);
    expect(helpAgesOf([item(1_000_000 - 7000)], 1_000_000)).toEqual([{ ref: '1', ageSeconds: 7 }]);
  });
});

describe('the check-in answer', () => {
  const C = '../../src/routes/api/checkin/+server.ts', said = async (body: unknown, s: unknown = session) => { const r = await call(C, body, s); return [r.status, await r.json()]; };
  it('says why not, and stores nothing then', async () => {
    expect(await said({ moodId: 'm1' }, null)).toEqual([401, { ok: false, reason: 'signed_out' }]);
    for (const bad of [null, {}, { moodId: 'x'.repeat(17) }, { moodId: 'm1', clientRef: 'x' }, { moodId: 'm1', queuedBy: 'x'.repeat(65) }]) expect(await said(bad)).toEqual([400, { ok: false }]);
    const [status, body] = await said({ moodId: 'm1', queuedBy: 'another_man' });
    expect([status, body]).toEqual([409, { ok: false, reason: 'queued_by_someone_else', ...(body as object) }]);
    const { POST } = await import('../../src/routes/api/checkin/+server');
    const r = await POST({ request: new Request('https://mcsa.test/x', { method: 'POST', body: '{' }), locals: { session } } as never);
    expect([r.status, await r.json()], 'not JSON').toEqual([400, { ok: false }]);
    expect(store).not.toHaveBeenCalled();
  });
  it('saved, no consent, no such mood; its one-time number and a wait of up to a year go with it', async () => {
    const ref = '00000000-0000-4000-8000-000000000001', year = 366 * 24 * 3600;
    expect(await said({ moodId: 'm1', clientRef: ref, queuedSeconds: year, queuedBy: 'Synthetic_Man' })).toEqual([200, { ok: true }]);
    expect(store.mock.calls[0]).toEqual(['a', 'm1', year, ref]);
    store.mockResolvedValueOnce({ ok: false, reason: 'consent_required' } as never).mockResolvedValueOnce({ ok: false, reason: 'bad_mood' } as never);
    expect(await said({ moodId: 'm1' })).toEqual([403, { ok: false, reason: 'consent_required' }]);
    expect(await said({ moodId: 'm1' })).toEqual([400, { ok: false, reason: 'bad_mood' }]);
  });
});

describe('how long ago, by a phone whose clock may have been changed', () => {
  const now = Date.now();
  it.each([['now', 0, 0], ['a minute and a bit', 61_900, 61], ['a small step back', -59_000, 0], ['set back an hour', -3600_000, undefined]])('%s', async (_w, ms, out) => {
    vi.useFakeTimers({ now });
    try { expect((await import('../../src/lib/offline-queue.js')).secondsSince(now - ms)).toBe(out); } finally { vi.useRealTimers(); }
  });
  it.each([undefined, null, 0, 'x', NaN])('%s is no time at all', async (v) => { expect((await import('../../src/lib/offline-queue.js')).secondsSince(v)).toBeUndefined(); });
  it('a tap made before the app was running: asked about while it is recent; with a clock put back since, only where it is known who is here', async () => {
    const { freshTap } = await import('../../src/lib/offline-queue.js');
    vi.useFakeTimers({ now });
    try {
      const at = (ago: number) => [freshTap({ at: now - ago }, 10, true), freshTap({ at: now - ago }, 10, false)];
      expect([at(0), at(600_000), at(601_000), at(-59_000), at(-3600_000)]).toEqual([[true, true], [true, true], [false, false], [true, true], [true, false]]);
      for (const nothing of [null, undefined, '']) expect(freshTap(nothing, 10, true)).toBe(false);
      expect([freshTap({}, 10, true), freshTap({}, 10, false)]).toEqual([true, false]);
    } finally { vi.useRealTimers(); }
  });
  it('kept, and pressed "in the future": not known, never new; a small step counts from now', async () => {
    const { helpAgesOf } = await import('../../src/lib/offline-queue.js');
    const at = (t: number) => helpAgesOf([{ id: 1, msg: { path: '/api/crisis/tickets', queuedAt: 1, body: { tappedAt: t } } }], 1_000_000)[0].ageSeconds;
    expect([at(1_301_000), at(1_300_000), at(1_002_000), at(940_000)]).toEqual([null, 0, 0, 60]);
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
