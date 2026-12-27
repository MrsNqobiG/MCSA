import { describe, it, expect, vi } from 'vitest';

/** L942: a verifier who gets no number is told which of the reasons it is, and the page answers with the right status for it. */
const ex = vi.hoisted(() => ({ reason: '' }));
vi.mock('../../src/lib/server/experts', async (real) => ({ ...(await real<object>()), revealRegistration: async () => ({ ok: false, reason: ex.reason }) }));
const mfa = vi.hoisted(() => ({ throws: null as Error | null }));
vi.mock('../../src/lib/server/mfa', async (real) => ({ ...(await real<object>()), openPending: () => ({ accountId: '00000000-0000-4000-8000-000000000001', handle: 'x' }), completeSignIn: async () => { throw mfa.throws; } }));
vi.mock('../../src/lib/server/ratelimit', async (real) => ({ ...(await real<object>()), overLimit: async () => false, guardedAttempt: async (_k: string, _m: number, _w: number, f: () => Promise<unknown>) => ({ limited: false, result: await f() }) }));
vi.mock('../../src/lib/server/db', async (real) => ({ ...(await real<object>()), storeConfigured: () => true }));

describe('what a page says when words can not be opened', () => {
  it.each([
    ['forbidden', 403, 'Only verification staff'], ['reason_required', 400, 'with a reason first'], ['not_found', 404, 'no longer waiting for review'], ['held', 403, 'held for review'],
    ['lockdown', 403, 'a security lockdown'], ['unavailable', 503, 'cannot be shown right now'], ['unreadable', 503, 'This number cannot be opened. The fault is on our side']
  ])('the verification page, %s', async (reason, status, words) => {
    ex.reason = reason;
    const { actions } = await import('../../src/routes/verify/+page.server'), body = new FormData();
    body.set('accountId', '00000000-0000-4000-8000-000000000002'); body.set('why', 'synthetic');
    const r = await (actions.reveal as unknown as (x: unknown) => Promise<{ status: number; data: { message: string } }>)({ request: new Request('http://x/verify', { method: 'POST', body }), locals: { session: { id: 's', accountId: '00000000-0000-4000-8000-000000000003', handle: 'm', role: 'moderator', expertStatus: null, mfaEnrolled: true } } });
    expect([r.status, r.data.message]).toEqual([status, expect.stringContaining(words)]);
  });
  it('the sign-in code page: only a second factor that does not open is called that; any other fault stays a fault', async () => {
    const { actions } = await import('../../src/routes/mfa/+page.server'), { NotReadable } = await import('../../src/lib/server/crypto');
    const go = () => { const body = new FormData(); body.set('code', '123456'); return (actions.default as unknown as (x: unknown) => Promise<{ status: number }>)({ request: new Request('http://x/mfa', { method: 'POST', body }), cookies: { get: () => 't', set: () => {}, delete: () => {} } }); };
    mfa.throws = new NotReadable(); expect((await go()).status).toBe(503);
    mfa.throws = new Error('synthetic database fault'); await expect(go()).rejects.toThrow('synthetic database fault');
  });
});
