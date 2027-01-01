import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942: the brother's fund desk, as staff use it: what is handed on, what is refused before anything is asked, and the words that come back. Money and somebody's reason hang on them. */
const f = vi.hoisted(() => ({ desk: vi.fn(), money: vi.fn(), decide: vi.fn(), canSeal: vi.fn(), staff: vi.fn(), NotReadable: class extends Error {} }));
vi.mock('$lib/server/crypto', () => ({ canSeal: f.canSeal, NOT_READ: 'SYNTH not read', NotReadable: f.NotReadable }));
vi.mock('$lib/server/authz', () => ({ requireStaff: f.staff }));
vi.mock('$lib/server/brothers-fund', () => ({ fundDesk: f.desk, enterMoney: f.money, decideFund: f.decide }));
const { load, actions } = await import('../../src/routes/admin/fund/+page.server');
const ME = { accountId: 'boss', role: 'admin' }, locals = { session: ME }, ID = crypto.randomUUID(), DOWN = "MCSA didn't answer, so we can't say if that was saved. Trying again from here is safe: the same entry counts once.";
type Answer = { status?: number; data?: Record<string, unknown>; bad?: boolean; message?: string };
const send = async (name: 'money' | 'decide', body: Record<string, string>) => { const form = new FormData(); for (const [k, v] of Object.entries(body)) form.set(k, v); return (actions[name] as unknown as (e: object) => Promise<Answer>)({ locals, request: new Request('https://x/', { method: 'POST', body: form }) }); };
beforeEach(() => { vi.clearAllMocks(); f.staff.mockReturnValue(ME); f.canSeal.mockReturnValue(true); f.desk.mockResolvedValue({ balance: 5, open: [] }); f.money.mockResolvedValue({ ok: true, balance: 700 }); f.decide.mockResolvedValue({ ok: true }); });

