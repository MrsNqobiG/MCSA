import { describe, it, expect, vi, beforeEach } from 'vitest';

/** L942: what the page servers answer when stored words do not open, or when the store itself fails. The stores are stand-ins. */
vi.mock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(48), ORIGIN: 'https://mcsa.test', CLINICAL_FIELD_KEY: 'a'.repeat(64) } }));
const m = vi.hoisted(() => ({ tellLost: vi.fn(), contactDesk: vi.fn(), answerNote: vi.fn(), decide: vi.fn(), cosign: vi.fn(), tweak: vi.fn(), men: vi.fn(), shares: vi.fn(), groot: vi.fn(), backers: vi.fn(), asks: vi.fn(), brothers: vi.fn(), passkey: vi.fn(), totp: vi.fn(), canSeal: vi.fn() }));
vi.mock('$lib/server/crypto', async (real) => ({ ...(await real<object>()), canSeal: m.canSeal }));
vi.mock('$lib/server/contact', () => ({ tellLost: m.tellLost, contactDesk: m.contactDesk, answerNote: m.answerNote }));
vi.mock('$lib/server/experts', async (real) => ({ ...(await real<object>()), decideVerification: m.decide }));
vi.mock('$lib/server/grootman', async (real) => ({ ...(await real<object>()), coSign: m.cosign, suggestTweak: m.tweak, menteeShares: m.men, mySharedGoals: m.shares, myGrootman: m.groot }));
vi.mock('$lib/server/plan-backers', async (real) => ({ ...(await real<object>()), myBackers: m.backers, askedOfMe: m.asks, whoCanBack: m.brothers }));
vi.mock('$lib/server/passkeys', async (real) => ({ ...(await real<object>()), hasPasskey: m.passkey }));
vi.mock('$lib/server/mfa', async (real) => ({ ...(await real<object>()), hasTotp: m.totp }));
const { NotReadable } = await import('../../src/lib/server/crypto');
const id = '00000000-0000-4000-8000-000000000001';
const staff = (role: string) => ({ session: { accountId: id, handle: 'synthetic', role, staff: true, mfaEnrolled: true, mfaVerified: true, mfaAt: new Date() } });
const post = (body: Record<string, string>) => new Request('https://mcsa.test/x', { method: 'POST', body: new URLSearchParams(body) });
type Out = { status?: number; data?: { message: string }; message?: string };
beforeEach(() => { vi.resetAllMocks(); m.canSeal.mockReturnValue(true); });

describe('a man whose note is lost: staff tell him', () => {
  const tell = async (noteId: string) => (await import('../../src/routes/admin/contact/+page.server')).actions.tell({ locals: staff('admin'), request: post({ id: noteId }) } as never) as Promise<Out>;
  it('told; told already; the store failed; and a form that is not ours reaches nothing', async () => {
    m.tellLost.mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('down'));
    expect(await tell(id)).toMatchObject({ bad: false, message: expect.stringContaining('He is told') });
    expect(await tell(id)).toMatchObject({ status: 409, data: { message: expect.stringContaining('Nothing was sent') } });
    expect(await tell(id)).toMatchObject({ status: 503, data: { message: 'MCSA could not do that. Try again.' } });
    expect(await tell('x')).toMatchObject({ status: 400 });
    expect(m.tellLost.mock.calls).toEqual([[id, id], [id, id], [id, id]]);
  });
  it('a server with no key sees every note as lost: nobody is told, and the page offers nothing', async () => {
    m.canSeal.mockReturnValue(false); m.contactDesk.mockResolvedValue({ notes: [], lost: [] });
    expect(await tell(id)).toEqual({ status: 503, data: { bad: true, id: '', answer: '', message: expect.stringContaining('no field key') } }); expect(m.tellLost).not.toHaveBeenCalled();
    expect(await load('../../src/routes/admin/contact/+page.server.ts', { locals: staff('admin') })).toMatchObject({ canTell: false });
  });
  it('only an admin', async () => {
    const { actions } = await import('../../src/routes/admin/contact/+page.server');
    await expect((async () => actions.tell({ locals: staff('member'), request: post({ id }) } as never))()).rejects.toMatchObject({ status: 403 });
    expect(m.tellLost).not.toHaveBeenCalled();
  });
});

