import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from 'svelte/server';

/**
 * L941: what each page and form answers in every state: signed out, not known, a store that is down, a refusal, and done. A failure
 * is never an empty list, "signed out" or "sent". Unit: the stores are stand-ins; the real ones have their own Tier-1 tests.
 */
const f = vi.hoisted(() => ({ own: vi.fn(), read: vi.fn(), post: vi.fn(), close: vi.fn(), log: vi.fn(), receipts: vi.fn(), share: vi.fn(), stop: vi.fn(), back: vi.fn(), gm: vi.fn(), mine: vi.fn(), backers: vi.fn(), who: vi.fn(),
  money: vi.fn(), fund: vi.fn(), name: vi.fn(), ask: vi.fn(), take: vi.fn(), limited: vi.fn(), record: vi.fn(), current: vi.fn() }));
vi.mock('$lib/server/care', () => ({ ownThreads: f.own, readCareThread: f.read, postCareMessage: f.post, closeThread: f.close }));
vi.mock('$lib/server/access-log', () => ({ accessLogFor: f.log }));
vi.mock('$lib/server/receipts', () => ({ receipts: f.receipts }));
vi.mock('$lib/server/grootman', () => ({ shareGoal: f.share, stopSharing: f.stop, myGrootman: f.gm, mySharedGoals: f.mine }));
vi.mock('$lib/server/plan-backers', () => ({ takeBackAsk: f.back, myBackers: f.backers, whoCanBack: f.who }));
vi.mock('$lib/server/brothers-fund', () => ({ fundHasMoney: f.money, myFund: f.fund, whoCanIName: f.name, askFund: f.ask, takeBackFund: f.take }));
vi.mock('$lib/server/ratelimit', () => ({ limited: f.limited }));
vi.mock('$lib/server/identity', async (real) => ({ ...(await real<object>()), recordConsent: f.record, currentConsents: f.current }));
const ID = '00000000-0000-4000-8000-000000000001', TWO = '00000000-0000-4000-8000-000000000002', at = new Date('2026-12-20T08:00:00Z');
const man = { session: { accountId: 'a', handle: 'synthetic_man', role: 'member' } }, out = { session: null }, unknown = { session: null, sessionUnknown: true };
type Out = { status?: number; data?: Record<string, unknown>; [k: string]: unknown };
const headers = vi.fn();
const load = async (path: string, locals: object = man, params = {}, query = '') => (await (await import(/* @vite-ignore */ `../../src/routes/${path}`)).load({ locals, params, setHeaders: headers, url: new URL('https://mcsa.test/x' + query) })) as Out;
const press = async (path: string, action: string, form: Record<string, string>, locals: object = man) => {
  const body = new FormData(); for (const [k, v] of Object.entries(form)) body.set(k, v);
  const r = (await (await import(/* @vite-ignore */ `../../src/routes/${path}`)).actions[action]({ locals, request: new Request('https://mcsa.test/x', { method: 'POST', body }) })) as Out;
  return r.status ? [r.status, r.data] : r;
};
const down = async () => { throw new Error('down'); };
beforeEach(() => { for (const x of Object.values(f)) x.mockReset(); headers.mockReset(); f.limited.mockResolvedValue(false); });

describe('who has seen my record, and my receipts', () => {
  const LOG = 'privacy/access/+page.server.ts', LIST = 'privacy/receipts/+page.server.ts', ONE = 'privacy/receipts/[n]/+page.server.ts';
  it('every state, and never kept by the browser', async () => {
    f.log.mockResolvedValue([{ at, who: 'an admin', purpose: 'read it', what: 'internal_kind' }]); f.receipts.mockResolvedValue([{ n: 1 }, { n: 2, x: 'his' }]);
    expect(await load(LOG)).toEqual({ state: 'ok', lines: [{ at, who: 'an admin', purpose: 'read it', when: expect.stringContaining('2026') }] });
    expect(await load(LIST)).toEqual({ state: 'ok', list: [{ n: 1 }, { n: 2, x: 'his' }] });
    expect(await load(ONE, man, { n: '2' })).toEqual({ state: 'ok', receipt: { n: 2, x: 'his' } });
    await expect(load(ONE, man, { n: '3' })).rejects.toMatchObject({ status: 404, body: { message: "We can't find that receipt." } });
    expect(headers.mock.calls).toEqual(Array(4).fill([{ 'cache-control': 'no-store' }]));
    f.log.mockImplementation(down); f.receipts.mockImplementation(down);
    for (const [p, none] of [[LOG, { lines: [] }], [LIST, { list: [] }], [ONE, { receipt: null }]] as const) {
      expect(await load(p, man, { n: '2' }), 'down').toEqual({ state: 'failed', ...none });
      expect(await load(p, unknown, { n: '2' }), 'not known').toEqual({ state: 'failed', ...none });
      expect(await load(p, out, { n: '2' })).toEqual({ state: 'signed_out', ...none });
    }
  });
});

