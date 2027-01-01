import { beforeEach, describe, expect, it, vi } from 'vitest';

/** L942: what posting one care message does, step by step: who is told, what is logged, and what a second try may leave out. The rules on the real database: tests/tier1/care-thread.test.ts. */
const f = vi.hoisted(() => ({ q: vi.fn(), audit: vi.fn(), posted: vi.fn(), progress: vi.fn(), warn: vi.fn(), seal: vi.fn(), push: vi.fn() }));
vi.mock('../../src/lib/server/db', () => ({ getPool: (n: string) => ({ query: n === 'audit' ? f.posted : f.q }) }));
vi.mock('../../src/lib/server/crypto', () => ({ seal: f.seal, canOpen: vi.fn(), open: vi.fn(), openOrLost: vi.fn(), wouldOpen: vi.fn(), NOT_READABLE: '' }));
vi.mock('../../src/lib/server/audit', () => ({ auditEvent: f.audit }));
vi.mock('../../src/lib/server/triage', () => ({ recordProgress: f.progress }));
vi.mock('../../src/lib/server/staff-push', () => ({ pushTo: f.push }));
vi.mock('../../src/lib/server/log', () => ({ log: { warn: f.warn, info: vi.fn(), error: vi.fn() } }));
const { postCareMessage, readCareThread, closeThread, careHeldBy, repeatRef, OUR_SIDE } = await import('../../src/lib/server/care');
const never = () => new Promise<never>(() => {});
const T = crypto.randomUUID(), REF = crypto.randomUUID(), PRIOR = crypto.randomUUID(), AT = new Date('2026-12-31T08:00:00Z');
let row: Record<string, any>, prior: object[], stored: boolean, last: string, tell: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.resetAllMocks(); prior = []; stored = true; last = ''; tell = vi.fn(async () => {}); row = { raised_by: 'him', claimed_by: 'pro', status: 'claimed', severity_tier: 1, lease_until: null, claimed_at: AT, created_meta: { source: 'help', hint: 'not_safe' } };
  f.seal.mockReturnValue('sealed'); f.progress.mockResolvedValue({ ok: true }); f.posted.mockResolvedValue({ rows: [] });
  f.q.mockImplementation(async (sql: string) => ({ rows: sql.includes('FROM clinical.crisis_tickets') ? (row ? [row] : []) : sql.startsWith('SELECT kind') ? (last ? [{ kind: last }] : []) : sql.startsWith('SELECT id, created_at') ? (stored || !stores().length ? prior : [{ id: 'won', created_at: AT }]) : sql.startsWith('WITH m') ? (stored ? [{ id: 'new' }] : []) : [] }));
});
const post = (o: object = {}) => postCareMessage({ ticketId: T, senderId: 'him', text: ' made up ', clientRef: REF, ...o } as never, tell as never);
const stores = () => f.q.mock.calls.filter(([s]) => s.startsWith('WITH m')), looks = () => f.q.mock.calls.filter(([s]) => s.startsWith('SELECT id, created_at'));

