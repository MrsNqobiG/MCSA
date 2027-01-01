import { describe, it, expect, beforeEach, vi } from 'vitest';

/** The page where a professional turns alerts on for his phone: who may open it, and exactly what each press answers, also when nothing can be kept (L942). */
const f = vi.hoisted(() => ({ add: vi.fn(), list: vi.fn(), remove: vi.fn(), test: vi.fn(), unreachable: vi.fn(), phone: vi.fn(), save: vi.fn(), sms: vi.fn(), limited: vi.fn(), seal: vi.fn(), log: vi.fn() }));
vi.mock('$lib/server/staff-push', () => ({ addDevice: f.add, devicesOf: f.list, removeDevice: f.remove, testDevice: f.test, unreachable: f.unreachable, pushPublicKey: () => 'PUBLIC' }));
vi.mock('$lib/server/staff-sms', () => ({ phoneState: f.phone, savePhone: f.save, smsOn: f.sms }));
vi.mock('$lib/server/ratelimit', () => ({ limited: f.limited }));
vi.mock('$lib/server/crypto', () => ({ canSeal: f.seal }));
vi.mock('$lib/server/log', () => ({ log: { error: f.log, warn: vi.fn(), info: vi.fn() } }));
const who = (role: string, more = {}) => ({ session: { id: 's', accountId: 'me', handle: 'synthetic_staff', role, expertStatus: 'verified', mfaEnrolled: true, mfaPassed: true, mfaAt: new Date(), ...more } });
const page = () => import('../../src/routes/expert/alerts/+page.server') as unknown as Promise<{ csr: boolean; load: (e: unknown) => Promise<unknown>; actions: Record<string, (e: unknown) => Promise<{ status?: number; data?: unknown }>> }>;
async function press(action: string, fields: Record<string, string>, locals: object = who('expert'), headers: Record<string, string> = { 'user-agent': 'synthetic phone' }) {
  const body = new FormData(); for (const [k, v] of Object.entries(fields)) body.set(k, v);
  const r = await (await page()).actions[action]({ locals, request: new Request('https://mcsa.test/expert/alerts', { method: 'POST', body, headers }) });
  return r.status ? [r.status, r.data] : r;
}
const ID = '00000000-0000-4000-8000-00000000000a';
const NOT_KEPT = [503, { message: 'That could not be saved. The fault is on our side. Tell an admin, and keep the on-call queue open: no alert may reach you.' }];
beforeEach(() => { for (const m of Object.values(f)) m.mockReset(); f.list.mockResolvedValue(['a phone']); f.limited.mockResolvedValue(false); f.seal.mockReturnValue(true); f.unreachable.mockResolvedValue(['someone']); f.phone.mockResolvedValue('kept'); });

describe('opening it', () => {
  const open = async (locals: object) => { const set = vi.fn(); return [await (await page()).load({ locals, setHeaders: set }), set.mock.calls]; };
  it('what a professional and what an admin get; it is never kept, and needs no script', async () => {
    f.sms.mockReturnValue(false);
    expect(await open(who('expert'))).toEqual([{ canKeep: true, key: 'PUBLIC', devices: ['a phone'], back: '/expert', unreachable: null, sms: null }, [[{ 'cache-control': 'no-store' }]]]);
    expect(f.unreachable).not.toHaveBeenCalled();
    f.sms.mockReturnValue(true); f.seal.mockReturnValue(false);
    expect((await open(who('admin')))[0]).toEqual({ canKeep: false, key: 'PUBLIC', devices: ['a phone'], back: '/admin', unreachable: ['someone'], sms: { phone: 'kept' } });
    expect((await page()).csr).toBe(false);
  });
  it.each([['a member', who('member')], ['a moderator', who('moderator')], ['a professional not verified yet', who('expert', { expertStatus: 'pending' })], ['nobody', { session: null }]])('%s may not', async (_w, l) => {
    await expect(open(l)).rejects.toMatchObject({ status: 403 });
    for (const a of ['add', 'remove', 'test', 'phone']) await expect(press(a, {}, l), a).rejects.toMatchObject({ status: 403 });
  });
});