describe('his messages with a professional', () => {
  const P = 'care/+page.server.ts', none = { signedIn: true, down: false, thread: null, messages: [], others: [], ref: expect.stringMatching(/^[0-9a-f-]{36}$/) };
  it('the thread he asked for, else the newest; the rest are listed; what could not be read is said', async () => {
    f.own.mockResolvedValue([{ id: ID, at, closed: false }, { id: TWO, at, closed: true }]); f.read.mockResolvedValue({ ok: true, messages: ['m'] });
    const day = at.toISOString();
    expect(await load(P)).toEqual({ ...none, thread: { id: ID, at: day, closed: false }, messages: ['m'], others: [{ id: TWO, at: day }] });
    expect(await load(P, man, {}, '?t=' + TWO)).toEqual({ ...none, thread: { id: TWO, at: day, closed: true }, messages: ['m'], others: [{ id: ID, at: day }] });
    expect(f.read).toHaveBeenLastCalledWith({ ticketId: TWO, readerId: 'a', reason: 'his own messages' });
    f.read.mockResolvedValue({ ok: false });
    expect(await load(P)).toMatchObject({ down: true, messages: [], thread: { id: ID } });
    f.own.mockResolvedValue([]); expect(await load(P)).toEqual(none);
    f.own.mockImplementation(down); expect(await load(P)).toEqual({ ...none, down: true });
    expect(await load(P, unknown)).toEqual({ ...none, down: true });
    expect(await load(P, out)).toEqual({ ...none, signedIn: false });
  });
  it('sending: his words come back whenever they were not sent, with the reason that is true', async () => {
    const send = (locals?: object) => press(P, 'send', { id: ID, ref: TWO, text: 'SYNTH' }, locals), kept = { text: 'SYNTH', id: ID, ref: TWO };
    f.post.mockResolvedValue({ ok: true });
    expect(await send()).toEqual({ done: 'Sent.' });
    expect(f.post).toHaveBeenCalledWith({ ticketId: ID, senderId: 'a', text: 'SYNTH', clientRef: TWO });
    for (const [reason, message] of [['empty', 'Write something first.'], ['too_long', 'Not sent: that is over 2000 letters. Send it in two parts.'], ['closed', 'Not sent. Please try again.']]) { f.post.mockResolvedValue({ ok: false, reason }); expect(await send()).toEqual([400, { ...kept, message }]); }
    f.post.mockImplementation(down);
    expect(await send(), 'it may have been saved, with only the answer lost').toEqual([503, { ...kept, message: "We can't tell if that was sent. The fault is on our side. Please use a number above now. Your words are still here to try again." }]);
    expect(await send(unknown)).toEqual([503, { ...kept, message: 'Not sent. Please try again.' }]);
    expect(await send(out), 'on a shared phone the thread is not named again').toEqual([401, { text: 'SYNTH', id: '', ref: '', message: 'Not sent: you are signed out. Sign in, then send it again.' }]);
  });
  it('closing it', async () => {
    const no = [400, { message: 'That did not work. Please try again.' }], go = (l?: object) => press(P, 'close', { id: ID }, l);
    f.close.mockResolvedValue(true); expect(await go()).toEqual({ done: '' });
    expect(await go(out)).toEqual(no);
    f.close.mockResolvedValue(false); expect(await go()).toEqual(no);
    f.close.mockImplementation(down); expect(await go()).toEqual(no);
  });
});

