import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942: the fund page always says whether he can write a new request now, so he is never told to take one back and ask again when he can't. */
const f = vi.hoisted(() => ({ ask: vi.fn(), back: vi.fn(), many: vi.fn(), canSeal: vi.fn(), money: vi.fn(), mine: vi.fn(), names: vi.fn() }));
vi.mock('$lib/server/crypto', () => ({ canSeal: f.canSeal }));
vi.mock('$lib/server/ratelimit', () => ({ limited: f.many }));
vi.mock('$lib/server/brothers-fund', () => ({ askFund: f.ask, takeBackFund: f.back, fundHasMoney: f.money, myFund: f.mine, whoCanIName: f.names }));
const { load, actions } = await import('../../src/routes/better-man/brothers-fund/+page.server');
const none = { hasMoney: false, asks: [], named: [], brothers: [] };
const page = async (role?: string) => { const setHeaders = vi.fn(); const d = await load({ locals: { session: role ? { accountId: 'me', role } : null }, setHeaders } as never); expect(setHeaders).toHaveBeenCalledWith({ 'cache-control': 'no-store' }); return d; };
beforeEach(() => { vi.clearAllMocks(); f.canSeal.mockReturnValue(true); f.money.mockResolvedValue(true); f.mine.mockResolvedValue({ asks: [{ id: 'a' }], named: [{ id: 'n' }] }); f.names.mockResolvedValue(['b']); });

describe.each([true, false])('the server can seal words: %s', (can) => {
  beforeEach(() => { f.canSeal.mockReturnValue(can); });
  it('his page says so, with what is his', async () => {
    expect(await page('member')).toEqual({ state: 'ok', canWrite: can, hasMoney: true, asks: [{ id: 'a' }], named: [{ id: 'n' }], brothers: ['b'] });
    expect([f.mine.mock.calls, f.names.mock.calls]).toEqual([[['me']], [['me']]]);
  });
  it('signed out, staff, or not read: that is said, with nobody\'s requests', async () => {
    expect(await page()).toEqual({ state: 'signed_out', canWrite: can, ...none }); expect(await page('admin')).toEqual({ state: 'staff', canWrite: can, ...none }); expect(f.mine).not.toHaveBeenCalled();
    f.money.mockRejectedValue(new Error('SYNTH')); expect(await page('member')).toEqual({ state: 'failed', canWrite: can, ...none });
  });
});

