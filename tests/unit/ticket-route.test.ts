import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/** The route a request for a person comes in by (L93, L948, F41, F43, N20): what it hands on, exactly, and what it answers. Only its neighbours are stand-ins. */
const f = vi.hoisted(() => ({ store: vi.fn(), raise: vi.fn(), off: vi.fn(), byRef: vi.fn(), who: vi.fn(), noteYes: vi.fn(), flood: vi.fn(), tick: vi.fn(), press: vi.fn(), put: vi.fn(), noName: vi.fn() }));
vi.mock('$lib/server/triage', () => ({ raiseTicket: f.raise, takeNameOff: f.off, ticketByRef: f.byRef, notePress: f.press, putNameTo: f.put, noNameLater: f.noName }));
vi.mock('$lib/server/db', () => ({ storeConfigured: f.store }));
vi.mock('$lib/server/crisis-consent', () => ({ ticketIdentity: f.who, noteYes: f.noteYes }));
vi.mock('$lib/server/flood', () => ({ floodMark: f.flood }));
vi.mock('$lib/server/alert-outbox', () => ({ requestTick: f.tick }));
import { POST } from '../../src/routes/api/crisis/tickets/+server';

const REF = '11111111-1111-4111-8111-111111111111', NOW = new Date('2026-12-28T06:00:00Z'), me = { session: { accountId: 'me', handle: 'a_man' } };
const ask = async (body: unknown, locals: object = me, address = () => '10.0.0.1') => {
  const r = await (POST as unknown as (e: unknown) => Promise<Response>)({ request: { json: async () => { if (body === 'broken') throw new Error('x'); return body; } }, locals, getClientAddress: address });
  return [r.status, await r.json()];
};
const help = (o: object = {}) => ({ source: 'help', clientRef: REF, ...o }), later = [503, { ok: false, helpUrl: '/help', reason: 'store_unavailable' }];
beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] }); for (const m of Object.values(f)) m.mockReset();
  f.store.mockReturnValue(true); f.raise.mockResolvedValue({ ticketId: 't1', tier: 1, broadcast: true }); f.byRef.mockResolvedValue(null); f.who.mockResolvedValue({ ok: true, raisedBy: 'me' }); f.flood.mockResolvedValue(null);
});
afterEach(() => vi.useRealTimers());
const raised = () => f.raise.mock.calls.map((c) => c[0]);

describe('what is handed on', () => {
  it('his own, pressed now: his name is asked for with this request, and the team is told at once', async () => {
    expect(await ask(help({ consented: true, hint: 'not_safe', text: 'hey' }))).toEqual([200, { ok: true, ticketId: 't1', tier: 1, helpUrl: '/help' }]);
    expect(f.who.mock.calls).toEqual([[{ accountId: 'me', consented: true, askedNow: false, saidNo: false, ref: REF, askedAt: null, ageUnknown: false }]]);
    expect(raised()).toEqual([{ nameWaits: false, raisedBy: 'me', source: 'help', hint: 'not_safe', text: 'hey', clientRef: REF, meta: {} }]); expect([f.tick.mock.calls.length, f.off.mock.calls, f.store.mock.calls]).toEqual([1, [], [['clinical']]]);
  });
  it('his no is on its way behind the request: handed on; a word we do not know never stops it', async () => {
    await ask(help({ consented: true, saidNo: true })); expect(f.who.mock.lastCall![0].saidNo, 'his no is on its way').toBe(true); await ask(help({ consented: true, saidNo: 'yes' })); expect(f.who.mock.lastCall![0].saidNo, 'a word we do not know never stops his request').toBe(false);
  });
  it('a yes in the moment, two minutes old: when he said it goes along, and how long it took; a burst is marked; no alert where none is due', async () => {
    f.raise.mockResolvedValue({ ticketId: 't2', tier: 3, broadcast: false }); f.flood.mockResolvedValue('g1'); await ask(help({ askedNow: true, attemptedSeconds: 120 }));
    expect(f.who.mock.calls[0][0]).toEqual({ accountId: 'me', consented: false, askedNow: true, saidNo: false, ref: REF, askedAt: new Date(NOW.getTime() - 120_000), ageUnknown: false });
    expect(raised()[0].meta).toEqual({ attemptedSeconds: 120, floodGroup: 'g1' }); expect([f.flood.mock.calls, f.tick.mock.calls]).toEqual([[['10.0.0.1']], []]);
  });
  it('an age that cannot be true, or that his phone does not know: said, never made up; a bad reference is only not used', async () => {
    for (const o of [{ attemptedSeconds: -4 }, { attemptedSeconds: 'x' }, { ageUnknown: true }]) { await ask({ source: 'help', clientRef: 'nope', consented: true, ...o }); expect(raised().at(-1)).toMatchObject({ clientRef: undefined, meta: { ageUnknown: true } }); expect(f.who.mock.lastCall![0]).toMatchObject({ ref: null, askedAt: null, ageUnknown: true }); }
    await ask(help({ attemptedSeconds: 5, ageUnknown: true })); expect(raised().at(-1).meta).toEqual({ attemptedSeconds: 5 });
  });
  it('nobody signed in and nothing said about a name: it goes, and an address that cannot be read stops nothing', async () => {
    f.who.mockResolvedValue({ ok: true, raisedBy: null }); expect((await ask(help(), {}, () => { throw new Error('no address'); }))[0]).toBe(200);
    expect(f.who.mock.calls[0][0]).toMatchObject({ accountId: null, consented: false, askedNow: false }); expect(f.flood.mock.calls).toEqual([['unknown']]); expect(f.byRef).not.toHaveBeenCalled();
  });
});