describe('sharing a goal', () => {
  const P = 'goals/+page.server.ts', form = { title: 'T', step: 'S', days: '3', consented: 'on' }, share = (l?: object, o = {}) => press(P, 'share', { ...form, ...o }, l), stop = (l?: object, shareId = ID) => press(P, 'stopShare', { shareId }, l);
  it('share', async () => {
    f.share.mockResolvedValue({ ok: true });
    expect(await share()).toEqual({ message: 'Shared with your grootman. He can co-sign it.' });
    expect(f.share).toHaveBeenCalledWith('a', { title: 'T', step: 'S', daysShowedUp: 3, consented: true });
    expect(await share(man, { consented: '' })).toEqual([400, { message: 'Tick the box to share, and keep the goal under 300 characters.' }]);
    f.share.mockResolvedValue({ ok: false, reason: 'no_grootman' }); expect(await share()).toEqual([409, { message: "You don't have a grootman set up yet. Nothing was shared." }]);
    f.share.mockResolvedValue({ ok: false, reason: 'other' }); expect(await share()).toEqual([400, { message: 'Could not share that. Nothing was sent.' }]);
    expect(await share(unknown)).toEqual([503, { message: 'Not sent. Please try again.' }]);
    expect(await share(out)).toEqual([401, { message: 'Sign in first to share a goal.' }]);
    expect(f.share).toHaveBeenCalledTimes(3);
  });
  it('take it back: a brother\'s copy or his grootman\'s', async () => {
    const gone = { message: 'Stopped sharing. The copy he had is deleted.' };
    f.back.mockResolvedValue(true); expect([await stop(), f.stop.mock.calls.length]).toEqual([gone, 0]);
    f.back.mockResolvedValue(false); f.stop.mockResolvedValue(true); expect(await stop()).toEqual(gone);
    f.stop.mockResolvedValue(false); expect(await stop()).toEqual([404, { message: 'That share was not found.' }]);
    expect(await stop(man, 'x')).toEqual([400, { message: 'That share is already gone.' }]);
    expect(await stop(unknown)).toEqual([503, { message: 'That did not work. He still has his copy. Try again.' }]);
    expect(await stop(out)).toEqual([401, { message: 'Sign in first.' }]);
  });
  it('his Plans pages: his grootman\'s copies and his brothers\', or that they could not be loaded', async () => {
    const L = 'better-man/plans/+layout.server.ts', failed = { signedIn: true, grootman: null, brothers: [], shares: [], sharesFailed: true };
    f.gm.mockResolvedValue({ handle: 'g', id: 'secret' }); f.mine.mockResolvedValue([{ shareId: ID, title: 'T', cosignedAt: null, tweak: 'w', step: 'left out' }]); f.backers.mockResolvedValue([{ shareId: TWO, title: 'U' }]); f.who.mockResolvedValue(['b']);
    expect(await load(L)).toEqual({ signedIn: true, grootman: 'g', brothers: ['b'], sharesFailed: false, shares: [{ shareId: ID, title: 'T', cosignedAt: null, tweak: 'w', brother: false, by: 'g', seen: false, declined: false }, { shareId: TWO, title: 'U', brother: true }] });
    expect(headers).toHaveBeenCalledWith({ 'cache-control': 'no-store' });
    f.gm.mockResolvedValue(null); expect(await load(L)).toMatchObject({ grootman: null, shares: [{ by: null }, {}] });
    f.who.mockImplementation(down); expect(await load(L)).toEqual(failed);
    expect(await load(L, unknown)).toEqual(failed);
    expect(await load(L, out)).toEqual({ ...failed, signedIn: false, sharesFailed: false });
  });
});