const lines = () => f.audit.mock.calls.map((c) => c[1]), POSTED = { event_type: 'clinical.care_posted' }, TOLD = { event_type: 'clinical.care_told' };
describe('his first try', () => {
  it('it is stored trimmed, logged without his words, and the professional who holds it is told', async () => {
    const r = await post(); expect(r).toEqual({ ok: true, messageId: expect.stringMatching(/^[0-9a-f-]{36}$/) }); const messageId = (r as { messageId: string }).messageId;
    expect(f.seal.mock.calls).toEqual([['care.message.content', messageId, 'made up']]); expect(stores()[0][1]).toEqual([messageId, T, 'member', 'him', 'sealed', expect.stringMatching(/^[0-9a-f-]{36}$/), false]);
    expect(f.audit.mock.calls).toEqual([['him', 'clinical.care_posted', { ticketId: T, role: 'member', messageId }], ['him', 'clinical.care_told', { ticketId: T, messageId }]]); expect(f.audit.mock.invocationCallOrder[1], '"told" is written after he was').toBeGreaterThan(tell.mock.invocationCallOrder[0]); expect(tell.mock.calls).toEqual([['pro', expect.any(String)]]); expect(f.progress).not.toHaveBeenCalled();
  });
  it('nobody holds it, or the claim has lapsed: nobody is told here, the alerts are already running', async () => { row.claimed_by = null; row.status = 'broadcast'; await post(); row.claimed_by = 'pro'; row.status = 'claimed'; row.lease_until = new Date(Date.now() - 1000); await post(); expect(tell).not.toHaveBeenCalled(); expect(f.audit).toHaveBeenCalledTimes(2); });
  it('the alert fails, at once or later: his message stands, and that is logged without a word of it', async () => {
    for (const how of [() => { throw new Error('x'); }, async () => { throw new Error('x'); }, async () => false]) { tell.mockImplementationOnce(how as never); expect(await post()).toMatchObject({ ok: true }); }
    expect(f.warn.mock.calls).toEqual(Array(3).fill(['care_reply_alert_failed'])); expect(lines(), 'so his next try tells him again').toEqual(Array(3).fill('clinical.care_posted'));
  });
  it('told by the push for a reply when no other way is given', async () => { await postCareMessage({ ticketId: T, senderId: 'him', text: 'x' }); expect(f.push.mock.calls).toEqual([['pro', expect.any(String), 'reply']]); });
  it('nothing, only spaces, or no text at all: refused as empty before anything is read', async () => { for (const text of ['', '  ', undefined, null]) expect(await post({ text })).toEqual({ ok: false, reason: 'empty' }); expect(f.q).not.toHaveBeenCalled(); });
});
describe('a second try of the same message', () => {
  it('no number, or one that is none: nothing is looked up and none is stored', async () => { for (const clientRef of [undefined, '', 'abc']) { expect(await post({ clientRef })).toMatchObject({ ok: true }); expect(stores().at(-1)![1][5]).toBeNull(); } expect(looks()).toEqual([]); });
  it('stored, logged and told before: the first one is the answer, and nobody is told twice', async () => {
    prior = [{ id: PRIOR, created_at: AT }]; f.posted.mockResolvedValue({ rows: [POSTED, TOLD] }); expect(await post()).toEqual({ ok: true, messageId: PRIOR }); expect(looks()[0][1]).toEqual([expect.any(String), T]);
    expect(f.posted.mock.calls[0]).toEqual([{ query_timeout: 750, text: expect.stringContaining("event_type IN ('clinical.care_posted', 'clinical.care_told')"), values: ['him', AT, PRIOR] }]); expect([tell.mock.calls.length, f.audit.mock.calls.length, stores().length]).toEqual([0, 0, 0]);
  });
  it('stored before, never logged, or the log can\'t be read: the steps after it are done now, for that first one', async () => {
    prior = [{ id: PRIOR, created_at: AT }]; expect(await post()).toEqual({ ok: true, messageId: PRIOR }); f.posted.mockRejectedValue(new Error('x')); expect(await post()).toEqual({ ok: true, messageId: PRIOR });
    expect(f.audit.mock.calls.map((c) => [c[1], c[2].messageId])).toEqual([1, 2].flatMap(() => [['clinical.care_posted', PRIOR], ['clinical.care_told', PRIOR]])); expect(tell).toHaveBeenCalledTimes(2); expect(stores()).toEqual([]);
  });
  it('stored and logged, and it stopped before the professional was told: he is told now, with no second line that it was posted', async () => { prior = [{ id: PRIOR, created_at: AT }]; f.posted.mockResolvedValue({ rows: [POSTED] }); await post(); expect([tell.mock.calls.length, lines()]).toEqual([1, ['clinical.care_told']]); });
  it('told, and the line that it was posted is missing: only that line is written', async () => { prior = [{ id: PRIOR, created_at: AT }]; f.posted.mockResolvedValue({ rows: [TOLD] }); await post(); expect([tell.mock.calls.length, lines()]).toEqual([0, ['clinical.care_posted']]); });
  it('the professional\'s own second try: the line that was never written is written now, once; nobody is told and his claim is left as it is', async () => {
    prior = [{ id: PRIOR, created_at: AT }]; expect(await post({ senderId: 'pro' })).toEqual({ ok: true, messageId: PRIOR }); f.posted.mockResolvedValue({ rows: [POSTED] }); await post({ senderId: 'pro' });
    expect([f.audit.mock.calls, tell.mock.calls.length, f.progress.mock.calls.length]).toEqual([[['pro', 'clinical.care_posted', { ticketId: T, role: 'expert', messageId: PRIOR }]], 0, 0]);
  });
  it('another try stored it at the same moment: its message is the answer, and what that one may have left undone is done here', async () => {
    stored = false; expect(await post()).toEqual({ ok: true, messageId: 'won' }); expect(looks().map((c) => c[1])).toEqual([looks()[0][1], looks()[0][1]]); expect(f.posted.mock.calls[0][0].values).toEqual(['him', AT, 'won']);
    expect([tell.mock.calls.length, f.audit.mock.calls.map((c) => c[2].messageId)]).toEqual([1, ['won', 'won']]);
    f.q.mockClear(); f.audit.mockClear(); f.posted.mockResolvedValue({ rows: [POSTED, TOLD] }); expect(await post()).toEqual({ ok: true, messageId: 'won' }); expect([tell.mock.calls.length, lines()], 'the other one did it all').toEqual([1, []]);
  });
});
describe('the audit store hangs', () => {
  it('his message is stored, the professional is told at once, and his answer comes within two seconds; the line that he was told follows when it can', async () => {
    vi.useFakeTimers(); try {
      let free = () => {}; f.audit.mockImplementationOnce(() => new Promise<void>((r) => { free = r; })); let came = false; const r = post().then((x) => { came = true; return x; });
      await vi.advanceTimersByTimeAsync(0); expect([tell.mock.calls.length, came]).toEqual([1, false]); await vi.advanceTimersByTimeAsync(1500); expect(came).toBe(true); expect(await r).toMatchObject({ ok: true }); free(); await vi.advanceTimersByTimeAsync(0); expect(lines()).toEqual(['clinical.care_posted', 'clinical.care_told']);
    } finally { vi.useRealTimers(); }
  });
});
describe('the audit store hangs, on the rest of his page', () => {
  const after = async (work: Promise<unknown>, ms: number) => { let came = false; void work.then(() => { came = true; }); await vi.advanceTimersByTimeAsync(ms - 1); const early = came; await vi.advanceTimersByTimeAsync(1); return [early, came]; };
  beforeEach(() => { vi.useFakeTimers(); f.audit.mockImplementation(never); return () => { vi.useRealTimers(); }; });
  it('a second try: the professional is told before the second is out, and his answer comes by a second and a half, though the log neither answers nor lets anybody in', async () => {
    prior = [{ id: PRIOR, created_at: AT }]; f.posted.mockImplementation(never); let came = false; const r = post().then((x) => { came = true; return x; });
    await vi.advanceTimersByTimeAsync(749); expect(tell).not.toHaveBeenCalled(); await vi.advanceTimersByTimeAsync(1); expect(tell).toHaveBeenCalledTimes(1); await vi.advanceTimersByTimeAsync(749); expect(came).toBe(false); await vi.advanceTimersByTimeAsync(1); expect(await r).toEqual({ ok: true, messageId: PRIOR });
  });
  it('the log answers late with a fault: nothing is left unhandled', async () => {
    prior = [{ id: PRIOR, created_at: AT }]; f.posted.mockImplementation(() => new Promise((_, no) => { setTimeout(() => no(new Error('late')), 5000); })); const r = post(); await vi.advanceTimersByTimeAsync(6000); expect(await r).toEqual({ ok: true, messageId: PRIOR });
  });
  it('he reads his messages, or stops them: at most a third of a second for the line', async () => {
    expect(await after(readCareThread({ ticketId: T, readerId: 'him', reason: 'own' }), 300)).toEqual([false, true]); expect(await after(closeThread(T, 'him'), 300)).toEqual([false, true]); expect(lines()).toEqual(['clinical.care_read', 'clinical.care_closed']);
  });
  it('a professional sees his words only once it is written down', async () => { expect(await after(readCareThread({ ticketId: T, readerId: 'pro', reason: 'respond' }), 60_000)).toEqual([false, false]); });
});
describe('refused, and nothing is stored, logged or told', () => {
  const nothing = () => expect([stores().length, f.audit.mock.calls.length, tell.mock.calls.length, f.seal.mock.calls.length]).toEqual([0, 0, 0, 0]);
  it('over 2000 letters: refused whole, never cut; exactly 2000 goes', async () => { expect(await post({ text: 'x'.repeat(2001) })).toEqual({ ok: false, reason: 'too_long' }); nothing(); expect(f.q).not.toHaveBeenCalled(); expect(await post({ text: 'x'.repeat(2000) })).toMatchObject({ ok: true }); });
  it('no such request, or one that has no thread', async () => { const was = row; for (const r of [undefined as never, { ...was, raised_by: null }, { ...was, severity_tier: 2 }, { ...was, created_meta: { source: 'checkin', hint: 'heavy' } }]) { row = r; expect(await post()).toEqual({ ok: false, reason: 'no_thread' }); } nothing(); });
  it('somebody who is neither the man nor the professional who holds it', async () => { expect(await post({ senderId: 'other' })).toEqual({ ok: false, reason: 'not_participant' }); nothing(); });
  it('he stopped the messages: the professional can\'t write; his own message opens them again, with that same message', async () => {
    last = 'thread_closed'; expect(await post({ senderId: 'pro' })).toEqual({ ok: false, reason: 'closed' }); nothing(); expect(f.progress).not.toHaveBeenCalled(); expect(await post()).toMatchObject({ ok: true }); expect(stores()[0][1][6]).toBe(true);
    last = 'thread_reopened'; expect(await post({ senderId: 'pro' })).toMatchObject({ ok: true }); expect(stores()[1][1][6]).toBe(false);
  });
});
describe('the professional', () => {
  it('his reply keeps the claim his; a claim that went meanwhile: nothing is written', async () => {
    expect(await post({ senderId: 'pro' })).toMatchObject({ ok: true }); expect(f.progress.mock.calls).toEqual([[T, 'pro', 'still_with_him']]); expect(tell).not.toHaveBeenCalled(); f.progress.mockResolvedValue({ ok: false, reason: 'not_yours' });
    expect(await post({ senderId: 'pro' })).toEqual({ ok: false, reason: 'not_participant' }); expect(stores()).toHaveLength(1);
  });
  it('what stands in place of his words during a lockdown says why', () => { expect(OUR_SIDE).toMatch(/^\(An on-call professional wrote here\. It is not shown during a security lockdown/); });
});
describe('stopping the messages, and who holds the request', () => {
  const closes = () => f.q.mock.calls.filter(([s]) => String(s).includes("'thread_closed')"));
  it('he stops them: kept and logged, once; a second press changes nothing', async () => { expect(await closeThread(T, 'him')).toBe(true); expect([closes().map((c) => c[1]), f.audit.mock.calls]).toEqual([[[T]], [['him', 'clinical.care_closed', { ticketId: T }]]]); last = 'thread_closed'; expect(await closeThread(T, 'him')).toBe(true); expect([closes().length, f.audit.mock.calls.length]).toEqual([1, 1]); });
  it('nobody else can, and not where there is no thread', async () => { expect(await closeThread(T, 'pro')).toBe(false); row.severity_tier = 2; expect(await closeThread(T, 'him')).toBe(false); expect([closes().length, f.audit.mock.calls.length]).toEqual([0, 0]); });
  it('held since when, by the professional whose claim is live on a request with a thread, and by nobody else', async () => { expect(await careHeldBy(T, 'pro')).toEqual({ since: AT }); expect([await careHeldBy(T, 'him'), await careHeldBy(T, 'other')]).toEqual([null, null]); row.severity_tier = 2; expect(await careHeldBy(T, 'pro')).toBeNull(); });
});
it('what is stored for a second try: bound to the number, the request, the sender and the exact words; capital letters in the numbers make no difference', () => {
  const r = repeatRef(REF, T, 'him', 'Words'); expect(r).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/); expect(r).not.toContain(REF.slice(0, 8)); expect(repeatRef(REF.toUpperCase(), T.toUpperCase(), 'HIM', 'Words')).toBe(r);
  expect(repeatRef('a', 'b', 'c', 'd')).toBe('bb037af0-3d97-8ec8-8882-07ae0d6362cf'); expect(new Set([r, repeatRef(PRIOR, T, 'him', 'Words'), repeatRef(REF, PRIOR, 'him', 'Words'), repeatRef(REF, T, 'pro', 'Words'), repeatRef(REF, T, 'him', 'words')]).size).toBe(5);
});
