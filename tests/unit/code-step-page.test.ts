import { beforeEach, describe, expect, it, vi } from 'vitest';

/** The page that takes a professional's 6-digit code: what counts as a code, how many tries, and what each answer says. The sign-in itself is a stand-in. */
const f = vi.hoisted(() => ({ over: vi.fn(), guard: vi.fn(), done: vi.fn(), pending: vi.fn()}));
vi.mock('$lib/server/ratelimit', async (real) => ({ ...(await real<object>()), overLimit: f.over, guardedAttempt: f.guard }));
vi.mock('$lib/server/mfa', async (real) => ({ ...(await real<object>()), completeSignIn: f.done, openPending: f.pending }));
vi.mock('$lib/server/db', async (real) => ({ ...(await real<object>()), storeConfigured: () => true }));
import { NotReadable } from '../../src/lib/server/crypto';
import { actions, load } from '../../src/routes/mfa/+page.server';

let held: string | undefined = 'token';
const cookies = { get: (k: string) => (k === 'mcsa_mfa' ? held : undefined), set: vi.fn(), delete: vi.fn() };
const send = async (code?: string) => { const body = new URLSearchParams(code === undefined ? {} : { code }); try { const r = (await actions.default({ request: new Request('https://mcsa.test/mfa', { method: 'POST', body }), cookies } as never)) as unknown as { status: number; data: { message: string; recover?: boolean } }; return [r.status, r.data.message, r.data.recover]; } catch (e) { return [(e as { status?: number }).status, (e as { location?: string }).location ?? String(e)]; } };
beforeEach(() => { held = 'token'; for (const m of Object.values(f)) m.mockReset(); cookies.delete.mockReset(); cookies.set.mockReset(); f.pending.mockReturnValue({ accountId: 'a1', handle: 'dr' }); f.over.mockResolvedValue(false); f.guard.mockImplementation(async (_k, _m, _w, go) => ({ limited: false, result: await go() })); f.done.mockResolvedValue({ ok: true, sessionId: 's1' }); });

const NOT_A_CODE = [400, 'Enter the 6-digit code from your authenticator app.', undefined], TOO_MANY = [429, 'Too many codes tried. Wait five minutes and sign in again.', undefined];
describe('the code step', () => {
  it.each([[' 123 456 '], ['123456'], ['1 2 3 4 5 6'], ['123  456']])('"%s" is a code: one of six tries in five minutes, and he is in', async (code) => {
    expect(await send(code)).toEqual([303, '/signin/next']); expect(f.done.mock.calls).toEqual([['a1', code.trim()]]);
    expect([f.over.mock.calls, f.guard.mock.calls.map((c) => c.slice(0, 3))]).toEqual([[['mfa:a1', 6]], [['mfa:a1', 6, 300_000]]]);
    expect(cookies.set.mock.calls.filter((c) => c[1] === 's1')).toHaveLength(1); expect(cookies.delete.mock.calls).toEqual([['mcsa_mfa', { path: '/' }]]);
  });
  it.each([[undefined], [''], ['12345'], ['1234567'], ['12345678'], ['12345a'], ['x123456'], ['123456x']])('%s is not: told so, and no try is used up', async (code) => { expect(await send(code)).toEqual(NOT_A_CODE); expect(f.guard).not.toHaveBeenCalled(); });
  it('too many tries, before or while this one is counted', async () => {
    f.over.mockResolvedValueOnce(true); expect(await send('123456')).toEqual(TOO_MANY); expect(f.guard).not.toHaveBeenCalled();
    f.guard.mockResolvedValueOnce({ limited: true }); expect(await send('123456')).toEqual(TOO_MANY); expect(cookies.set).not.toHaveBeenCalled();
  });
  it('a wrong code; a code we could not check; any other fault is not hidden', async () => {
    f.done.mockResolvedValueOnce({ ok: false }); expect(await send('123456')).toEqual([400, 'That code did not match, or it was already used. Wait for the next one and try again.', undefined]);
    f.done.mockRejectedValueOnce(new NotReadable('x' as never)); const [status, words, recover] = await send('123456'); expect([status, recover]).toEqual([503, true]); expect(words).toContain('The fault is on our side'); expect(words).toContain('call another on-call professional');
    f.done.mockRejectedValueOnce(new Error('down')); expect(await send('123456')).toEqual([undefined, 'Error: down']); expect(cookies.set).not.toHaveBeenCalled();
  });
  it('his half-finished sign-in ran out: back to the start, and the page says so', async () => { f.pending.mockReturnValue(null); expect(await send('123456')).toEqual([303, '/signin?again']); expect(f.pending.mock.calls).toEqual([['sign-in', 'token']]); });
  it('he never began one here: the sign-in page, with no word of a second try', async () => { f.pending.mockReturnValue(null); held = undefined; expect(await send('123456')).toEqual([303, '/signin']); await expect(Promise.resolve(load({ cookies, locals: { session: null } } as never))).rejects.toMatchObject({ status: 303, location: '/signin' }); });
});
