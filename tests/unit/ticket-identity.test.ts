import { describe, it, expect, beforeEach, vi } from 'vitest';

/** With whose name a request for a person goes (POPIA s26/s27, L93, L133, L948): every answer there is. Never a refusal of help itself. */
const f = vi.hoisted(() => ({ has: vi.fn(), once: vi.fn(), no: vi.fn() }));
vi.mock('$lib/server/identity', () => ({ hasConsent: f.has, recordOnceConsent: f.once, saidNoSince: f.no }));
vi.mock('../../src/lib/server/identity', () => ({ hasConsent: f.has, recordOnceConsent: f.once, saidNoSince: f.no }));
import { ticketIdentity } from '../../src/lib/server/crisis-consent';
const REF = 'r1', at = new Date('2026-12-28T01:00:00Z'), ask = (o: object) => ticketIdentity({ accountId: 'me', consented: false, askedNow: false, ref: REF, askedAt: null, ...o });
const nameless = { ok: true, raisedBy: null }, his = { ok: true, raisedBy: 'me' }, no = (reason: string) => ({ ok: false, reason });
beforeEach(() => { f.has.mockReset().mockResolvedValue(false); f.once.mockReset().mockResolvedValue(undefined); f.no.mockReset().mockResolvedValue(false); });
describe('whose name', () => {
  it('nobody signed in: without a name; one that was meant as his is told so', async () => {
    expect([await ask({ accountId: null }), await ask({ accountId: null, consented: true }), await ask({ accountId: null, askedNow: true })]).toEqual([nameless, no('signed_out'), no('signed_out')]); expect(f.has).not.toHaveBeenCalled();
  });
  it('his switch is on: his, and nothing more is recorded', async () => { f.has.mockResolvedValue(true); expect(await ask({ consented: true, askedNow: true })).toEqual(his); expect([f.has.mock.calls, f.once.mock.calls]).toEqual([[['me', 'crisis_features']], []]); });
  it('his switch can not be read: "try again", never "no"', async () => { f.has.mockRejectedValue(new Error('down')); expect(await ask({ consented: true })).toEqual(no('store_unavailable')); });
  it('a yes in the moment: recorded for this one request, with when he said it, or that this is not known', async () => {
    expect(await ask({ askedNow: true, askedAt: at })).toEqual(his); expect(await ask({ askedNow: true, askedAt: undefined, ageUnknown: true })).toEqual(his); await ask({ askedNow: true, ageUnknown: false, wordingVersion: 'v1' });
    expect(f.once.mock.calls).toEqual([['me', 'crisis_request_once', REF, at, false, undefined], ['me', 'crisis_request_once', REF, null, true, undefined], ['me', 'crisis_request_once', REF, null, false, 'v1']]);
    f.once.mockRejectedValue(new Error('down')); expect(await ask({ askedNow: true })).toEqual(no('store_unavailable'));
  });
  it('he has said no to Crisis features after that yes: he is asked again, and nothing is recorded; when that can not be read, "try again"', async () => {
    f.no.mockResolvedValue(true); expect(await ask({ askedNow: true, askedAt: at })).toEqual(no('consent_required')); expect(f.no.mock.calls).toEqual([['me', 'crisis_features', at]]); expect(await ask({ askedNow: true }), 'said just now, or nobody knows when').toEqual(his); expect([f.no.mock.calls.length, f.once.mock.calls.length]).toEqual([1, 1]);
    f.no.mockRejectedValue(new Error('down')); expect(await ask({ askedNow: true, askedAt: at })).toEqual(no('store_unavailable')); expect(f.once).toHaveBeenCalledTimes(1);
  });
  it('a yes that belongs to no request: nothing is recorded, and it goes without a name', async () => { expect(await ask({ askedNow: true, ref: null })).toEqual(nameless); expect(f.once).not.toHaveBeenCalled(); });
  it('his switch is off and he was not asked: his own is refused, any other goes without a name', async () => { expect([await ask({ consented: true }), await ask({})]).toEqual([no('consent_required'), nameless]); });
});
