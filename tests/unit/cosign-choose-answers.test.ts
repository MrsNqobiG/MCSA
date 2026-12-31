import { expect, it, vi } from 'vitest';
/** Asking a man to back a Plan, when the store fails: it may have been stored before the answer was lost, so neither form may say "could not". */
const f = vi.hoisted(() => ({ ask: vi.fn(), share: vi.fn() }));
vi.mock('../../src/lib/server/plan-backers', () => ({ askBrother: f.ask, whoCanBack: vi.fn(), myBackers: vi.fn() }));
vi.mock('../../src/lib/server/grootman', () => ({ shareGoal: f.share, myGrootman: vi.fn(), myShares: vi.fn() }));
vi.mock('../../src/lib/server/ratelimit', () => ({ limited: async () => false }));
it.each(['brother', 'share'] as const)('%s: the store fails', async (name) => {
  f.ask.mockRejectedValue(new Error('x')); f.share.mockRejectedValue(new Error('x'));
  const { actions } = await import('../../src/routes/better-man/plans/cosign/choose/+page.server');
  const body = new FormData(); for (const [k, v] of Object.entries({ title: 'T', step: 'S', days: '1', consented: 'on', ref: crypto.randomUUID(), to: 'made_up' })) body.set(k, v);
  const r = await (actions[name] as (e: object) => Promise<unknown>)({ locals: { session: { accountId: 'a', role: 'member' } }, request: new Request('https://x/', { method: 'POST', body }), url: new URL('https://x/?plan=1') });
  expect(f[name === 'share' ? 'share' : 'ask']).toHaveBeenCalledOnce();
  expect(r).toMatchObject({ status: 503, data: { message: "We can't tell if that was sent. The fault is on our side. Your Plan carries on. Try again: he gets it once." } });
});
