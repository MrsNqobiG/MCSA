import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942: the fund page always says whether he can write a new request now, so he is never told to take one back and ask again when he can't. */
const f = vi.hoisted(() => ({ canSeal: vi.fn(), money: vi.fn(), mine: vi.fn(), names: vi.fn() }));
vi.mock('$lib/server/crypto', () => ({ canSeal: f.canSeal }));
vi.mock('$lib/server/ratelimit', () => ({ limited: vi.fn() }));
vi.mock('$lib/server/brothers-fund', () => ({ askFund: vi.fn(), takeBackFund: vi.fn(), fundHasMoney: f.money, myFund: f.mine, whoCanIName: f.names }));
const { load } = await import('../../src/routes/better-man/brothers-fund/+page.server');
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
