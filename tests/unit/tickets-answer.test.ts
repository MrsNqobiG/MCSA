import { describe, it, expect, beforeEach, vi } from 'vitest';

/** "I'm not safe" as MCSA answers it: with whose name it goes, what his page may say, and what is said when his words could not be kept (L942). Every part behind it is a stand-in. */
const f = vi.hoisted(() => ({ raise: vi.fn(), off: vi.fn(), byRef: vi.fn(), who: vi.fn(), flood: vi.fn(), tick: vi.fn(), store: vi.fn() }));
vi.mock('$lib/server/triage', () => ({ raiseTicket: f.raise, takeNameOff: f.off, ticketByRef: f.byRef }));
vi.mock('$lib/server/db', () => ({ storeConfigured: f.store }));
vi.mock('$lib/server/crisis-consent', () => ({ ticketIdentity: f.who }));
vi.mock('$lib/server/flood', () => ({ floodMark: f.flood }));
vi.mock('$lib/server/alert-outbox', () => ({ requestTick: f.tick }));
const REF = '00000000-0000-4000-8000-0000000000aa', HIM = { session: { accountId: 'me', handle: 'synthetic_man' } }, NOBODY = { session: null };
async function press(body: object, locals: object = HIM) {
  const { POST } = await import('../../src/routes/api/crisis/tickets/+server');
  const r = await POST({ locals, getClientAddress: () => 'a', request: new Request('https://mcsa.test/api/crisis/tickets', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', ...body }) }) } as never) as Response;
  return [r.status, await r.json()];
}
const noReply = { ok: true, tier: 1, named: false, line: 'sentNoReply', helpUrl: '/help' };
beforeEach(() => {
  for (const m of Object.values(f)) m.mockReset();
  f.store.mockReturnValue(true); f.byRef.mockResolvedValue(null); f.flood.mockResolvedValue(null); f.who.mockResolvedValue({ ok: true, raisedBy: 'me' }); f.raise.mockImplementation(async (_: unknown, stored: (r: object) => void) => { const r = { ticketId: 't1', tier: 1, broadcast: true, created: true }; stored(r); return r; });
});

describe('with whose name it goes', () => {
  it('the alert starts when the request is stored, before whatever the answer still waits for', async () => {
    let then = -1; f.raise.mockImplementation(async (_: unknown, stored: (r: object) => void) => { const r = { ticketId: 't1', tier: 1, broadcast: true, created: true }; stored(r); then = f.tick.mock.calls.length; return r; });
    await press({ consented: true, clientRef: REF }); expect([then, f.tick.mock.calls.length]).toEqual([1, 1]);
  });
  it('his own: with his name, its number, and an alert now', async () => {
    expect(await press({ consented: true, clientRef: REF })).toEqual([200, { ok: true, ticketId: 't1', tier: 1, helpUrl: '/help' }]);
    expect(f.raise).toHaveBeenCalledWith({ raisedBy: 'me', source: 'help', hint: 'not_safe', text: undefined, clientRef: REF, meta: {} }, expect.any(Function));
    expect([f.off.mock.calls.length, f.tick.mock.calls.length]).toEqual([0, 1]);
  });
  it('"I\'m not him": without a name, and the name is taken off a copy that went before, once before and once after', async () => {
    expect(await press({ notHim: true, consented: true, clientRef: REF })).toEqual([200, noReply]);
    expect([f.off.mock.calls, f.who.mock.calls.length, f.raise.mock.calls[0][0].raisedBy]).toEqual([[[REF, 'me'], [REF, 'me']], 0, null]);
  });
  it.each([['no reference', { notHim: true }, HIM], ['a reference that is not one', { notHim: true, clientRef: 'x' }, HIM], ['nobody signed in', { notHim: true, clientRef: REF }, NOBODY], ['another man signed in since', { notHim: true, clientRef: REF, pageHandle: 'someone_else' }, HIM]])('nothing to take a name off: %s', async (_w, body, locals) => {
    expect((await press(body, locals))[0]).toBe(200); expect(f.off).not.toHaveBeenCalled();
  });
  it('another man has signed in since the page was opened: no name, his consent is not asked, and the line says so', async () => {
    expect(await press({ consented: true, clientRef: REF, pageHandle: 'someone_else' })).toEqual([200, { ...noReply, line: 'sentNoName' }]); expect(f.who).not.toHaveBeenCalled();
    expect(await press({ consented: true, pageHandle: 'Synthetic_Man' })).toMatchObject([200, { ticketId: 't1' }]);
  });
  it('his session has ended: it goes without his name; a look-up that failed is "try again"', async () => {
    for (const asked of [{ consented: true }, { askedNow: true }]) {
      expect(await press(asked, NOBODY)).toEqual([200, noReply]);
      expect(await press(asked, { session: null, sessionUnknown: true })).toEqual([503, { ok: false, helpUrl: '/help', reason: 'store_unavailable' }]);
    }
    expect(f.who).not.toHaveBeenCalled(); await press({}, NOBODY); expect(f.who).toHaveBeenCalledOnce();
  });
  it('a reference that is not one is never used', async () => { await press({ consented: true, clientRef: 'x' }); expect([f.raise.mock.calls[0][0].clientRef, f.byRef.mock.calls.length]).toEqual([undefined, 0]); });
  it('the same request again: nothing is raised; whether it carries his name is told as it is', async () => {
    f.byRef.mockResolvedValue({ tier: 2, raisedBy: null }); expect(await press({ consented: true, clientRef: REF })).toEqual([200, { ...noReply, tier: 2 }]);
    f.byRef.mockResolvedValue({ tier: 1, raisedBy: 'me' }); expect(await press({ consented: true, clientRef: REF }, NOBODY)).toEqual([200, { ...noReply, named: true, line: 'sentOnly' }]);
    expect(f.raise).not.toHaveBeenCalled();
    expect((await press({ consented: true, clientRef: REF }))[1], 'his own, and he is signed in: it goes on as his, with its number').toMatchObject({ ticketId: 't1' }); expect(f.raise).toHaveBeenCalledTimes(1);
    f.byRef.mockClear(); await press({ clientRef: REF }); expect(f.byRef, 'nobody said yes: not looked up').not.toHaveBeenCalled();
  });
});

describe('what he reads about a copy that waited on his phone', () => {
  const notice = async (s: number | undefined, body: object = {}) => ((await press({ queuedBy: 'synthetic_man', consented: true, ...(s === undefined ? {} : { attemptedSeconds: s }), ...body })) as [number, { notice?: string }])[1].notice;
  it.each([[undefined, '1 minute'], [0, '1 minute'], [90, '2 minutes'], [5399, '90 minutes'], [5400, '2 hours'], [129_599, '36 hours'], [129_600, '2 days'], [864_000, '10 days']])('%s seconds: %s', async (s, age) => { expect(await notice(s)).toBe(`Your request for help from ${age} ago has reached the on-call team.`); });
  it('without his name: said', async () => {
    f.who.mockResolvedValue({ ok: true, raisedBy: null }); expect(await notice(60)).toBe('Your request for help from 1 minute ago has reached the on-call team, without your name.');
    expect(await notice(60, { notHim: true })).toContain(', without your name.');
  });
});

describe('his words could not be kept', () => {
  it('said, with his name and without; and never said otherwise', async () => {
    f.raise.mockImplementation(async (_: unknown, stored: (r: object) => void) => { const r = { ticketId: 't1', tier: 1, broadcast: false, created: true, wordsNotKept: 'no key' }; stored(r); return r; });
    expect(await press({ consented: true, text: 'synthetic words' })).toEqual([200, { ok: true, ticketId: 't1', tier: 1, wordsNotKept: true, helpUrl: '/help' }]);
    expect(await press({ notHim: true, text: 'synthetic words' })).toEqual([200, { ...noReply, wordsNotKept: true }]); expect(f.tick).not.toHaveBeenCalled();
  });
  it('it could not be stored at all: an error with the numbers, never "sent"', async () => { f.raise.mockRejectedValue(new Error('down')); expect(await press({})).toEqual([500, { ok: false, helpUrl: '/help', reason: 'error' }]); });
});
