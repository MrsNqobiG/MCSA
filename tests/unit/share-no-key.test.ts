import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942 (sixteenth review): with no field key nothing of a goal can be shared. He is told that the fault is ours and that nothing went, never that his connection failed. */
const f = vi.hoisted(() => ({ can: vi.fn(), share: vi.fn(), ask: vi.fn(), notes: vi.fn() }));
vi.mock('$lib/server/crypto', () => ({ canSeal: f.can }));
vi.mock('$lib/server/grootman', () => ({ shareGoal: f.share, stopSharing: vi.fn() }));
vi.mock('$lib/server/plan-backers', () => ({ askBrother: f.ask, takeBackAsk: vi.fn() }));
vi.mock('$lib/server/ratelimit', () => ({ limited: async () => false }));
vi.mock('$lib/server/contact', () => ({ myNotes: f.notes, deleteNote: vi.fn(), sendNote: vi.fn() }));
const choose = (await import('../../src/routes/better-man/plans/cosign/choose/+page.server')).actions, goals = (await import('../../src/routes/goals/+page.server')).actions, contact = await import('../../src/routes/api/contact/+server');
const session = { accountId: 'a', handle: 'synthetic', role: 'member' }, body = (more: object = {}) => { const d = new FormData(); for (const [k, v] of Object.entries({ title: 'T', step: 'S', days: '1', consented: 'on', ...more })) d.set(k, String(v)); return d; };
const go = (act: unknown, more?: object) => (act as (e: object) => Promise<unknown>)({ locals: { session }, url: new URL('https://mcsa.test/x?plan=1'), request: new Request('https://mcsa.test/x', { method: 'POST', body: body(more) }) });
const brother = { ref: '00000000-0000-4000-8000-0000000000ab', to: 'synth_b' };
beforeEach(() => { for (const m of Object.values(f)) m.mockReset(); f.can.mockReturnValue(true); f.notes.mockResolvedValue([]); });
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