describe('what he sends', () => {
  const send = async (name: 'ask' | 'takeBack', body: Record<string, string>, role = 'member') => { const form = new FormData(); for (const [k, v] of Object.entries(body)) form.set(k, v); return (actions[name] as unknown as (e: object) => Promise<{ status?: number; data?: { message: string }; message?: string }>)({ locals: { session: { accountId: 'me', role } }, request: new Request('https://x/', { method: 'POST', body: form }) }); };
  beforeEach(() => { f.many.mockResolvedValue(false); f.ask.mockResolvedValue({ ok: true }); f.back.mockResolvedValue(true); });
  it('no key here: not sent, said as ours, his words come back, and the store is never asked', async () => {
    f.canSeal.mockReturnValue(false); expect(await send('ask', { what: 'ticket', note: 'SYNTH' })).toMatchObject({ status: 503, data: { bad: true, note: 'SYNTH', message: 'Not sent. Nobody can ask the fund now. The fault is on our side.' } }); expect(f.ask).not.toHaveBeenCalled();
  });
  it('a ticket or a course, his words of up to 300 letters, and a brother or none: handed on as he gave them', async () => {
    for (const what of ['ticket', 'course']) expect(await send('ask', { what, note: 'n'.repeat(300) })).toEqual({ bad: false, message: 'Sent. Only staff can see it.' });
    await send('ask', { what: 'ticket', note: '', brother: 'b'.repeat(64) }); expect(f.ask.mock.calls).toEqual([['me', { what: 'ticket', note: 'n'.repeat(300) }], ['me', { what: 'course', note: 'n'.repeat(300) }], ['me', { what: 'ticket', note: '', brother: 'b'.repeat(64) }]]);
  });
  it('anything else is refused, in words that say what is missing, and nothing is handed on', async () => {
    for (const [body, says] of [[{ note: '' }, 'Pick a ticket or a course. Nothing was sent.'], [{ what: 'cash', note: '' }, 'Pick a ticket or a course. Nothing was sent.'], [{ what: 'ticket', note: '', brother: '' }, 'Pick a brother first. Nothing was sent.'], [{ what: 'ticket', note: '', brother: 'b'.repeat(65) }, 'Pick a ticket or a course. Nothing was sent.']] as const) expect(await send('ask', body as never)).toMatchObject({ status: 400, data: { message: says } });
    expect(f.ask).not.toHaveBeenCalled();
  });
  it.each([['empty_fund', "There's no money in the fund right now. Nothing was sent."], ['not_allowed', "You can't name him here. Pick a brother from the list. Nothing was sent."], ['already_asked', 'You already have one of these waiting. Nothing new was sent.'], ['too_many', 'You already have three brothers waiting. Nothing was sent.']])('refused because %s: he reads that', async (reason, says) => { f.ask.mockResolvedValue({ ok: false, reason }); expect(await send('ask', { what: 'ticket', note: '' })).toMatchObject({ status: 409, data: { message: says } }); });
  it('taking one back: only by a number that is one', async () => { const id = crypto.randomUUID(); expect(await send('takeBack', { id })).toEqual({ bad: false, message: 'Taken back. The request is deleted.' }); expect(await send('takeBack', { id: 'x' })).toMatchObject({ status: 404 }); expect(f.back.mock.calls).toEqual([['me', id]]); });
  it('sent without JavaScript, a line break is one letter, not two; and he is counted by himself', async () => { await send('ask', { what: 'ticket', note: 'a\r\nb' }); expect(f.ask.mock.calls[0][1].note).toBe('a\nb'); expect(f.many.mock.calls).toEqual([['fund:me', 20, 600_000]]); });
  it('staff, too many at once, or signed out: nothing is handed on, and what he wrote comes back', async () => {
    for (const forBrother of [true, false]) expect(await send('ask', { what: 'ticket', note: 'SYNTH', ...(forBrother ? { brother: 'b' } : {}) }, 'admin')).toMatchObject({ status: 403, data: { bad: true, note: 'SYNTH', forBrother, message: 'The fund is for members.' } }); expect(await send('takeBack', { id: crypto.randomUUID() }, 'admin')).toMatchObject({ status: 403, data: { bad: true } });
    f.many.mockResolvedValue(true); expect(await send('ask', { what: 'ticket', note: 'SYNTH' })).toMatchObject({ status: 429, data: { bad: true, note: 'SYNTH', message: 'That was a lot at once. Try again in a few minutes. Nothing was sent.' } }); expect([f.ask.mock.calls.length, f.back.mock.calls.length]).toEqual([0, 0]);
  });
  it('the store fails, or there is nothing to take back: said as it is', async () => {
    const id = crypto.randomUUID(); f.ask.mockRejectedValue(new Error('SYNTH')); expect(await send('ask', { what: 'ticket', note: 'SYNTH' })).toMatchObject({ status: 503, data: { bad: true, note: 'SYNTH', message: 'MCSA could not save that. Try again.' } });
    f.back.mockResolvedValue(false); expect(await send('takeBack', { id })).toMatchObject({ status: 404, data: { bad: true, message: 'Staff have already decided, or it is already gone.' } }); f.back.mockRejectedValue(new Error('SYNTH')); expect(await send('takeBack', { id })).toMatchObject({ status: 503, data: { bad: true, message: 'MCSA could not do that. The request is still there. Try again.' } });
  });
});