describe('what it answers', () => {
  it.each([['consent_required', 403], ['signed_out', 401], ['store_unavailable', 503]])('no name could be settled: %s is %s, with the way to the numbers', async (reason, status) => {
    f.who.mockResolvedValue({ ok: false, reason }); expect(await ask(help({ consented: true }))).toEqual([status, { ok: false, helpUrl: '/help', reason }]); expect(f.raise).not.toHaveBeenCalled();
  });
  it('not readable, or the store is not there', async () => {
    expect([await ask('broken'), await ask({ source: 'x' })]).toEqual(Array(2).fill([400, { ok: false, helpUrl: '/help' }])); f.store.mockReturnValue(false); expect(await ask(help())).toEqual(later);
  });
  it('kept on his phone: nobody signed in is "keep it"; not known who is, "try again"; another man, "not yours"', async () => {
    const kept = help({ queuedBy: 'a_man', consented: true }), other = { session: { accountId: 'b', handle: 'b_man' } };
    expect(await ask(kept, {})).toEqual([401, { ok: false, helpUrl: '/help', reason: 'signed_out' }]); expect(await ask(kept, { sessionUnknown: true })).toEqual(later);
    expect(await ask(kept, other)).toEqual([409, expect.objectContaining({ ok: false, reason: 'queued_by_someone_else' })]); expect(f.raise).not.toHaveBeenCalled();
  });
  it.each([[undefined, "Your request for help that was saved on this phone earlier has reached the on-call team. We can't tell how old it is."], [20, 'Your request for help from 1 minute ago has reached the on-call team.'], [5399, 'Your request for help from 90 minutes ago has reached the on-call team.'], [5400, 'Your request for help from 2 hours ago has reached the on-call team.'],
    [129_599, 'Your request for help from 36 hours ago has reached the on-call team.'], [129_600, 'Your request for help from 2 days ago has reached the on-call team.']])('a kept one that waited %s s says how old it was', async (attemptedSeconds, notice) => {
    expect(await ask(help({ queuedBy: 'a_man', consented: true, attemptedSeconds }))).toEqual([200, { ok: true, ticketId: 't1', tier: 1, notice, helpUrl: '/help' }]);
    f.who.mockResolvedValueOnce({ ok: true, raisedBy: null }); expect((await ask(help({ queuedBy: 'a_man', attemptedSeconds })))[1].notice).toBe(notice.replace('team.', 'team, without your name.'));
  });
});

