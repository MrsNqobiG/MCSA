import { describe, it, expect, beforeEach, vi } from 'vitest';

/** A check-in and the request it raises are stored together or not at all; a repeat stores nothing (L91, L942). A stand-in database, so every step and its order is seen. */
const f = vi.hoisted(() => ({ q: vi.fn(), release: vi.fn(), insert: vi.fn(), raised: vi.fn(), audit: vi.fn(), map: vi.fn(), consent: vi.fn(), seal: vi.fn(), have: vi.fn() }));
const pool = vi.hoisted(() => ({ query: f.have, connect: async () => ({ query: f.q, release: f.release }) }));
vi.mock('../../src/lib/server/db', () => ({ getPool: () => pool }));
vi.mock('../../src/lib/server/triage', () => ({ insertTicket: f.insert, auditRaised: f.raised }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
vi.mock('../../src/lib/server/majita-map', () => ({ countOnMap: f.map }));
vi.mock('../../src/lib/server/identity', () => ({ hasConsent: f.consent }));
vi.mock('../../src/lib/server/crypto', async (real) => ({ ...(await real<object>()), seal: f.seal }));
import { Component } from '../../src/lib/mockup/logic.js';
import triage from '../../config/triage.v0.json';
import * as checkin from '../../src/lib/server/checkin';
const heavy = (triage.checkinEscalates as string[])[0], other = new Component({}).renderVals().moods.map((m: { id: string }) => m.id).find((m: string) => !(triage.checkinEscalates as string[]).includes(m))!, REF = '00000000-0000-4000-8000-0000000000bb';
const steps = () => f.q.mock.calls.map((c) => String(c[0]).trim().split(/\s/)[0]);
beforeEach(() => {
  for (const m of Object.values(f)) m.mockReset(); f.raised.mockResolvedValue(undefined); f.audit.mockResolvedValue(undefined);
  f.consent.mockResolvedValue(true); f.seal.mockReturnValue(Buffer.from('sealed')); f.map.mockResolvedValue(undefined); f.insert.mockResolvedValue({ ticketId: 't', waits: true }); f.have.mockResolvedValue({ rowCount: 0 });
  f.q.mockImplementation(async (sql: string) => ({ rows: sql.includes('INSERT') ? [{ id: 'row' }] : [] }));
});
describe('storing a check-in', () => {
  it('a face that is not on the list, or no yes to keeping feelings: refused by name, and nothing is stored', async () => {
    expect(await checkin.storeCheckin('me', 'not-a-face')).toEqual({ ok: false, reason: 'bad_mood' }); expect(f.consent).not.toHaveBeenCalled();
    f.consent.mockResolvedValue(false); expect(await checkin.storeCheckin('me', heavy, undefined, REF)).toEqual({ ok: false, reason: 'consent_required' });
    expect(f.consent).toHaveBeenCalledExactlyOnceWith('me', 'special_info_feelings'); expect([f.seal, f.q, f.insert, f.raised].map((m) => m.mock.calls.length)).toEqual([0, 0, 0, 0]);
  });
  it('one that raises a request: both in one go, then counted and written down', async () => {
    expect(await checkin.storeCheckin('me', heavy, 90, REF)).toEqual({ ok: true });
    expect([steps(), f.release.mock.calls.length]).toEqual([['BEGIN', 'INSERT', 'COMMIT'], 1]);
    const [who, mood, source, from, ref, secs, id] = f.q.mock.calls[1][1];
    expect([who, mood, source, from, ref, secs, id]).toEqual(['me', Buffer.from('sealed'), 'offline_queue', 'queued on device 90s', REF, 90, expect.stringMatching(/^[0-9a-f-]{36}$/)]);
    expect(f.insert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ query: f.q }), { raisedBy: 'me', source: 'checkin', hint: heavy, clientRef: REF, meta: { queuedSeconds: 90 } });
    expect([f.map.mock.calls, f.audit.mock.calls, f.raised.mock.calls]).toEqual([[['me', 'row']], [['me', 'checkin.recorded', {}]], [['me', { ticketId: 't', waits: true }]]]);
  });
  it('live, and one that raises none: nothing about waiting, no request', async () => {
    await checkin.storeCheckin('me', other); expect(f.q.mock.calls[1][1].slice(2, 6)).toEqual(['app', null, null, 0]); expect([f.insert.mock.calls.length, f.raised.mock.calls.length]).toEqual([0, 0]);
    await checkin.storeCheckin('me', heavy); expect(f.insert.mock.calls[0][1]).toEqual({ raisedBy: 'me', source: 'checkin', hint: heavy, clientRef: undefined });
  });
  it('a repeat: answered as stored, and nothing is raised, counted or written down again', async () => {
    f.q.mockResolvedValue({ rows: [] }); expect(await checkin.storeCheckin('me', heavy, undefined, REF)).toEqual({ ok: true });
    expect([f.insert, f.map, f.audit, f.raised].map((m) => m.mock.calls.length)).toEqual([0, 0, 0, 0]);
  });
  it('the request can\'t be stored: the check-in is undone too, and the phone tries again', async () => {
    f.insert.mockRejectedValue(new Error('down')); await expect(checkin.storeCheckin('me', heavy, undefined, REF)).rejects.toThrow('down');
    expect([steps(), f.release.mock.calls, f.audit.mock.calls.length], 'closed with the error, which takes it all back').toEqual([['BEGIN', 'INSERT'], [[new Error('down')]], 0]);
  });
  it('no field key: the request goes in alone, whole or not at all, where a retry can find it; without a reference nothing is stored', async () => {
    f.seal.mockImplementation(() => { throw new Error('no key'); });
    expect(await checkin.storeCheckin('me', heavy, undefined, REF)).toEqual({ ok: false, reason: 'request_kept' }); expect(f.have.mock.calls).toEqual([[expect.stringContaining('client_ref = $1 AND account_ref = $2'), [REF, 'me']]]);
    expect(f.insert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ query: f.q }), { raisedBy: 'me', source: 'checkin', hint: heavy, clientRef: REF }); expect(f.raised).toHaveBeenCalledExactlyOnceWith('me', { ticketId: 't', waits: true });
    expect([steps(), f.release.mock.calls.length]).toEqual([['BEGIN', 'COMMIT'], 1]);
    f.insert.mockResolvedValueOnce({ ticketId: 't', waits: false }); expect(await checkin.storeCheckin('me', heavy, undefined, REF), 'somebody has it by now: "nobody has been alerted" is not said').toEqual({ ok: false, reason: 'not_kept' }); f.insert.mockClear(); f.q.mockClear(); f.raised.mockClear(); f.release.mockClear();
    f.insert.mockResolvedValue({ ticketId: 't', waits: true }); await checkin.storeCheckin('me', heavy, undefined, REF);
    await expect(checkin.storeCheckin('me', heavy)).rejects.toThrow('no key');
    expect([f.insert.mock.calls.length, f.q.mock.calls.length]).toEqual([1, 2]);
    f.q.mockClear(); f.insert.mockRejectedValue(new Error('down')); await expect(checkin.storeCheckin('me', heavy, undefined, REF)).rejects.toThrow('down');
    expect([steps(), f.release.mock.calls, f.raised.mock.calls.length], 'half of it is taken back').toEqual([['BEGIN'], [[undefined], [new Error('down')]], 1]);
  });
  it('L942: the audit store hangs: what is stored stands, and his answer comes after a second and a half, with or without a key', async () => {
    const never = () => new Promise<never>(() => {});
    vi.useFakeTimers(); try {
      for (const [hangs, key, answer] of [[f.raised, false, { ok: false, reason: 'request_kept' }], [f.audit, true, { ok: true }], [f.raised, true, { ok: true }]] as const) {
        f.raised.mockResolvedValue(undefined); f.audit.mockResolvedValue(undefined); hangs.mockImplementation(never); if (key) f.seal.mockReturnValue(Buffer.from('sealed')); else f.seal.mockImplementation(() => { throw new Error('no key'); });
        let came: unknown = null; const r = checkin.storeCheckin('me', heavy, undefined, REF).then((x) => { came = x; }); await vi.advanceTimersByTimeAsync(1499); expect([came, steps().at(-1)]).toEqual([null, 'COMMIT']); await vi.advanceTimersByTimeAsync(1); await r; expect(came).toEqual(answer);
      }
    } finally { vi.useRealTimers(); }
  });
  it('no field key, a face that raises none: said by name, so his phone keeps it and sends what is behind it; the monitor hears of it', async () => {
    f.seal.mockImplementation(() => { throw new Error('no key'); }); const { snapshotAndReset } = await import('../../src/lib/server/metrics'); snapshotAndReset();
    expect(await checkin.storeCheckin('me', other, undefined, REF)).toEqual({ ok: false, reason: 'not_kept' });
    expect([f.insert.mock.calls.length, f.q.mock.calls.length, snapshotAndReset().failOpen?.field_unreadable]).toEqual([0, 0, 1]);
  });
  it('no field key, and this very check-in is stored already: yes, and no second request; not known counts as no', async () => {
    f.seal.mockImplementation(() => { throw new Error('no key'); });
    for (const face of [heavy, other]) { f.have.mockResolvedValue({ rowCount: 1 }); expect(await checkin.storeCheckin('me', face, undefined, REF)).toEqual({ ok: true }); }
    expect([f.insert.mock.calls.length, f.raised.mock.calls.length]).toEqual([0, 0]);
    for (const [answer, made] of [[async () => { throw new Error('down'); }, 1], [async () => ({ rowCount: null }), 2]] as const) {
      f.have.mockImplementation(answer); expect(await checkin.storeCheckin('me', heavy, undefined, REF)).toEqual({ ok: false, reason: 'request_kept' }); expect([f.insert.mock.calls.length, f.raised.mock.calls.length]).toEqual([made, made]);
    }
  });
});