describe('a registration number that does not open', () => {
  it('cannot be verified, and the page says whose fault it is', async () => {
    const { actions } = await import('../../src/routes/verify/+page.server');
    const decide = () => actions.decide({ locals: staff('admin'), request: post({ accountId: id, decision: 'verified', note: 'n' }) } as never) as Promise<Out>;
    m.decide.mockResolvedValueOnce({ ok: false, reason: 'unreadable' }).mockResolvedValueOnce({ ok: false, reason: 'not_expert' }).mockResolvedValueOnce({ ok: true });
    expect(await decide()).toMatchObject({ status: 409, data: { message: expect.stringContaining('Not verified: his registration number cannot be opened') } });
    expect(await decide()).toMatchObject({ status: 400 });
    expect(await decide()).toEqual({ decided: 'verified' });
  });
});

const { NOT_READ } = await import('../../src/lib/server/crypto');
const LIST = '../../src/routes/grootman/[id]/+page.server.ts', ONE = '../../src/routes/grootman/[id]/cosign/[shareId]/+page.server.ts';
describe('a grootman answers a goal: each answer in words; a fault of another kind is not hidden behind them', () => {
  it.each([
    [LIST, 'cosign', m.cosign, [id, id], 'Co-signed.', "That goal was already co-signed, or it is not one of your men's.", 'That goal is no longer there.'],
    [LIST, 'tweak', m.tweak, [id, id, 'SYNTH'], 'Your suggestion is saved. He decides.', "That goal is not one of your men's.", 'Write one line to suggest.'],
    [ONE, 'cosign', m.cosign, [id, id], 'Co-signed. He will see it.', "That Plan was already co-signed, or it is not one of your men's.", 'That Plan is no longer there.'],
    [ONE, 'tweak', m.tweak, [id, id, 'SYNTH'], 'Your suggestion is saved. He decides.', "That Plan is not one of your men's.", 'That Plan is no longer there.']
  ] as const)('%s %s', async (path, name, fn, given, yes, no, bad) => {
    const { actions } = (await import(/* @vite-ignore */ path)) as { actions: Record<string, (e: unknown) => Promise<Out>> };
    const act = (o: { shareId?: string; line?: string; out?: boolean } = {}) => actions[name]({ locals: o.out ? { session: null } : staff('member'), params: { id, shareId: o.shareId ?? id }, request: post({ shareId: o.shareId ?? id, line: o.line ?? 'SYNTH' }) });
    fn.mockResolvedValueOnce(true); expect(await act()).toEqual({ message: yes }); expect(fn).toHaveBeenLastCalledWith(...given);
    fn.mockResolvedValueOnce(false); expect(await act()).toMatchObject({ status: 400, data: { message: no } });
    fn.mockRejectedValueOnce(new NotReadable()); expect(await act()).toMatchObject({ status: 409, data: { message: NOT_READ, ...(name === 'tweak' ? { line: 'SYNTH' } : {}) } });
    fn.mockRejectedValueOnce(new Error('down')); await expect(act()).rejects.toThrow('down');
    fn.mockClear();
    for (const shareId of ['x', `${id}x`, `x${id}`]) expect(await act({ shareId })).toMatchObject({ status: 400, data: { message: bad } });
    if (name === 'tweak') for (const line of ['', 'x'.repeat(301)]) expect(await act({ line })).toMatchObject({ status: 400, data: { message: expect.stringContaining('Write one line to suggest') } });
    await expect(act({ out: true })).rejects.toMatchObject({ status: 303, location: '/signin' });
    expect(fn).not.toHaveBeenCalled();
  });
  it('the pages: his men only, nothing kept by the browser', async () => {
    const share = { shareId: id, title: 'T', titleLost: false, createdAt: day }, headers = vi.fn(), at = (o: object = {}) => ({ params: { id, shareId: id }, setHeaders: headers, ...o });
    m.men.mockResolvedValue({ handle: 'h', shares: [share] });
    expect(await load(LIST, at())).toEqual({ handle: 'h', shares: [{ ...share, since: null }] });
    expect(await load(ONE, at())).toEqual({ handle: 'h', share, since: null });
    expect(headers.mock.calls).toEqual([[{ 'cache-control': 'no-store' }], [{ 'cache-control': 'no-store' }]]);
    expect(m.men.mock.calls).toEqual([[id, id], [id, id]]);
    const lost = { ...share, titleLost: true }, since = expect.stringMatching(/20.*10:00/); m.men.mockResolvedValueOnce({ handle: 'h', shares: [lost] }).mockResolvedValueOnce({ handle: 'h', shares: [lost] });
    expect([await load(LIST, at()), await load(ONE, at())], 'a goal whose name is lost carries its day').toEqual([{ handle: 'h', shares: [{ ...lost, since }] }, { handle: 'h', share: lost, since }]);
    await expect(load(ONE, at({ params: { id, shareId: id.replace('1', '2') } }))).rejects.toMatchObject({ status: 404, body: { message: 'That Plan is no longer shared' } });
    m.men.mockClear().mockResolvedValue(null);
    for (const path of [LIST, ONE]) {
      await expect(load(path, at())).rejects.toMatchObject({ status: 404, body: { message: 'Not one of your men' } });
      await expect(load(path, at({ locals: { session: null } }))).rejects.toMatchObject({ location: '/signin' });
      for (const bad of ['x', `${id}x`, `x${id}`]) await expect(load(path, at({ params: { id: bad, shareId: id } }))).rejects.toMatchObject({ status: 404, body: { message: 'Not one of your men' } });
    }
    await expect(load(ONE, at({ params: { id, shareId: `${id}x` } }))).rejects.toMatchObject({ status: 404 });
    expect(m.men).toHaveBeenCalledTimes(2);
  });
});