describe('one kept on his phone that he was asked about since', () => {
  const from = (o: object = {}) => help({ queuedBy: 'a_man', askedNow: true, attemptedSeconds: 172_800, ...o });
  it('it went as his: he is told how old it was; where nobody knows, he is told that too', async () => {
    expect((await ask(from()))[1]).toEqual({ ok: true, ticketId: 't1', tier: 1, notice: 'Your request for help from 2 days ago has reached the on-call team.', helpUrl: '/help' });
    expect((await ask(from({ attemptedSeconds: undefined })))[1].notice).toBe("Your request for help that was saved on this phone earlier has reached the on-call team. We can't tell how old it is."); expect(raised().at(-1).meta).toEqual({ ageUnknown: true });
    expect((await ask(help({ consented: true, attemptedSeconds: 172_800 })))[1], 'one made on this page').not.toHaveProperty('notice');
  });
  it('kept by a phone that could make no reference: his yes needs one to be written down, so it gets one here; no other request does', async () => {
    await ask(from({ clientRef: undefined })); const ref = f.who.mock.lastCall![0].ref; expect(ref).toMatch(/^[0-9a-f-]{36}$/); expect(raised().at(-1).clientRef).toBe(ref);
    await ask(from({ clientRef: undefined, askedNow: false, consented: true })); await ask(help({ clientRef: undefined, askedNow: true })); expect(f.who.mock.calls.slice(-2).map((c) => c[0].ref)).toEqual([null, null]);
  });
  it('never without his name: nobody signed in, or another man, and nothing is raised; not known who, "try again"', async () => {
    expect(await ask(from(), {})).toEqual([401, { ok: false, helpUrl: '/help', reason: 'signed_out' }]); expect(await ask(from(), { sessionUnknown: true })).toEqual(later);
    expect(await ask(from({ queuedBy: 'b_man' }))).toEqual([409, expect.objectContaining({ ok: false, reason: 'queued_by_someone_else' })]); expect([f.raise.mock.calls, f.who.mock.calls]).toEqual([[], []]);
  });
  it('it had arrived before: said so, and nobody but him is told how old it was', async () => {
    f.byRef.mockResolvedValue({ raisedBy: 'me', tier: 1 }); const live = help({ askedNow: true, attemptedSeconds: 172_800 });
    for (const [body, locals] of [[live, {}], [{ ...live, pageHandle: 'b_man' }, me]] as const) expect((await ask(body, locals))[1]).toEqual({ ok: true, tier: 1, named: true, line: 'sentOnly', helpUrl: '/help' });
    expect(f.raise).not.toHaveBeenCalled(); expect((await ask(from()))[1].notice).toMatch(/2 days ago/); f.noteYes.mockClear();
    await ask({ ...live, yesSeconds: 60, wordingVersion: '0123456789abcdef' }); expect(f.noteYes.mock.calls, 'that Yes is written down, with its time').toEqual([['me', REF, new Date(NOW.getTime() - 60_000), false, '0123456789abcdef']]); f.noteYes.mockClear();
    await ask({ ...live, saidNo: true }); await ask(live, {}); await ask(help({ attemptedSeconds: 5 })); expect(f.noteYes, 'he said no since, nobody is signed in, or he was not asked').not.toHaveBeenCalled();
  });
  it('the words he said yes to are handed on; what cannot be read is only not used', async () => {
    const v = '0123456789abcdef'; await ask(from({ wordingVersion: v })); expect(f.who.mock.lastCall![0].wordingVersion).toBe(v);
    for (const o of [{ wordingVersion: 5 }, { wordingVersion: '0123456789abcde' }, { wordingVersion: '0123456789abcdef0' }, { wordingVersion: '0123456789abcdeg' }, { wordingVersion: '0123456789ABCDEF' }, {}]) { expect((await ask(from(o)))[0]).toBe(200); expect(f.who.mock.lastCall![0].wordingVersion).toBeUndefined(); }
  });
});

