import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942 (sixteenth review): a statement that ran out of time on this side may still be running on the connection. A ROLLBACK would wait behind it, and the man's answer with it. So the connection is closed: PostgreSQL then takes all of it back. */
const f = vi.hoisted(() => ({ q: vi.fn(), release: vi.fn(), consent: vi.fn(), audit: vi.fn(), seal: vi.fn() }));
vi.mock('../../src/lib/server/db', () => ({ getPool: () => ({ query: vi.fn(async () => ({ rowCount: 0, rows: [] })), connect: async () => ({ query: f.q, release: f.release }) }) }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
vi.mock('../../src/lib/server/identity', () => ({ hasConsent: f.consent }));
vi.mock('../../src/lib/server/crypto', async (real) => ({ ...(await real<object>()), seal: f.seal }));
import triage from '../../config/triage.v0.json';
import { storeCheckin } from '../../src/lib/server/checkin';
import { raiseTicket } from '../../src/lib/server/triage';
import { runOnce } from '../../src/lib/server/run-once';
const late = new Error('Query read timeout'), heavy = (triage.checkinEscalates as string[])[0];
beforeEach(() => {
  for (const m of Object.values(f)) m.mockReset(); f.consent.mockResolvedValue(true); f.audit.mockResolvedValue(undefined); f.seal.mockReturnValue(Buffer.from('sealed'));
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
  const said = () => f.q.mock.calls.map((c) => String(c[0]).trim());
  it('a job that went well, or that another server has: the connection goes back whole', async () => {
    f.q.mockResolvedValue({ rows: [{ got: true }] }); expect(await runOnce('operational', 'synth', async () => 5)).toEqual({ ran: true, result: 5 }); expect(said()).toEqual(['BEGIN', 'SELECT pg_try_advisory_xact_lock(hashtext($1)) AS got', 'COMMIT']); expect(f.q.mock.calls[1][1]).toEqual(['mcsa.job.synth']); f.q.mockClear();
    f.q.mockResolvedValue({ rows: [{ got: false }] }); expect(await runOnce('operational', 'synth', async () => 5)).toEqual({ ran: false }); expect(said().filter((x) => !x.startsWith('SELECT'))).toEqual(['BEGIN', 'ROLLBACK']); f.q.mockResolvedValue({ rows: [] }); expect(await runOnce('operational', 'synth', async () => 5), 'no answer about the lock is no lock').toEqual({ ran: false }); expect(f.release.mock.calls).toEqual([[undefined], [undefined], [undefined]]);
  });
  it('"I\'m not safe": request and first record in one go; he is told at once that it is in, and only when it is true that his words were not kept', async () => {
    f.q.mockImplementation(async (sql: string) => ({ rowCount: 1, rows: /INSERT INTO clinical\.crisis_tickets/.test(sql) ? [{ id: 't', status: 'broadcast', severity_tier: 1, client_ref: null }] : [] }));
    const heard = vi.fn(), r = await raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' }, heard); expect(said()[0]).toBe('BEGIN'); expect(said().at(-1)).toBe('COMMIT'); expect(said().filter((x) => x.startsWith('INSERT')).length).toBeGreaterThan(1);
    expect(heard).toHaveBeenCalledOnce(); expect(f.release.mock.calls).toEqual([[undefined]]); expect(r).toMatchObject({ tier: 1, broadcast: true }); expect(r).not.toHaveProperty('wordsNotKept'); expect(f.audit).toHaveBeenCalled();
    f.seal.mockImplementation(() => { throw new Error('no key'); }); expect(await raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', text: 'SYNTH' })).toMatchObject({ tier: 1, wordsNotKept: true });
  });
});