type Load = (e: unknown) => Promise<unknown>;
const load = async (path: string, over: object = {}) => { const mod = (await import(/* @vite-ignore */ path)) as { load: Load }; return (async () => mod.load({ locals: staff('member'), setHeaders: () => {}, cookies: { get: () => undefined }, ...over }))(); };
const day = new Date('2026-12-20T08:00:00Z').toISOString();
const shared = { shareId: 's1', title: 'T', titleLost: false, createdAt: day, step: 'never sent to the page', cosignedAt: null, tweak: null, tweakLost: false };
const backed = { shareId: 's2', ref: 'r', title: 'B', titleLost: false, createdAt: day, by: 'brother', seen: true, cosignedAt: null, declined: false, tweak: null, tweakLost: true };

const { createdAt: _day, ...backedSeen } = backed;

describe('what the Plans pages are given', () => {
  beforeEach(() => { m.shares.mockResolvedValue([shared, { ...shared, shareId: 's3', titleLost: true, tweakLost: true }]); m.backers.mockResolvedValue([backed]); m.groot.mockResolvedValue({ handle: 'his_grootman' }); m.asks.mockResolvedValue([]); m.brothers.mockResolvedValue(['x']); });
  it('every copy, and which words of it are lost', async () => {
    const path = '../../src/routes/better-man/plans/+layout.server.ts';
    const his = { shareId: 's1', title: 'T', titleLost: false, cosignedAt: null, tweak: null, tweakLost: false, brother: false, by: 'his_grootman', seen: false, declined: false };
    expect(await load(path)).toEqual({ signedIn: true, grootman: 'his_grootman', brothers: ['x'], sharesFailed: false, shares: [his, { ...his, shareId: 's3', titleLost: true, tweakLost: true }, { ...backedSeen, brother: true }] });
    m.groot.mockResolvedValue(null); expect(((await load(path)) as { shares: { by: string | null }[] }).shares.map((s) => s.by)).toEqual([null, null, 'brother']);
    m.shares.mockRejectedValue(new Error('down')); expect(await load(path)).toEqual({ signedIn: true, grootman: null, brothers: [], shares: [], sharesFailed: true });
  });
  it('Plans to back: the day is given only for a copy whose title is lost, and nothing of the step', async () => {
    m.asks.mockResolvedValue([{ id: 'a', handle: 'h', title: 'A', answer: null, step: 'no', titleLost: false, at: backed.createdAt }, { id: 'b', handle: 'h', title: 'T', answer: null, step: 'no', titleLost: true, at: backed.createdAt }]); m.backers.mockResolvedValue([backed, { ...backed, shareId: 's4', titleLost: true }]);
    const path = '../../src/routes/cosign/+page.server.ts', got = (await load(path)) as { mine: { since: string | null }[] };
    expect(got).toEqual({ failed: false, asks: [{ id: 'a', handle: 'h', title: 'A', answer: null, since: null }, { id: 'b', handle: 'h', title: 'T', answer: null, since: expect.stringMatching(/20.*10:00/) }], mine: [{ shareId: 's2', title: 'B', by: 'brother', since: null }, { shareId: 's4', title: 'B', by: 'brother', since: expect.stringMatching(/20.*10:00/) }, { shareId: 's1', title: 'T', by: 'his_grootman', since: null }, { shareId: 's3', title: 'T', by: 'his_grootman', since: expect.stringMatching(/20.*10:00/) }] });
    m.groot.mockResolvedValue(null); expect(((await load(path)) as { mine: { by: string | null }[] }).mine.map((x) => x.by)).toEqual(['brother', 'brother', null, null]);
    m.asks.mockRejectedValue(new Error('down')); expect(await load(path)).toEqual({ failed: true, asks: [], mine: [] });
  });
});