describe('without a name', () => {
  const nameless = (line: string) => [200, { ok: true, tier: 1, named: false, line, helpUrl: '/help' }];
  it('another man is signed in on that phone, or his sign-in has ended: at once, nothing asked, no request id', async () => {
    expect(await ask(help({ consented: true, pageHandle: 'b_man' }))).toEqual(nameless('sentNoName')); expect(await ask(help({ askedNow: true }), {})).toEqual(nameless('sentNoReply'));
    expect([f.who.mock.calls, raised().map((r) => r.raisedBy)]).toEqual([[], [null, null]]);
    f.who.mockResolvedValue({ ok: true, raisedBy: null }); await ask(help({ pageHandle: 'b_man' }), {}); expect(f.who, 'nobody is signed in: no other man').toHaveBeenCalledTimes(1);
  });
  it('not known who is signed in: his own goes at once without his name, and the phone is told to come back for that (operator, "do both", F336); one kept from before waits; one he says is not his has no name to come', async () => {
    const unknown = { session: null, sessionUnknown: true }; for (const his of [{ consented: true }, { askedNow: true }]) { const [s, b] = await ask(help(his), unknown); expect([s, b]).toEqual([200, { ok: true, tier: 1, named: false, line: 'sentNoReply', again: true, helpUrl: '/help' }]); expect(raised().at(-1)).toMatchObject({ raisedBy: null, nameWaits: true }); }
    expect(f.who).not.toHaveBeenCalled(); expect(await ask(help({ consented: true, queuedBy: 'a_man' }), unknown)).toEqual(later);
    expect(await ask(help({ consented: true, notHim: true }), unknown)).toEqual(nameless('sentNoReply'));
  });
  it('"not me": the name comes off before and after, only where there is one signed in and a reference; with another man here nothing of his is touched', async () => {
    await ask(help({ notHim: true })); expect(f.off.mock.calls).toEqual([[REF, 'me'], [REF, 'me']]); f.off.mockClear();
    await ask({ source: 'help', notHim: true }); await ask(help({ notHim: true }), {}); await ask(help({ notHim: true, pageHandle: 'b_man' })); expect(f.off).not.toHaveBeenCalled();
  });
  it('it is there already under a name nobody can check now: "with the team", so the phone tries again; also when it came in between', async () => {
    const unknown = { sessionUnknown: true }, withTeam = [503, { ok: false, helpUrl: '/help', reason: 'with_team' }], his = { raisedBy: 'me', tier: 1 };
    f.byRef.mockResolvedValue(his); expect(await ask(help({ consented: true, notHim: true }), unknown)).toEqual(withTeam); expect(f.raise).not.toHaveBeenCalled();
    f.byRef.mockReset().mockResolvedValueOnce(null).mockResolvedValue(his); expect(await ask(help({ consented: true, notHim: true }), unknown)).toEqual(withTeam); expect(f.raise).toHaveBeenCalledTimes(1);
    f.byRef.mockResolvedValue({ raisedBy: null, tier: 1 }); expect(await ask(help({ consented: true, notHim: true }), unknown)).toEqual(nameless('sentNoReply'));
  });
  it('the same request again, from another sign-in: it is there already, nothing is raised', async () => {
    f.byRef.mockResolvedValue({ raisedBy: 'him', tier: 2 }); expect(await ask(help({ consented: true }))).toEqual([200, { ok: true, tier: 2, named: true, line: 'sentOnly', helpUrl: '/help' }]);
    expect(await ask(help({ consented: true, pageHandle: 'b_man' }))).toEqual([200, { ok: true, tier: 2, named: true, line: 'sentOnly', helpUrl: '/help' }]); expect(f.raise).not.toHaveBeenCalled();
    f.byRef.mockResolvedValue({ raisedBy: 'me', tier: 2 }); f.who.mockResolvedValue({ ok: false, reason: 'consent_required' }); expect(await ask(help({ consented: true })), 'his own is there already: never "not without your yes"').toEqual([200, { ok: true, ticketId: 't1', tier: 1, helpUrl: '/help' }]);
    expect([raised()[0].raisedBy, f.who.mock.calls]).toEqual(['me', []]);
  });
  it('"not me", and the name is still on it: whose sign-in this is decides what he is told', async () => {
    const line = async (locals: object, o = {}) => (await ask(help({ consented: true, notHim: true, ...o }), locals) as [number, { line: string }])[1].line; f.byRef.mockResolvedValue({ raisedBy: 'me', tier: 1 });
    expect(await line(me), 'his own sign-in took no name off: there are messages').toBe('sentOnly');
    expect([await line({}), await line({ session: { accountId: 'b', handle: 'b_man' } }), await line(me, { pageHandle: 'b_man' })], 'nobody here can take it off').toEqual(['sentNamed', 'sentNamed', 'sentNamed']);
  });
  it('asked later about one kept from before: the yes has its own time', async () => {
    const said = async (o: object) => { await ask(help({ askedNow: true, ...o })); const { askedAt, ageUnknown } = f.who.mock.lastCall![0]; return [askedAt && (NOW.getTime() - askedAt.getTime()) / 1000, ageUnknown]; };
    expect(await said({ attemptedSeconds: 7200, yesSeconds: 3 })).toEqual([3, false]); expect(await said({ ageUnknown: true, yesSeconds: 0 })).toEqual([0, false]);
    expect(await said({ attemptedSeconds: 7200, yesSeconds: -1 })).toEqual([null, true]); expect(await said({ ageUnknown: true })).toEqual([null, true]);
    f.raise.mockClear(); for (const yesSeconds of [3, 0, -1]) await ask(help({ askedNow: true, attemptedSeconds: 7200, yesSeconds })); // the team reads when he said it (-1: before or after, nobody knows)
    expect(raised().map((r) => r.meta)).toEqual([3, 0, -1].map((yesSeconds) => ({ attemptedSeconds: 7200, yesSeconds })));
    f.who.mockResolvedValue({ ok: true, raisedBy: null }); await ask(help({ notHim: true, attemptedSeconds: 7200, yesSeconds: 3 })); expect(raised().at(-1).meta, 'without his name, no yes of his').toEqual({ attemptedSeconds: 7200 });
  });
  it('"I am not him", about one pressed earlier: when that was said is kept beside it, and never as a yes; with his name it is not', async () => {
    f.raise.mockClear(); for (const o of [{ answeredSeconds: 3 }, { answeredSeconds: 0 }, { answeredSeconds: -1 }, {}]) await ask(help({ notHim: true, attemptedSeconds: 7200, ...o }));
    expect(raised().map((r) => [r.raisedBy, r.meta])).toEqual([3, 0, -1, undefined].map((s) => [null, { attemptedSeconds: 7200, ...(s === undefined ? {} : { answeredSeconds: s }) }]));
    f.raise.mockClear(); await ask(help({ askedNow: true, attemptedSeconds: 7200, yesSeconds: 3, answeredSeconds: 3 })); expect(raised()[0].meta).toEqual({ attemptedSeconds: 7200, yesSeconds: 3 });
    for (const answeredSeconds of [-2, 1.5, 'now']) { f.raise.mockClear(); expect((await ask(help({ notHim: true, attemptedSeconds: 7200, answeredSeconds })))[0], 'never a reason not to take it').toBe(200); expect(raised()[0].meta, 'there was an answer, nobody knows when').toEqual({ attemptedSeconds: 7200, answeredSeconds: -1 }); }
  });
  it('the store fails half way: a fault, with the numbers; his phone cannot tell if it came', async () => { f.raise.mockRejectedValue(new Error('down')); const [status, said] = await ask(help({ consented: true })) as [number, object]; expect(status).toBe(500); expect(said).toMatchObject({ ok: false, helpUrl: '/help' }); });
});