describe('the brother\'s fund', () => {
  const P = 'better-man/brothers-fund/+page.server.ts', none = { hasMoney: false, asks: [], named: [], brothers: [] }, staff = { session: { ...man.session, role: 'expert' } };
  it('the page', async () => {
    f.money.mockResolvedValue(true); f.fund.mockResolvedValue({ asks: ['x'], named: ['y'] }); f.name.mockResolvedValue(['b']);
    expect(await load(P)).toEqual({ state: 'ok', hasMoney: true, asks: ['x'], named: ['y'], brothers: ['b'] });
    expect(headers).toHaveBeenCalledWith({ 'cache-control': 'no-store' });
    f.money.mockImplementation(down);
    expect([await load(P), await load(P, unknown), await load(P, out), await load(P, staff)]).toEqual(['failed', 'failed', 'signed_out', 'staff'].map((state) => ({ state, ...none })));
  });
  const ask = (o: Record<string, string> = {}, l?: object) => press(P, 'ask', { what: 'course', note: 'a\r\nb', ...o }, l), kept = { bad: true, note: 'a\nb', forBrother: false };
  it('asking: his words stay in every "no"', async () => {
    f.ask.mockResolvedValue({ ok: true });
    expect(await ask()).toEqual({ bad: false, message: 'Sent. Only staff can see it.' });
    expect(f.ask).toHaveBeenCalledWith('a', { what: 'course', note: 'a\nb' });
    expect(await ask({ what: 'x' })).toEqual([400, { ...kept, message: 'Pick a ticket or a course. Nothing was sent.' }]);
    expect(await ask({ brother: '' })).toEqual([400, { ...kept, forBrother: true, message: 'Pick a brother first. Nothing was sent.' }]);
    expect((await ask({ brother: 'x'.repeat(65) }) as unknown[])[0]).toBe(400);
    for (const [reason, start] of [['empty_fund', "There's no money"], ['not_allowed', "You can't name him"], ['already_asked', 'You already have one'], ['too_many', 'You already have three']]) { f.ask.mockResolvedValue({ ok: false, reason }); expect(await ask()).toEqual([409, { ...kept, message: expect.stringMatching(new RegExp(`^${start}.*sent\\.$`)) }]); }
    f.ask.mockImplementation(down); expect(await ask()).toEqual([503, { ...kept, message: 'MCSA could not save that. Try again.' }]);
  });
  it('who may: a member we know, and not too often', async () => {
    expect(await ask({}, unknown)).toEqual([503, { ...kept, message: 'Not sent. Please try again.' }]);
    await expect(ask({}, out)).rejects.toMatchObject({ status: 303, location: '/signin?next=%2Fbetter-man%2Fbrothers-fund' });
    expect(await ask({}, staff)).toEqual([403, { ...kept, message: 'The fund is for members.' }]);
    f.limited.mockResolvedValue(true);
    expect(await ask()).toEqual([429, { ...kept, message: 'That was a lot at once. Try again in a few minutes. Nothing was sent.' }]);
    expect([f.limited.mock.calls[0], f.ask.mock.calls.length]).toEqual([['fund:a', 20, 600_000], 0]);
  });
  it('taking it back', async () => {
    const go = (id = ID, l?: object) => press(P, 'takeBack', { id }, l), gone = [404, { bad: true, message: 'Staff have already decided, or it is already gone.' }];
    f.take.mockResolvedValue(true); expect(await go()).toEqual({ bad: false, message: 'Taken back. The request is deleted.' });
    expect(await go('x')).toEqual(gone);
    f.take.mockResolvedValue(false); expect(await go()).toEqual(gone);
    f.take.mockImplementation(down); expect(await go()).toEqual([503, { bad: true, message: 'MCSA could not do that. The request is still there. Try again.' }]);
    expect(await go(ID, unknown)).toEqual([503, { bad: true, message: 'MCSA could not do that. The request is still there. Try again.' }]);
  });
});

describe('a consent answer that waited on his phone', () => {
  const post = async (body: unknown, locals: object = man) => { const r = await (await import('../../src/routes/api/consent/+server')).POST({ locals, request: new Request('https://mcsa.test/x', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }) } as never); return [r.status, await r.json()]; };
  const no = { purpose: 'special_info_feelings', granted: false };
  it('nobody is signed in: the phone is told that, so it can say where the answer waits', async () => { expect(await post(no, { session: null })).toEqual([401, { ok: false, reason: 'signed_out' }]); expect(f.record).not.toHaveBeenCalled(); });
  it('is stored with how long it waited, or that nobody knows; a part we can\'t read never costs him his "no"', async () => {
    f.current.mockResolvedValue({ a: 1 });
    expect(await post({ ...no, clientRef: ID, queuedSeconds: 0, ageUnknown: true, wordingVersion: '0123456789abcdef', queuedBy: 'Synthetic_Man' })).toEqual([200, { ok: true, consents: { a: 1 } }]);
    expect(f.record.mock.calls[0]).toEqual(['a', 'special_info_feelings', false, { clientRef: ID, queuedSeconds: 0, ageUnknown: true, wordingVersion: '0123456789abcdef' }]);
    for (const bad of [{ clientRef: 'x' }, { queuedSeconds: -1 }, { queuedSeconds: 1.5 }, { ageUnknown: 'x' }, { wordingVersion: 'x0123456789abcdef' }, { wordingVersion: '0123456789abcdefx' }, { wordingVersion: '0' }, { wordingVersion: 'zzzzzzzzzzzzzzzz' }]) {
      expect((await post({ ...no, ...bad }))[0], JSON.stringify(bad)).toBe(200);
      expect(f.record.mock.lastCall?.[3]).toEqual({ clientRef: undefined, queuedSeconds: undefined, ageUnknown: undefined, wordingVersion: undefined });
    }
    await post({ ...no, queuedSeconds: 90 }); expect(f.record.mock.lastCall?.[3].queuedSeconds).toBe(90);
  });
  it('refused, and nothing stored: signed out, not an answer, or another man\'s', async () => {
    expect(await post(no, out)).toEqual([401, { ok: false }]);
    for (const bad of ['{', {}, { ...no, purpose: 'x' }, { purpose: no.purpose }]) expect(await post(bad)).toEqual([400, { ok: false }]);
    expect(await post({ ...no, queuedBy: 'another' })).toEqual([409, expect.objectContaining({ ok: false, reason: 'queued_by_someone_else' })]);
    expect(f.record).not.toHaveBeenCalled();
  });
});

