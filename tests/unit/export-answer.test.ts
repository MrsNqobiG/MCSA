import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';

/** "Download your data" (s23): who gets it, how often, and what goes with the file. L942: how much of it could not be opened. */
const f = vi.hoisted(() => ({ file: vi.fn(), limited: vi.fn(), refuse: vi.fn() }));
vi.mock('$lib/server/rights', () => ({ exportData: f.file }));
vi.mock('$lib/server/ratelimit', () => ({ limited: f.limited }));
vi.mock('$lib/server/confirm', () => ({ refuseUnlessHim: f.refuse }));
const man = { session: { accountId: 'me', handle: 'synthetic_man', role: 'member' } };
const ask = async (body: string, locals: object = man) => (await import('../../src/routes/api/me/export/+server')).POST({ locals, request: new Request('https://mcsa.test/api/me/export', { method: 'POST', body }) } as never) as Promise<Response>;
beforeEach(() => { f.file.mockReset().mockResolvedValue({ entriesWeCouldNotOpen: 2, entriesLostForGood: 1, handle: 'synthetic_man' }); f.limited.mockReset().mockResolvedValue(false); f.refuse.mockReset().mockResolvedValue(null); });

afterEach(() => { vi.useRealTimers(); });

describe('his own file', () => {
  it('signed in, and it is him: the whole file, never kept, with how many entries could not be opened', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-28T23:59:59.999Z') });
    const r = await ask('{"passphrase":"words"}');
    expect([r.status, f.refuse.mock.calls, f.limited.mock.calls, f.file.mock.calls]).toEqual([200, [[man.session, 'words']], [['export:me', 5, 3_600_000]], [['me']]]);
    expect(await r.text()).toBe(JSON.stringify({ entriesWeCouldNotOpen: 2, entriesLostForGood: 1, handle: 'synthetic_man' }, null, 2));
    expect(Object.fromEntries(r.headers)).toEqual({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-mcsa-not-opened': '2', 'x-mcsa-lost-for-good': '1', 'content-disposition': `attachment; filename="mcsa-my-data-2026-12-28.json"` });
  });
  it('signed out, not him, or asked too often: no file is made', async () => {
    const out = await ask('{}', { session: null }); expect([out.status, await out.json()]).toEqual([401, { ok: false, reason: 'signed_out' }]);
    f.refuse.mockResolvedValue(new Response('no', { status: 403 })); expect((await ask('not json')).status).toBe(403); expect(f.refuse).toHaveBeenLastCalledWith(man.session, undefined);
    f.refuse.mockResolvedValue(null); f.limited.mockResolvedValue(true);
    const often = await ask('{}'); expect([often.status, await often.json()]).toEqual([429, { ok: false, reason: 'rate_limited', helpUrl: '/help' }]);
    expect(f.file).not.toHaveBeenCalled();
  });
});