describe('he pressed again on a request that the team has already', () => {
  it('when he pressed is written beside it, also with a phone that can not say when; nothing new is raised for a request without a name', async () => {
    f.byRef.mockResolvedValue({ raisedBy: null, tier: 1 }); await ask(help({ consented: true, notHim: true, pressedSeconds: 40 }), {}); await ask(help({ consented: true, notHim: true, pressedSeconds: -1 }), {});
    expect([f.press.mock.calls, f.raise.mock.calls]).toEqual([[[REF, 40], [REF, -1]], []]);
  });
  it('his own: written once, though the request is handed on again', async () => { f.byRef.mockResolvedValue({ raisedBy: 'me', tier: 1 }); await ask(help({ consented: true, pressedSeconds: 40 })); expect([f.press.mock.calls, raised().length]).toEqual([[[REF, 40]], 1]); });
  it('it was stored between the first look and now: written then. New here, no second press, or no reference: nothing is written beside it, and a new one carries the press itself', async () => {
    f.raise.mockResolvedValue({ ticketId: 't1', tier: 1, broadcast: false, created: false }); await ask(help({ consented: true, pressedSeconds: 40 })); expect(f.press.mock.calls).toEqual([[REF, 40]]); f.press.mockClear();
    await ask(help({ consented: true })); await ask({ source: 'help', pressedSeconds: 40 }); f.raise.mockResolvedValue({ ticketId: 't1', tier: 1, broadcast: false, created: true }); f.raise.mockClear(); await ask(help({ consented: true, pressedSeconds: 40 }));
    expect(f.press).not.toHaveBeenCalled(); expect(raised().at(-1).meta).toEqual({ pressedSeconds: 40 });
  });
});
