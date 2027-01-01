import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942 (sixteenth review): a statement that ran out of time on this side may still be running on the connection. A ROLLBACK would wait behind it, and the man's answer with it. So the connection is closed: PostgreSQL then takes all of it back. */
const f = vi.hoisted(() => ({ q: vi.fn(), release: vi.fn(), consent: vi.fn(), audit: vi.fn() }));
vi.mock('../../src/lib/server/db', () => ({ getPool: () => ({ query: vi.fn(async () => ({ rowCount: 0, rows: [] })), connect: async () => ({ query: f.q, release: f.release }) }) }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
vi.mock('../../src/lib/server/identity', () => ({ hasConsent: f.consent }));
vi.mock('../../src/lib/server/crypto', async (real) => ({ ...(await real<object>()), seal: () => Buffer.from('sealed') }));
import triage from '../../config/triage.v0.json';
import { storeCheckin } from '../../src/lib/server/checkin';
import { raiseTicket } from '../../src/lib/server/triage';
import { runOnce } from '../../src/lib/server/run-once';
const late = new Error('Query read timeout'), heavy = (triage.checkinEscalates as string[])[0];
beforeEach(() => {
  for (const m of Object.values(f)) m.mockReset(); f.consent.mockResolvedValue(true); f.audit.mockResolvedValue(undefined);
  f.q.mockImplementation((sql: string) => (/ROLLBACK/.test(sql) ? new Promise(() => {}) : /INSERT/.test(sql) ? Promise.reject(late) : Promise.resolve({ rowCount: 1, rows: [{ got: true }] })));
});
describe('a store that stopped answering half way', () => {
  it.each([
    ['"I\'m not safe"', () => raiseTicket({ raisedBy: 'me', source: 'not_safe', text: 'SYNTH', clientRef: '00000000-0000-4000-8000-0000000000bc' } as never)],
    ['a check-in', () => storeCheckin('me', heavy, undefined, '00000000-0000-4000-8000-0000000000bd')],
    ['a job that only one server runs', () => runOnce('operational', 'synth', (q) => q.query('INSERT INTO x'))]
  ])('%s: answered at once, and the connection is closed, never used again', async (_what, go) => {
    await expect(Promise.race([go(), new Promise((ok) => setTimeout(() => ok('still waiting'), 1000))])).rejects.toBe(late);
    expect(f.release.mock.calls).toEqual([[late]]);
  });
  it('a job that went well, or that another server has: the connection goes back whole', async () => {
    f.q.mockResolvedValue({ rows: [{ got: true }] }); expect(await runOnce('operational', 'synth', async () => 5)).toEqual({ ran: true, result: 5 });
    f.q.mockResolvedValue({ rows: [{ got: false }] }); expect(await runOnce('operational', 'synth', async () => 5)).toEqual({ ran: false }); expect(f.release.mock.calls).toEqual([[undefined], [undefined]]);
  });
});
