import { beforeEach, expect, it, vi } from 'vitest';
/** Whose is this "I'm not safe" request? Every way it can end, and what is written down or left alone on the way. The same on the real database: tests/tier1/crisis-ask-now.test.ts. */
const f = vi.hoisted(() => ({ has: vi.fn(), once: vi.fn(), since: vi.fn() }));
vi.mock('../../src/lib/server/identity', () => ({ hasConsent: f.has, recordOnceConsent: f.once, saidNoSince: f.since }));
const { ticketIdentity } = await import('../../src/lib/server/crisis-consent');
const ask = (o: object = {}) => ticketIdentity({ accountId: 'him', consented: false, askedNow: false, ref: 'r1', ...o }), AT = new Date('2026-12-31T08:00:00Z');
const NOBODY = { ok: true, raisedBy: null }, HIS = { ok: true, raisedBy: 'him' }, no = (reason: string) => ({ ok: false, reason });
beforeEach(() => { vi.resetAllMocks(); f.has.mockResolvedValue(false); f.since.mockResolvedValue(false); });

it('nobody signed in: without a name; one that was to go as his is not turned into that by itself', async () => { expect(await ask({ accountId: null })).toEqual(NOBODY); for (const o of [{ consented: true }, { askedNow: true }]) expect(await ask({ accountId: null, ...o })).toEqual(no('signed_out')); expect(f.has).not.toHaveBeenCalled(); });
it('his switch is on: his, and no yes for once is written where he was not asked, or the request has no number', async () => { f.has.mockResolvedValue(true); for (const o of [{}, { consented: true }, { askedNow: true, ref: null }]) expect(await ask(o)).toEqual(HIS); expect(f.has.mock.calls[0]).toEqual(['him', 'crisis_features']); expect(f.once).not.toHaveBeenCalled(); });
it('his switch still reads as on here, and he said Yes when asked: that Yes is written down as well. It can\'t be, or takes too long: his request goes all the same, and that is counted', async () => {
  const { snapshotAndReset } = await import('../../src/lib/server/metrics'); f.has.mockResolvedValue(true); snapshotAndReset(); const yes = { askedNow: true, consented: true, askedAt: AT, wordingVersion: 'v1' };
  expect(await ask(yes)).toEqual(HIS); expect(f.once.mock.calls).toEqual([['him', 'crisis_request_once', 'r1', AT, false, 'v1']]); expect(snapshotAndReset().failOpen.yes_not_noted).toBe(0);
  f.once.mockRejectedValueOnce(new Error('x')); expect(await ask(yes)).toEqual(HIS); expect(snapshotAndReset().failOpen.yes_not_noted).toBe(1); f.once.mockImplementationOnce(() => { throw new Error('x'); }); expect(await ask(yes)).toEqual(HIS); expect(snapshotAndReset().failOpen.yes_not_noted).toBe(1);
  vi.useFakeTimers(); try { let is: unknown = 'waiting'; f.once.mockReturnValueOnce(new Promise(() => {})); void ask(yes).then((r) => { is = r; }); await vi.advanceTimersByTimeAsync(999); expect(is).toBe('waiting'); await vi.advanceTimersByTimeAsync(1); expect(is).toEqual(HIS); expect(vi.getTimerCount()).toBe(0); } finally { vi.useRealTimers(); }
});
it('his switch is off: a request that counted on it asks him; one that says nothing goes without his name', async () => { expect(await ask({ consented: true })).toEqual(no('consent_required')); expect(await ask()).toEqual(NOBODY); expect(f.once).not.toHaveBeenCalled(); });
it('a no is still on its way from his phone: he is asked, whatever the switch says; help without his name is never held back', async () => { f.has.mockResolvedValue(true); for (const o of [{ consented: true }, { askedNow: true }]) expect(await ask({ saidNo: true, ...o })).toEqual(no('consent_required')); f.has.mockResolvedValue(false); expect(await ask({ saidNo: true })).toEqual(NOBODY); });
it('his Yes in the moment: written down first, with its time, and then it is his', async () => {
  f.once.mockImplementation(async () => { expect(f.since.mock.calls).toEqual([['him', 'crisis_features', AT]]); }); expect(await ask({ askedNow: true, askedAt: AT, wordingVersion: 'v1' })).toEqual(HIS); expect(f.once.mock.calls).toEqual([['him', 'crisis_request_once', 'r1', AT, false, 'v1']]);
});
it('a Yes whose time nobody can say: it counts for this one, is written down as that, and no older no is looked for', async () => { expect(await ask({ askedNow: true, ageUnknown: true })).toEqual(HIS); expect(f.once.mock.calls).toEqual([['him', 'crisis_request_once', 'r1', null, true, undefined]]); expect(f.since).not.toHaveBeenCalled(); });
it('he said no after that Yes: he is asked again, and nothing is written', async () => { f.since.mockResolvedValue(true); expect(await ask({ askedNow: true, askedAt: AT })).toEqual(no('consent_required')); expect(f.once).not.toHaveBeenCalled(); });
it('a Yes with no number of its request: nothing can be written down, so it goes without his name', async () => { expect(await ask({ askedNow: true, ref: null })).toEqual(NOBODY); expect(f.once).not.toHaveBeenCalled(); });
it('one of the three can\'t be read or written: "try again", never a quiet no, and never his without the record', async () => { for (const one of [f.has, f.since, f.once]) { one.mockRejectedValueOnce(new Error('x')); expect(await ask({ askedNow: true, askedAt: AT })).toEqual(no('store_unavailable')); } });