describe('who may, and what he sees', () => {
  it.each([true, false])('an admin reads the desk, kept by no cache, with a new number for his entry; the server can seal words: %s', async (can) => {
    f.canSeal.mockReturnValue(can); const setHeaders = vi.fn(), d = await load({ locals, setHeaders } as never) as Record<string, unknown>;
    expect(d).toEqual({ balance: 5, open: [], ref: expect.stringMatching(/^[0-9a-f-]{36}$/), canAnswer: can }); expect(setHeaders.mock.calls).toEqual([[{ 'cache-control': 'no-store' }]]); expect([f.desk.mock.calls, f.staff.mock.calls]).toEqual([[[ME]], [[locals, ['admin'], 'admin role']]]);
  });
  it('anybody else is stopped before anything is read or changed', async () => {
    f.staff.mockImplementation(() => { throw new Error('403'); }); const setHeaders = vi.fn();
    await expect((async () => load({ locals, setHeaders } as never))()).rejects.toThrow('403'); await expect(send('money', { ref: ID, rand: '5' })).rejects.toThrow('403'); await expect(send('decide', { id: ID, outcome: 'funded', rand: '5', answer: 'x' })).rejects.toThrow('403');
    expect(f.staff.mock.calls).toEqual(Array(3).fill([locals, ['admin'], 'admin role'])); expect([f.desk, f.money, f.decide].map((x) => x.mock.calls.length)).toEqual([0, 0, 0]);
  });
});
describe('money in and out', () => {
  it('whole rands, up to a million either way', async () => { for (const rand of ['500', '-500', '1000000', '-1000000']) expect(await send('money', { ref: ID, rand }), rand).toEqual({ bad: false, message: 'Saved. The balance is now R700.' }); expect(f.money.mock.calls).toEqual([500, -500, 1_000_000, -1_000_000].map((n) => ['boss', n, ID])); });
  it('anything else is refused, and nothing is entered', async () => {
    for (const body of [{ ref: ID, rand: '0' }, { ref: ID, rand: '1000001' }, { ref: ID, rand: '-1000001' }, { ref: ID, rand: '2.5' }, { ref: ID, rand: 'x' }, { ref: 'x', rand: '5' }, { rand: '5' }]) expect(await send('money', body as never), JSON.stringify(body)).toMatchObject({ status: 400, data: { bad: true, message: 'Type whole rands, for example 500, or -500 to correct a mistake. Nothing changed.' } });
    expect(f.money).not.toHaveBeenCalled();
  });
  it('the same entry twice, one that goes below zero, or a store that fails: said as it is', async () => {
    f.money.mockResolvedValue({ ok: false, reason: 'already', rand: 500 }); expect(await send('money', { ref: ID, rand: '500' })).toMatchObject({ status: 409, data: { bad: true, message: 'R500 was already saved from this page. Nothing more was added.' } });
    f.money.mockResolvedValue({ ok: false, reason: 'below_zero' }); expect(await send('money', { ref: ID, rand: '-500' })).toMatchObject({ status: 409, data: { bad: true, message: 'That would take the balance below zero. Nothing changed.' } });
    f.money.mockRejectedValue(new Error('SYNTH')); expect(await send('money', { ref: ID, rand: '500' })).toMatchObject({ status: 503, data: { bad: true, message: DOWN } });
  });
});
describe('an answer to one request', () => {
  const yes = { id: ID, outcome: 'funded', rand: '500', answer: ' SYNTH yes ' };
  it('a yes with its cost and words, a no with or without them: handed on trimmed, a line break as one letter', async () => {
    expect(await send('decide', yes)).toEqual({ bad: false, message: 'Saved.' }); await send('decide', { id: ID, outcome: 'declined', answer: 'a\r\nb' }); await send('decide', { id: ID, outcome: 'declined', answer: '' });
    expect(f.decide.mock.calls.map(([who, id, d]) => [who, id, d.outcome, d.rand, d.answer])).toEqual([['boss', ID, 'funded', 500, 'SYNTH yes'], ['boss', ID, 'declined', undefined, 'a\nb'], ['boss', ID, 'declined', undefined, '']]);
  });
  it('300 letters whole; a longer one is cut there, as its box does', async () => { await send('decide', { ...yes, answer: 'n'.repeat(301) }); expect(f.decide.mock.calls[0][2].answer).toBe('n'.repeat(300)); });
  it('a yes with no words or no whole cost, or for no request: refused, with what was typed', async () => {
    for (const o of [{ answer: '  ' }, { rand: '0' }, { rand: '1000001' }, { rand: '1.5' }, { outcome: 'maybe' }]) expect(await send('decide', { ...yes, ...o }), JSON.stringify(o)).toMatchObject({ status: 400, data: { bad: true, id: ID, answer: 'answer' in o ? '' : 'SYNTH yes', message: 'Write what he should know, and the cost in whole rands. Nothing changed.' } });
    expect(await send('decide', {})).toMatchObject({ status: 400, data: { bad: true, id: '', answer: '' } }); expect(f.decide).not.toHaveBeenCalled();
  });
  it('L942: neither the page nor its answer says that no answer at all can be saved: a no without words can', async () => { const { readFileSync } = await import('node:fs'); for (const f of ['+page.server.ts', '+page.svelte']) expect(readFileSync('src/routes/admin/fund/' + f, 'utf8'), f).not.toContain('no answer can be saved'); });
  it.each([['not_enough', 'The fund does not have that much. Nothing changed.'], ['no_key', 'This server has no field key, so no answer with words can be saved now. Nothing changed. The key has to be put back first.'], ['needs_words', 'Write a reason he can read. Nothing changed.'], ['not_found', 'This one was already decided, or he took it back.']])('refused because %s: that is said, and the words come back', async (reason, message) => { f.decide.mockResolvedValue({ ok: false, reason }); expect(await send('decide', yes)).toMatchObject({ status: 409, data: { bad: true, id: ID, answer: 'SYNTH yes', message } }); });
  it('his words did not open, or the store fails: two different answers, and the words come back', async () => {
    f.decide.mockRejectedValue(new f.NotReadable()); expect(await send('decide', yes)).toMatchObject({ status: 409, data: { bad: true, id: ID, answer: 'SYNTH yes', message: 'SYNTH not read' } });
    f.decide.mockRejectedValue(new Error('SYNTH')); expect(await send('decide', yes)).toMatchObject({ status: 503, data: { bad: true, id: ID, answer: 'SYNTH yes', message: DOWN } });
  });
});