describe('the second step of sign-in', () => {
  const path = '../../src/routes/mfa/+page.server.ts';
  it('signed in already: home, or the wall while he waits to be verified; else his handle and what he can use', async () => {
    await expect(load(path)).rejects.toMatchObject({ status: 303, location: '/' });
    await expect(load(path, { locals: { session: { ...staff('expert').session, expertStatus: 'pending' } } })).rejects.toMatchObject({ location: '/?screen=pro3' });
    const { sealPending } = await import('../../src/lib/server/mfa'), token = sealPending('sign-in', { accountId: id, handle: 'synthetic' });
    m.passkey.mockResolvedValue(true); m.totp.mockResolvedValue(false);
    expect(await load(path, { locals: { session: null }, cookies: { get: (k: string) => (k === 'mcsa_mfa' ? token : undefined) } })).toEqual({ handle: 'synthetic', passkey: true, code: false });
  });
});

describe('the desk of notes to the team', () => {
  const path = '../../src/routes/admin/contact/+page.server.ts';
  it('gives each note its day in words, is never kept by the browser, and hides nothing', async () => {
    m.contactDesk.mockResolvedValue({ notes: [{ id: 'n', at: day, words: 'SYNTH' }], lost: [{ id: 'l', at: day, told: true }] });
    const headers = vi.fn(), when = expect.stringMatching(/20.*10:00/);
    expect(await load(path, { locals: staff('admin'), setHeaders: headers })).toEqual({ notes: [{ id: 'n', at: day, words: 'SYNTH', when }], lost: [{ id: 'l', at: day, told: true, when }], canTell: true });
    expect(headers).toHaveBeenCalledWith({ 'cache-control': 'no-store' });
  });
  it('a refusal says so as a refusal, and clears no other answer', async () => {
    const { actions } = await import('../../src/routes/admin/contact/+page.server'), none = { bad: true, id: '', answer: '' };
    const tell = async (n: string) => ((await actions.tell({ locals: staff('admin'), request: post({ id: n }) } as never)) as Out).data;
    m.tellLost.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('down'));
    expect([await tell(id), await tell(id), await tell('x')]).toEqual([expect.objectContaining(none), expect.objectContaining(none), { ...none, message: 'Nothing was sent. Load this page again.' }]);
    const answer = (a: string, n = id) => actions.answer({ locals: staff('admin'), request: post({ id: n, answer: a }) } as never) as Promise<Out>;
    m.answerNote.mockResolvedValue(true);
    expect((await answer('   ')).status).toBe(400); expect((await answer('x', 'y')).status).toBe(400); expect(m.answerNote).not.toHaveBeenCalled();
    expect(await answer('  ' + 'a'.repeat(998))).toMatchObject({ bad: false }); expect(m.answerNote).toHaveBeenLastCalledWith(id, id, 'a'.repeat(998));
  });
});
