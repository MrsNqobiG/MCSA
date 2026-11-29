import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * L379 (operator, 29 Nov, via the supervisor: "Yes, always carry it"): every answer of POST /api/checkin carries
 * helpUrl '/help' (help is never gated; fail open): signed out, a malformed body, someone else's queued item, no
 * consent, a bad mood, a stored check-in, and a server fault (the store throws: an honest 503, never a bare 500).
 * Integration's Semgrep crisis rule will require the same. Written before the route was changed.
 */
// a plain function, not vi.fn: this test runner fails a test whose spy threw, even when the route caught it
let impl: () => Promise<unknown> = async () => ({ ok: true });
const store = { mockReset: () => { impl = async () => ({ ok: true }); }, mockResolvedValue: (v: unknown) => { impl = async () => v; }, mockImplementation: (f: () => Promise<unknown>) => { impl = f; } };
vi.mock('$lib/server/checkin', () => ({ storeCheckin: () => impl() }));
const { POST } = await import('../../src/routes/api/checkin/+server');

const call = async (body: unknown, session: unknown = { accountId: 'a1', handle: 'h1' }) => {
  const request = new Request('https://localhost/api/checkin', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json' } });
  const res = await (POST as unknown as (e: unknown) => Promise<Response>)({ request, locals: { session } });
  return { status: res.status, body: await res.json() };
};

describe('POST /api/checkin always carries the help link (L379)', () => {
  beforeEach(() => store.mockReset());
  it.each([
    ['signed out', () => call({ moodId: 'okay' }, null), 401],
    ['malformed body', () => call('not json'), 400],
    ["someone else's queued item", () => call({ moodId: 'okay', queuedBy: 'someone-else' }), 409],
  ])('%s: refused with helpUrl', async (_n, run, status) => {
    const r = await run();
    expect([r.status, r.body.helpUrl]).toEqual([status, '/help']);
  });
  it.each([
    ['stored', { ok: true }, 200],
    ['no consent', { ok: false, reason: 'consent_required' }, 403],
    ['bad mood', { ok: false, reason: 'bad_mood' }, 400],
  ])('%s: helpUrl beside what the store said', async (_n, out, status) => {
    store.mockResolvedValue(out);
    const r = await call({ moodId: 'okay' });
    expect(r).toEqual({ status, body: { ...out, helpUrl: '/help' } });
  });
  it('a server fault: an honest 503 with helpUrl, never a bare 500', async () => {
    store.mockImplementation(async () => { throw new Error('db down'); });
    const r = await call({ moodId: 'okay' });
    expect(r).toEqual({ status: 503, body: { ok: false, reason: 'unavailable', helpUrl: '/help' } });
  });
});

describe('the phone keeps a check-in the server could not store (L379)', () => {
  it("the new 503 'unavailable' is 'retry': the kept copy stays on the phone, never dropped as refused", async () => {
    const { classifyAnswer } = await import('../../src/lib/server-answer.js');
    expect(classifyAnswer(503, { ok: false, reason: 'unavailable', helpUrl: '/help' })).toBe('retry');
    // helpUrl beside a definite refusal changes nothing
    expect(classifyAnswer(403, { ok: false, reason: 'consent_required', helpUrl: '/help' })).toBe('refused');
    expect(classifyAnswer(200, { ok: true, helpUrl: '/help' })).toBe('sent');
  });
});