describe('each press', () => {
  it('add: what is passed on, and every answer', async () => {
    f.add.mockResolvedValue('added');
    expect(await press('add', { subscription: '{"a":1}', old: 'before' })).toEqual({ done: 'Added. Now press "Send a test" and check that it shows.' });
    expect(f.add).toHaveBeenCalledWith('me', { subscription: { a: 1 }, old: 'before', userAgent: 'synthetic phone' });
    await press('add', { subscription: 'not json' }, who('expert'), {}); expect(f.add).toHaveBeenLastCalledWith('me', { subscription: null, old: null, userAgent: '' });
    f.add.mockResolvedValue('too_many'); expect(await press('add', {})).toEqual([400, { message: 'You already have five phones here. Remove one first.' }]);
    f.add.mockResolvedValue('bad'); expect(await press('add', {})).toEqual([400, { message: 'This browser cannot be used for alerts. Use Chrome, Firefox or Safari.' }]);
    f.add.mockRejectedValue(new Error('no field key')); expect(await press('add', {})).toEqual(NOT_KEPT); expect(f.log.mock.calls).toEqual([['staff_phone_not_kept', {}]]);
  });
  it('remove: only a real number of a phone is asked about', async () => {
    f.remove.mockResolvedValue(true); expect(await press('remove', { id: ID })).toEqual({ done: 'Removed. That phone gets no more alerts.' }); expect(f.remove).toHaveBeenCalledWith('me', ID);
    const gone = [400, { message: 'That phone is not on your list any more.' }];
    f.remove.mockResolvedValue(false); expect(await press('remove', { id: ID })).toEqual(gone);
    f.remove.mockClear(); for (const fields of [{}, { id: 'x' + ID }, { id: ID + 'x' }, { id: 'g'.repeat(36) }] as Record<string, string>[]) expect(await press('remove', fields)).toEqual(gone); expect(f.remove).not.toHaveBeenCalled();
  });
  it('test: ten in ten minutes, and never "sent" when it was not', async () => {
    expect(await press('test', { id: 'x' })).toEqual([400, { message: 'Bad request.' }]);
    f.test.mockResolvedValue(true);
    expect(await press('test', { id: ID })).toEqual({ done: 'Test sent. It should show on that phone within a minute. Then open this page again: the line under the phone says whether it showed.' });
    expect([f.limited.mock.calls, f.test.mock.calls]).toEqual([[['alert-test:me', 10, 600_000]], [['me', ID]]]);
    f.test.mockResolvedValue(false); expect(await press('test', { id: ID })).toEqual([502, { message: 'The test did not go out. Try again. If it keeps failing, remove this phone and add it again.' }]);
    // our key does not open what the phone gave us: never told to remove it, for it can't be added again
    for (const [lost, id, ours] of [[true, ID, true], [false, ID, false], [true, 'another', false]] as const) { f.list.mockResolvedValue([{ id, lost }]); const r = await press('test', { id: ID }) as [number, { message: string }]; expect([r[0], r[1].message.includes('remove this phone and add it again'), r[1].message === 'The test did not go out. The fault is on our side. Tell an admin. Do not remove this phone.']).toEqual([502, !ours, ours]); }
    f.limited.mockResolvedValue(true); f.test.mockClear(); expect(await press('test', { id: ID })).toEqual([429, { message: 'Too many tests. Wait ten minutes.' }]); expect(f.test).not.toHaveBeenCalled();
  });
  it('phone number: kept, not one of ours, or not kept', async () => {
    f.save.mockResolvedValue(true); expect(await press('phone', { phone: 'n'.repeat(40) })).toEqual({ done: 'Saved.' }); expect(f.save).toHaveBeenCalledWith('me', 'n'.repeat(30));
    expect(await press('phone', { phone: ' ' }), 'taken away: never called saved').toEqual({ done: 'Removed. No SMS goes to you now.' });
    f.save.mockResolvedValue(false); expect(await press('phone', {})).toEqual([400, { message: 'That is not a South African cell number.' }]); expect(f.save).toHaveBeenLastCalledWith('me', '');
    f.save.mockRejectedValue(new Error('no field key')); expect(await press('phone', {})).toEqual(NOT_KEPT);
  });
});
