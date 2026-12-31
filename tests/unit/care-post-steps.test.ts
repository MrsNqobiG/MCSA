import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942: what posting one care message does, step by step: who is told, what is logged, and what a second try may leave out. The rules on the real database: tests/tier1/care-thread.test.ts. */
const f = vi.hoisted(() => ({ q: vi.fn(), audit: vi.fn(), posted: vi.fn(), progress: vi.fn(), warn: vi.fn(), seal: vi.fn(), push: vi.fn() }));
vi.mock('../../src/lib/server/db', () => ({ getPool: (n: string) => ({ query: n === 'audit' ? f.posted : f.q }) }));
vi.mock('../../src/lib/server/crypto', () => ({ seal: f.seal, canOpen: vi.fn(), open: vi.fn(), openOrLost: vi.fn(), wouldOpen: vi.fn(), NOT_READABLE: '' }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
vi.mock('../../src/lib/server/triage', () => ({ recordProgress: f.progress }));
vi.mock('../../src/lib/server/staff-push', () => ({ pushTo: f.push }));
vi.mock('../../src/lib/server/log', () => ({ log: { warn: f.warn, info: vi.fn(), error: vi.fn() } }));
const { postCareMessage, OUR_SIDE } = await import('../../src/lib/server/care');
const T = crypto.randomUUID(), REF = crypto.randomUUID(), PRIOR = crypto.randomUUID(), AT = new Date('2026-12-31T08:00:00Z');
let row: Record<string, unknown>, prior: object[], stored: boolean, tell: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.resetAllMocks(); prior = []; stored = true; tell = vi.fn(async () => {}); row = { raised_by: 'him', claimed_by: 'pro', status: 'claimed', severity_tier: 1, lease_until: null, claimed_at: AT, created_meta: { source: 'help', hint: 'not_safe' } };
  f.seal.mockReturnValue('sealed'); f.progress.mockResolvedValue({ ok: true }); f.posted.mockResolvedValue({ rowCount: 0 });
  f.q.mockImplementation(async (sql: string) => ({ rows: sql.includes('FROM clinical.crisis_tickets') ? [row] : sql.startsWith('SELECT id, created_at') ? prior : sql.startsWith('WITH m') ? (stored ? [{ id: 'new' }] : []) : sql.startsWith('SELECT id FROM clinical.care_messages') ? [{ id: 'won' }] : [] }));
});
const post = (o: object = {}) => postCareMessage({ ticketId: T, senderId: 'him', text: ' made up ', clientRef: REF, ...o } as never, tell as never);
const stores = () => f.q.mock.calls.filter(([s]) => s.startsWith('WITH m')), looks = () => f.q.mock.calls.filter(([s]) => s.startsWith('SELECT id, created_at'));