describe('nobody knows just now who pressed: nothing is done, and each form says what still stands', () => {
  const NOT_SENT = 'Not sent. Please try again.', COPY = 'MCSA could not do that. He still has the copy. Try again.', CODES = { renew: true, message: 'We could not make new codes just now. The codes you have still work. Try again.' };
  it.each([
    ['grootman/[id]/+page.server.ts', 'cosign', { message: NOT_SENT }], ['grootman/[id]/+page.server.ts', 'tweak', { message: NOT_SENT }],
    ['grootman/[id]/cosign/[shareId]/+page.server.ts', 'cosign', { message: NOT_SENT }], ['grootman/[id]/cosign/[shareId]/+page.server.ts', 'tweak', { message: NOT_SENT }],
    ['cosign/+page.server.ts', 'takeBack', { message: COPY }], ['cosign/[id]/+page.server.ts', 'cosign', { bad: true, line: '', message: NOT_SENT }], ['cosign/[id]/+page.server.ts', 'tweak', { bad: true, line: 'his line', message: NOT_SENT }],
    ['better-man/plans/cosign/choose/+page.server.ts', 'brother', { message: NOT_SENT }], ['better-man/plans/cosign/choose/+page.server.ts', 'share', { message: NOT_SENT }], ['better-man/plans/cosign/sent/+page.server.ts', 'cancel', { message: 'The request was not cancelled. Try again.' }],
    ['recover/+page.server.ts', 'regenerate', CODES]
  ])('%s, %s', async (path, action, said) => {
    const { actions } = await import(/* @vite-ignore */ `../../src/routes/${path}`), url = new URL('https://mcsa.test/x'), body = new URLSearchParams({ line: 'his line', tweak: 'his line', shareId: ID, id: ID });
    const r = await actions[action]({ locals: unknown, params: { id: ID, shareId: ID }, url, cookies: { get: () => undefined }, request: new Request(url, { method: 'POST', body }) }) as Out;
    expect([r.status, r.data]).toEqual([503, said]);
  });
});

describe('his shares could not be loaded: each co-sign page says so, and never that nobody was asked', () => {
  it.each([
    ['sent', "The request couldn't load just now. Your Plan carries on."], ['answer', "The answer couldn't load just now. Your Plan carries on."],
    ['choose', "We couldn't load your grootman and your brothers just now, so a co-signer can't be asked. Your Plan carries on."]
  ])('%s', async (name, line) => {
    vi.doMock('$app/state', () => ({ page: { url: new URL('https://mcsa.test/x?plan=1'), params: {}, data: {}, status: 200, form: null } }));
    const Page = (await import(/* @vite-ignore */ `../../src/routes/better-man/plans/cosign/${name}/+page.svelte`)).default;
    const html = (data: object) => render(Page, { props: { data: { signedIn: true, grootman: null, brothers: [], shares: [], sharesFailed: true, ...data }, form: null } }).body;
    expect(html({})).toMatch(new RegExp(`<p role="alert"[^>]*>${line} <a class="again[^"]*" href="/x\\?plan=1" data-sveltekit-reload[^>]*>Try again</a></p>`)); expect(html({ sharesFailed: false })).not.toContain(line); expect(html({ signedIn: false })).not.toContain(line);
  });
});

it('a staff page: not known is "try again"; signed out, and a role it is not for, are "not yours"', async () => {
  const { requireStaff } = await import('../../src/lib/server/authz');
  const got = (locals: object) => { try { requireStaff(locals as App.Locals, ['expert'], 'expert role'); return 'in'; } catch (e) { const x = e as { status: number; body: { message: string } }; return [x.status, x.body.message]; } };
  expect(got(unknown)).toEqual([503, 'We could not check who you are just now. Try again in a moment.']);
  expect([got(out), got(man), got({ ...man, sessionUnknown: true })]).toEqual(Array(3).fill([403, 'expert role required']));
});
