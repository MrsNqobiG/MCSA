import { beforeEach, describe, expect, it, vi } from 'vitest';
/** Asking a man to back a Plan, when the store fails: it may have been stored before the answer was lost, so neither form may say "could not". */
const f = vi.hoisted(() => ({ ask: vi.fn(), share: vi.fn(), many: vi.fn(async () => false) }));
vi.mock('../../src/lib/server/plan-backers', () => ({ askBrother: f.ask, whoCanBack: vi.fn(), myBackers: vi.fn() }));
vi.mock('../../src/lib/server/grootman', () => ({ shareGoal: f.share, myGrootman: vi.fn(), myShares: vi.fn() }));
vi.mock('../../src/lib/server/ratelimit', () => ({ limited: f.many }));
it.each(['brother', 'share'] as const)('%s: the store fails', async (name) => {
  f.ask.mockRejectedValue(new Error('x')); f.share.mockRejectedValue(new Error('x'));
  const { actions } = await import('../../src/routes/better-man/plans/cosign/choose/+page.server');
  const body = new FormData(); for (const [k, v] of Object.entries({ title: 'T', step: 'S', days: '1', consented: 'on', ref: crypto.randomUUID(), to: 'made_up' })) body.set(k, v);
  const r = await (actions[name] as (e: object) => Promise<unknown>)({ locals: { session: { accountId: 'a', role: 'member' } }, request: new Request('https://x/', { method: 'POST', body }), url: new URL('https://x/?plan=1') });
  expect(f[name === 'share' ? 'share' : 'ask']).toHaveBeenCalledOnce();
  expect(r).toMatchObject({ status: 503, data: { message: "We can't tell if that was sent. The fault is on our side. Your Plan carries on. Try again: he gets it once." } });
});

/** Everything else the two forms can answer: each refusal says that nothing was sent, and then nothing was. */
const post = async (name: 'brother' | 'share', o: { body?: Record<string, string>; plan?: string; locals?: object } = {}) => {
  const { actions } = await import('../../src/routes/better-man/plans/cosign/choose/+page.server'), form = new FormData(); for (const [k, v] of Object.entries({ title: 'T', step: 'S', days: '3', consented: 'on', ref: REF, to: ' made_up ', ...o.body })) if (v !== '-') form.set(k, v);
  return (actions[name] as (e: object) => Promise<unknown>)({ locals: o.locals ?? { session: { accountId: 'a', role: 'member' } }, request: new Request('https://x/', { method: 'POST', body: form }), url: new URL('https://x/' + (o.plan ?? '?plan=7')) });
};
const REF = crypto.randomUUID(), sent = { status: 303, location: '/better-man/plans/cosign/sent?plan=7' }, says = (status: number, message: string) => ({ status, data: { message } }), LOT = 'That was a lot at once. Nothing was sent. Try again in a few minutes.';
describe('what each form hands on, and what it says', () => {
  beforeEach(() => { f.ask.mockReset(); f.share.mockReset(); f.many.mockReset().mockResolvedValue(false); });
  it('sent: what he wrote and his yes are handed on, and he lands on the page that says so', async () => {
    f.ask.mockResolvedValue({ ok: true }); f.share.mockResolvedValue({ ok: true }); await expect(post('brother')).rejects.toMatchObject(sent); await expect(post('share')).rejects.toMatchObject(sent);
    expect(f.ask.mock.calls).toEqual([['a', { title: 'T', step: 'S', days: 3, consented: 'on', ref: REF, to: 'made_up' }]]); expect(f.share.mock.calls).toEqual([['a', { title: 'T', step: 'S', daysShowedUp: 3, consented: true }]]);
    expect(f.many.mock.calls).toEqual([['cosign-ask:a', 20, 600_000], ['goal-share:a', 20, 600_000]]);
  });
  it.each([['empty', 'That Plan has no name or step. Nothing was sent.'], ['not_allowed', "You can't ask him right now. Nothing was sent. Pick someone else."], ['already_asked', 'You have already asked someone about this Plan. Nothing more was sent.'], ['passed', 'He passed on this Plan. Nothing was sent. Pick someone else.'], ['too_many', 'You have ten requests waiting. Take one back under Plans to back first. Nothing was sent.']])('a brother, refused because %s', async (reason, line) => { f.ask.mockResolvedValue({ ok: false, reason }); expect(await post('brother')).toMatchObject(says(409, line)); });
  it('a grootman: he has none, or another reason', async () => { f.share.mockResolvedValueOnce({ ok: false, reason: 'no_grootman' }).mockResolvedValueOnce({ ok: false, reason: 'x' }); expect(await post('share')).toMatchObject(says(409, "You don't have a grootman yet. Nothing was sent.")); expect(await post('share')).toMatchObject(says(400, 'Could not send that. Nothing was sent.')); });
  it('no Plan, no box ticked, no brother, a day count that is none, too much text: refused, and nothing handed on', async () => {
    const b = says(400, 'Pick a brother and tick the box to share. Nothing was sent.'), s = says(400, 'Tick the box to share. Nothing was sent.'); expect(await post('brother', { plan: '' })).toMatchObject(b); expect(await post('share', { plan: '' })).toMatchObject(says(400, 'That Plan was not found. Nothing was sent.'));
    for (const body of [{ consented: '-' }, { consented: 'yes' }, { title: '' }, { title: 'x'.repeat(301) }, { step: '' }, { step: 'x'.repeat(5000) }, { days: '-1' }, { days: '1.5' }] as Record<string, string>[]) { expect(await post('brother', { body })).toMatchObject(b); expect(await post('share', { body })).toMatchObject(s); }
    for (const body of [{ ref: 'x' }, { to: 'ab' }, { to: 'x'.repeat(25) }] as Record<string, string>[]) expect(await post('brother', { body })).toMatchObject(b); expect([f.ask.mock.calls.length, f.share.mock.calls.length]).toEqual([0, 0]);
  });
  it('signed out, not a member, not known, or a lot at once: said, and nothing handed on', async () => {
    expect(await post('brother', { locals: {} })).toMatchObject(says(401, 'Sign in first to ask a brother to co-sign.')); expect(await post('share', { locals: {} })).toMatchObject(says(401, 'Sign in first to ask your grootman to co-sign.')); expect(await post('brother', { locals: { session: { accountId: 'a', role: 'expert' } } })).toMatchObject(says(403, 'Co-signing is for members. Nothing was sent.'));
    for (const name of ['brother', 'share'] as const) { expect(await post(name, { locals: { sessionUnknown: true } })).toMatchObject(says(503, 'Not sent. Please try again.')); f.many.mockResolvedValueOnce(true); expect(await post(name)).toMatchObject(says(429, LOT)); } expect([f.ask.mock.calls.length, f.share.mock.calls.length]).toEqual([0, 0]);
  });
});
