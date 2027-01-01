import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942 (sixteenth review): with no field key nothing of a goal can be shared. He is told that the fault is ours and that nothing went, never that his connection failed. */
const f = vi.hoisted(() => ({ can: vi.fn(), share: vi.fn(), ask: vi.fn(), notes: vi.fn(), limited: vi.fn() }));
vi.mock('$lib/server/crypto', () => ({ canSeal: f.can }));
vi.mock('$lib/server/grootman', () => ({ shareGoal: f.share, stopSharing: vi.fn() }));
vi.mock('$lib/server/plan-backers', () => ({ askBrother: f.ask, takeBackAsk: vi.fn() }));
vi.mock('$lib/server/ratelimit', () => ({ limited: f.limited }));
vi.mock('$lib/server/contact', () => ({ myNotes: f.notes, deleteNote: vi.fn(), sendNote: vi.fn() }));
const choose = (await import('../../src/routes/better-man/plans/cosign/choose/+page.server')).actions, goals = (await import('../../src/routes/goals/+page.server')).actions, contact = await import('../../src/routes/api/contact/+server');
const session = { accountId: 'a', handle: 'synthetic', role: 'member' }, body = (more: object = {}) => { const d = new FormData(); for (const [k, v] of Object.entries({ title: 'T', step: 'S', days: '1', consented: 'on', ...more })) d.set(k, String(v)); return d; };
const go = (act: unknown, more?: object) => (act as (e: object) => Promise<unknown>)({ locals: { session }, url: new URL('https://mcsa.test/x?plan=1'), request: new Request('https://mcsa.test/x', { method: 'POST', body: body(more) }) });
const brother = { ref: '00000000-0000-4000-8000-0000000000ab', to: 'synth_b' };
beforeEach(() => { for (const m of Object.values(f)) m.mockReset(); f.can.mockReturnValue(true); f.notes.mockResolvedValue([]); f.limited.mockResolvedValue(false); });
describe('sharing a goal while the server has no key', () => {
  it('nothing is tried, and he reads whose fault it is', async () => {
    f.can.mockReturnValue(false);
    for (const r of [await go(choose.share), await go(choose.brother, brother), await go(goals.share)] as { status: number; data: { message: string } }[]) { expect(r.status).toBe(503); expect(r.data.message).toMatch(/^Not (sent|shared)\. Nothing can be shared now\. The fault is on our side, not your signal\./); }
    expect([f.share.mock.calls.length, f.ask.mock.calls.length]).toEqual([0, 0]);
  });
  it('a store that fails half way: nobody can say that nothing was sent', async () => {
    f.share.mockRejectedValue(new Error('SYNTH')); f.ask.mockRejectedValue(new Error('SYNTH'));
    for (const r of [await go(choose.share), await go(choose.brother, brother)] as { status: number; data: { message: string } }[]) { expect([r.status, r.data.message]).toEqual([503, expect.stringMatching(/^We can't tell if that was sent\. The fault is on our side\./)]); expect(r.data.message).not.toMatch(/nothing was sent|connection/i); }
  });
  it('the contact page is told whether a new note can be taken', async () => {
    for (const can of [true, false]) { f.can.mockReturnValue(can); expect(await (await (contact.GET as unknown as (e: object) => Promise<Response>)({ locals: { session } })).json()).toMatchObject({ ok: true, canWrite: can }); }
  });
});
describe('asking somebody to co-sign', () => {
  const act = async (which: unknown, { who = session as object | null, plan = '1', more = {} as object } = {}) => { try { return await (which as (e: object) => Promise<unknown>)({ locals: { session: who }, url: new URL('https://mcsa.test/x?plan=' + plan), request: new Request('https://mcsa.test/x', { method: 'POST', body: body(more) }) }); } catch (e) { return e; } };
  it.each([
    ['signed out', { who: null }, 401, 'Sign in first to ask a brother to co-sign.', 'Sign in first to ask your grootman to co-sign.'],
    ['no such Plan', { plan: 'x' }, 400, 'Pick a brother and tick the box to share. Nothing was sent.', 'That Plan was not found. Nothing was sent.'],
    ['not ticked', { more: { consented: '' } }, 400, 'Pick a brother and tick the box to share. Nothing was sent.', 'Tick the box to share. Nothing was sent.']
  ])('%s: refused in words, and nothing is tried', async (_w, how, status, a, b) => {
    for (const [which, message] of [[choose.brother, a], [choose.share, b]] as const) expect(await act(which, { ...how, more: { ...brother, ...(how as { more?: object }).more } })).toMatchObject({ status, data: { message } }); expect([f.ask.mock.calls.length, f.share.mock.calls.length]).toEqual([0, 0]);
  });
  it('a professional may not ask a brother; too many at once: nothing is sent, twenty in ten minutes for each man', async () => {
    expect(await act(choose.brother, { who: { ...session, role: 'expert' }, more: brother })).toMatchObject({ status: 403, data: { message: 'Co-signing is for members. Nothing was sent.' } });
    f.limited.mockResolvedValue(true); for (const which of [choose.brother, choose.share]) expect(await act(which, { more: brother })).toMatchObject({ status: 429, data: { message: 'That was a lot at once. Nothing was sent. Try again in a few minutes.' } });
    expect(f.limited.mock.calls).toEqual([['cosign-ask:a', 20, 600_000], ['goal-share:a', 20, 600_000]]); expect([f.ask.mock.calls.length, f.share.mock.calls.length]).toEqual([0, 0]);
  });
  it('sent: on to the next page, for that Plan; refused: the reason', async () => {
    f.ask.mockResolvedValue({ ok: true }); f.share.mockResolvedValue({ ok: true }); for (const which of [choose.brother, choose.share]) expect(await act(which, { plan: '7', more: brother })).toMatchObject({ status: 303, location: '/better-man/plans/cosign/sent?plan=7' });
    expect(f.ask.mock.calls[0]).toEqual(['a', expect.objectContaining({ ...brother, title: 'T', step: 'S', days: 1 })]); expect(f.share.mock.calls[0]).toEqual(['a', { title: 'T', step: 'S', daysShowedUp: 1, consented: true }]);
    f.ask.mockResolvedValue({ ok: false, reason: 'already_asked' }); expect(await act(choose.brother, { more: brother })).toMatchObject({ status: 409, data: { message: 'You have already asked someone about this Plan. Nothing more was sent.' } });
    f.share.mockResolvedValue({ ok: false, reason: 'no_grootman' }); expect(await act(choose.share)).toMatchObject({ status: 409, data: { message: "You don't have a grootman yet. Nothing was sent." } });
    f.share.mockResolvedValue({ ok: false, reason: 'bad' }); expect(await act(choose.share)).toMatchObject({ status: 400, data: { message: 'Could not send that. Nothing was sent.' } });
  });
});
