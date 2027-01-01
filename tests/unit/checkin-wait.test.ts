import { describe, it, expect, beforeEach, vi } from 'vitest';

/** What is written down about a check-in that waited on his phone, and its one database turn. A stand-in database, so every step is seen. */
const f = vi.hoisted(() => ({ q: vi.fn(), release: vi.fn(), insert: vi.fn(), raised: vi.fn(), audit: vi.fn(), map: vi.fn(), consent: vi.fn() }));
vi.mock('../../src/lib/server/db', async (real) => ({ ...(await real<object>()), getPool: () => ({ connect: async () => ({ query: f.q, release: f.release }) }) }));
vi.mock('../../src/lib/server/triage', () => ({ insertTicket: f.insert, auditRaised: f.raised }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
vi.mock('../../src/lib/server/majita-map', () => ({ countOnMap: f.map }));
vi.mock('../../src/lib/server/identity', () => ({ hasConsent: f.consent }));
import { Component } from '../../src/lib/mockup/logic.js';
import triage from '../../config/triage.v0.json';
import { storeCheckin } from '../../src/lib/server/checkin';
const heavy = (triage.checkinEscalates as string[])[0], other = new Component({}).renderVals().moods.map((m: { id: string }) => m.id).find((m: string) => !(triage.checkinEscalates as string[]).includes(m))!, REF = '00000000-0000-4000-8000-0000000000bb';
const steps = () => f.q.mock.calls.map((c) => String(c[0]).trim().split(/\s/)[0]);
beforeEach(() => {
  for (const m of Object.values(f)) m.mockReset();
  f.consent.mockResolvedValue(true); f.map.mockResolvedValue(undefined); f.insert.mockResolvedValue({ ticketId: 't' });
  f.q.mockImplementation(async (sql: string) => ({ rows: sql.includes('INSERT') ? [{ id: 'row' }] : [] }));
});
describe('storing a check-in', () => {
  it.each([[undefined, ['app', null, REF, 0], {}], [90, ['offline_queue', 'queued on device 90s', REF, 90], { meta: { queuedSeconds: 90 } }], [0, ['offline_queue', 'queued on device 0s', REF, 0], { meta: { queuedSeconds: 0 } }], ['unknown', ['offline_queue', 'queued on device, wait not known', REF, 0], { meta: { ageUnknown: true } }]] as const)('waited %s: the row and its request say so', async (waited, row, meta) => {
    expect(await storeCheckin('me', heavy, waited, REF)).toEqual({ ok: true, inList: true });
    expect([steps(), f.release.mock.calls]).toEqual([['BEGIN', 'INSERT', 'COMMIT'], [[]]]);
    expect(f.q.mock.calls[1][1][0]).toBe('me'); expect(f.q.mock.calls[1][1].slice(2)).toEqual(row);
    expect(f.insert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ query: f.q }), { raisedBy: 'me', source: 'checkin', hint: heavy, ...meta });
    expect([f.map.mock.calls, f.audit.mock.calls, f.raised.mock.calls]).toEqual([waited === 'unknown' ? [] : [['me', 'row']], [['me', 'checkin.recorded', {}]], [['me', { ticketId: 't' }]]]); // nobody knows which day an unknown one belongs to: not on today's map
  });
  it('one that raises none; with no reference; and a repeat of one that is stored', async () => {
    await storeCheckin('me', other); expect(f.q.mock.calls[1][1].slice(2)).toEqual(['app', null, null, 0]); expect([f.insert.mock.calls.length, f.raised.mock.calls.length]).toEqual([0, 0]);
    f.q.mockReset().mockResolvedValue({ rows: [] }); f.audit.mockReset(); f.map.mockReset();
    expect(await storeCheckin('me', heavy, 5, REF)).toEqual({ ok: true }); expect([f.insert, f.raised, f.audit, f.map].map((m) => m.mock.calls.length)).toEqual([0, 0, 0, 0]);
  });
  it('no consent, or a face we do not have: nothing reaches the store', async () => {
    f.consent.mockResolvedValue(false); expect(await storeCheckin('me', heavy)).toEqual({ ok: false, reason: 'consent_required' }); expect(f.consent).toHaveBeenCalledWith('me', 'special_info_feelings');
    expect(await storeCheckin('me', 'no_such_face')).toEqual({ ok: false, reason: 'bad_mood' }); expect(f.q).not.toHaveBeenCalled();
  });
  it('the request can not be stored: neither is the check-in, the fault is passed on, and the connection goes back once', async () => {
    f.insert.mockRejectedValue(new Error('down')); await expect(storeCheckin('me', heavy, 5, REF)).rejects.toThrow('down');
    expect([steps(), f.release.mock.calls.length, f.audit.mock.calls.length]).toEqual([['BEGIN', 'INSERT', 'ROLLBACK'], 1, 0]);
  });
});