describe('his first try', () => {
  it('it is stored trimmed, logged without his words, and the professional who holds it is told', async () => {
    const r = await post(); expect(r).toEqual({ ok: true, messageId: expect.stringMatching(/^[0-9a-f-]{36}$/) }); const messageId = (r as { messageId: string }).messageId;
    expect(f.seal.mock.calls).toEqual([['care.message.content', messageId, 'made up']]); expect(stores()[0][1]).toEqual([messageId, T, 'member', 'him', 'sealed', expect.stringMatching(/^[0-9a-f-]{36}$/), false]);
    expect(f.audit.mock.calls).toEqual([['him', 'clinical.care_posted', { ticketId: T, role: 'member', messageId }]]); expect(tell.mock.calls).toEqual([['pro', expect.any(String)]]); expect(f.progress).not.toHaveBeenCalled();
  });
  it('nobody holds it, or the claim has lapsed: nobody is told here, the alerts are already running', async () => { row.claimed_by = null; row.status = 'broadcast'; await post(); row.claimed_by = 'pro'; row.status = 'claimed'; row.lease_until = new Date(Date.now() - 1000); await post(); expect(tell).not.toHaveBeenCalled(); expect(f.audit).toHaveBeenCalledTimes(2); });
  it('the alert fails, at once or later: his message stands, and that is logged without a word of it', async () => {
    for (const how of [() => { throw new Error('x'); }, async () => { throw new Error('x'); }]) { tell.mockImplementationOnce(how as never); expect(await post()).toMatchObject({ ok: true }); }
    expect(f.warn.mock.calls).toEqual([['care_reply_alert_failed'], ['care_reply_alert_failed']]);
  });
  it('told by the push for a reply when no other way is given', async () => { await postCareMessage({ ticketId: T, senderId: 'him', text: 'x' }); expect(f.push.mock.calls).toEqual([['pro', expect.any(String), 'reply']]); });
  it('nothing, only spaces, or no text at all: refused as empty before anything is read', async () => { for (const text of ['', '  ', undefined, null]) expect(await post({ text })).toEqual({ ok: false, reason: 'empty' }); expect(f.q).not.toHaveBeenCalled(); });
});
describe('a second try of the same message', () => {
  it('no number, or one that is none: nothing is looked up and none is stored', async () => { for (const clientRef of [undefined, '', 'abc']) { expect(await post({ clientRef })).toMatchObject({ ok: true }); expect(stores().at(-1)![1][5]).toBeNull(); } expect(looks()).toEqual([]); });
  it('stored before and logged: the first one is the answer, and nobody is told twice', async () => {
    prior = [{ id: PRIOR, created_at: AT }]; f.posted.mockResolvedValue({ rowCount: 1 }); expect(await post()).toEqual({ ok: true, messageId: PRIOR }); expect(looks()[0][1]).toEqual([expect.any(String), T]);
    expect(f.posted.mock.calls[0]).toEqual([expect.stringContaining("event_type = 'clinical.care_posted'"), ['him', AT, PRIOR]]); expect([tell.mock.calls.length, f.audit.mock.calls.length, stores().length]).toEqual([0, 0, 0]);
  });
  it('stored before, never logged, or the log can\'t be read: the steps after it are done now, for that first one', async () => {
    prior = [{ id: PRIOR, created_at: AT }]; expect(await post()).toEqual({ ok: true, messageId: PRIOR }); f.posted.mockRejectedValue(new Error('x')); expect(await post()).toEqual({ ok: true, messageId: PRIOR });
    expect(f.audit.mock.calls.map((c) => c[2].messageId)).toEqual([PRIOR, PRIOR]); expect(tell).toHaveBeenCalledTimes(2); expect(stores()).toEqual([]);
  });
  it('the professional\'s own second try: the log is not asked, and nothing is done again', async () => { prior = [{ id: PRIOR, created_at: AT }]; expect(await post({ senderId: 'pro' })).toEqual({ ok: true, messageId: PRIOR }); expect([f.posted.mock.calls.length, f.audit.mock.calls.length, f.progress.mock.calls.length]).toEqual([0, 0, 0]); });
  it('the other try of the two won: its message is the answer, found by the same number on the same request', async () => { stored = false; expect(await post()).toEqual({ ok: true, messageId: 'won' }); const won = f.q.mock.calls.find(([s]) => s.startsWith('SELECT id FROM clinical.care_messages'))!; expect(won[1]).toEqual([looks()[0][1][0], T]); expect(f.audit).not.toHaveBeenCalled(); });
});
describe('the professional', () => {
  it('his reply keeps the claim his; a claim that went meanwhile: nothing is written', async () => {
    expect(await post({ senderId: 'pro' })).toMatchObject({ ok: true }); expect(f.progress.mock.calls).toEqual([[T, 'pro', 'still_with_him']]); expect(tell).not.toHaveBeenCalled(); f.progress.mockResolvedValue({ ok: false, reason: 'not_yours' });
    expect(await post({ senderId: 'pro' })).toEqual({ ok: false, reason: 'not_participant' }); expect(stores()).toHaveLength(1);
  });
  it('what stands in place of his words during a lockdown says why', () => { expect(OUR_SIDE).toMatch(/^\(An on-call professional wrote here\. It is not shown during a security lockdown/); });
});
