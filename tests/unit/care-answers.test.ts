import { describe, it, expect, vi, beforeEach } from 'vitest';

/** What the professional's messages page answers, in every case: only what is true at that moment, and why a message did not go. */
const m = vi.hoisted(() => ({ held: vi.fn(), words: vi.fn(), post: vi.fn(), thread: vi.fn(), seal: vi.fn(), guard: vi.fn(), back: vi.fn(), query: vi.fn() }));
vi.mock('$lib/server/care', () => ({ careHeldBy: m.held, threadOpens: m.words, postCareMessage: m.post, readCareThread: m.thread }));
vi.mock('$lib/server/crypto', () => ({ canSeal: m.seal }));
vi.mock('$lib/server/decrypt-guard', () => ({ beforeDecrypt: m.guard }));
vi.mock('$lib/server/triage', () => ({ handBackHeld: m.back }));
vi.mock('$lib/server/db', () => ({ getPool: () => ({ query: m.query }) }));
const id = '00000000-0000-4000-8000-000000000001', since = new Date(0), opens = () => true, ours = () => 1;
const session = { accountId: id, handle: 'synthetic', role: 'expert', expertStatus: 'verified', mfaEnrolled: true };
const page = () => import('../../src/routes/expert/care/[id]/+page.server');
type Out = { status?: number; data?: Record<string, unknown> };
const act = async (name: 'read' | 'reply', body: Record<string, string>) => (await page()).actions[name]({ locals: { session }, params: { id: 't' }, request: new Request('https://mcsa.test/x', { method: 'POST', body: new URLSearchParams(body) }) } as never) as unknown as Out;
const GONE = 'This request is not yours any more: it went back to the queue, or it was closed.', msgs = [{ role: 'member' }];
beforeEach(() => { vi.resetAllMocks(); m.seal.mockReturnValue(true); m.held.mockResolvedValue({ since }); m.words.mockResolvedValue({ opens, replies: ours, marked: (closed: boolean) => [closed ? 'closed' : 'marked'] }); m.guard.mockResolvedValue({ ok: true }); m.thread.mockResolvedValue({ ok: true, messages: msgs }); m.back.mockResolvedValue(false); });

describe('the professional opens his messages', () => {
  it('only while he holds the request; the page works without our script', async () => {
    const { load, csr } = await page(), go = () => (async () => load({ locals: { session }, params: { id: 't' } } as never))();
    expect(csr).toBe(false);
    expect(await go()).toEqual({ ref: expect.stringMatching(/^[0-9a-f-]{36}$/), canWrite: true }); m.seal.mockReturnValue(false); expect(await go()).toMatchObject({ canWrite: false });
    expect(m.held).toHaveBeenCalledWith('t', id);
    m.held.mockResolvedValue(null);
    await expect(go()).rejects.toMatchObject({ status: 404, body: { message: 'There are no messages you can open here. You may no longer hold this request.' } });
  });
  it('L942: a reply on a server with no key: certain that it did not go, so no "we cannot say" and no "try again"; his words come back', async () => {
    m.post.mockRejectedValue(new Error('no key')); m.seal.mockReturnValue(false);
    expect(await act('reply', { why: 'x', text: 'SYNTH', ref: id })).toMatchObject({ status: 503, data: { why: 'x', text: 'SYNTH', ref: id, mine: true, message: '' } });
  });
  it('not his, or no reason: nothing is opened', async () => {
    expect(await act('read', { why: '   ' })).toMatchObject({ status: 403, data: { why: '', mine: true, message: 'Give a reason first. It is logged.' } });
    expect((await act('read', {})).data).toEqual({ why: '', mine: true, message: 'Give a reason first. It is logged.' });
    m.held.mockResolvedValue(null);
    expect((await act('read', { why: 'x' })).data).toEqual({ why: 'x', mine: false, message: GONE });
    expect([m.words, m.guard, m.thread].map((f) => f.mock.calls.length)).toEqual([0, 0, 0]);
  });
  it('a read: the guard is asked with the reason, the claim and a check that the words open; then it is on the request\'s record', async () => {
    expect(await act('read', { why: ' ' + 'r'.repeat(250) })).toEqual({ why: 'r'.repeat(200), mine: true, messages: msgs });
    expect(m.guard).toHaveBeenCalledWith(session, { ticketId: 't', reason: 'r'.repeat(200), claimed: true, thread: true, claimedSince: since, opens, replies: ours });
    expect(m.thread).toHaveBeenCalledWith({ ticketId: 't', readerId: id, reason: 'r'.repeat(200) });
    expect(m.query).toHaveBeenCalledWith(expect.stringContaining('ticket_events'), ['t', JSON.stringify({ by: id })]);
    m.thread.mockResolvedValue({ ok: false });
    expect(await act('read', { why: 'x' })).toMatchObject({ status: 403, data: { why: 'x', mine: false, message: GONE } });
  });
  it('L942: no word of his opens: the marked messages are shown, and no read is made', async () => {
    m.guard.mockResolvedValue({ ok: false, held: false, lockdown: false, lost: true, once: false });
    expect(await act('read', { why: 'x' })).toEqual({ why: 'x', mine: true, messages: ['marked'] });
    expect([m.thread.mock.calls.length, m.query.mock.calls.length, m.back.mock.calls.length]).toEqual([0, 0, 0]);
  });
  it('his reads are held: the request goes back, or stays his; a failure to give it back is never called done', async () => {
    m.guard.mockResolvedValue({ ok: false, held: true });
    const said = async () => { const r = (await act('read', { why: 'x' })).data!; return [r.mine, r.message]; };
    const HELD = 'You cannot read new messages now: your reads are held for review by an admin.', STILL = 'The request is still yours, and nobody else has been alerted. You can still write to him. If you cannot carry on, ask another on-call professional.';
    m.back.mockResolvedValueOnce(true); expect(await said()).toEqual([false, `${HELD} This request has gone back to the queue so another professional can reach him.`]);
    expect(await said()).toEqual([true, `${HELD} ${STILL}`]);
    m.back.mockRejectedValueOnce(new Error('down')); expect(await said()).toEqual([true, `${HELD} ${STILL}`]);
    m.held.mockReset().mockResolvedValueOnce({ since }).mockResolvedValueOnce(null); expect(await said()).toEqual([false, `${HELD} ${GONE}`]);
    m.held.mockResolvedValue({ since }); m.back.mockClear(); m.guard.mockResolvedValue({ ok: false, held: false, lockdown: true });
    expect(await said()).toEqual([true, expect.stringMatching(/a security lockdown.*The request is still yours/)]);
    expect(m.back, 'a lockdown gives nothing back').not.toHaveBeenCalled();
  });
});

describe('he writes back', () => {
  it('sent once, by its own number', async () => {
    m.post.mockResolvedValue({ ok: true });
    expect(await act('reply', { why: 'x', text: 'SYNTH', ref: id })).toEqual({ why: 'x', mine: true, messages: msgs, done: 'Sent.' });
    expect(m.post).toHaveBeenCalledWith({ ticketId: 't', senderId: id, text: 'SYNTH', clientRef: id });
    await act('reply', { ref: 'x' }); expect(m.post).toHaveBeenLastCalledWith({ ticketId: 't', senderId: id, text: '', clientRef: '' });
  });
  it('L942: his message could not be stored: his words come back, and nothing else is opened or said', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    m.post.mockRejectedValue(new Error('no key'));
    expect(await act('reply', { why: 'x', text: 'SYNTH', ref: id })).toMatchObject({ status: 503, data: { why: 'x', text: 'SYNTH', ref: id, mine: true, message: expect.stringContaining('We cannot say that was sent. Your words are still here') } });
    expect([m.held, m.words, m.guard, m.thread].map((f) => f.mock.calls.length)).toEqual([0, 0, 0, 0]);
    expect(said.mock.calls.join()).not.toContain('SYNTH'); said.mockRestore();
  });
  it.each([['closed', 'Not sent. He stopped these messages. If he writes again, you can answer.'], ['empty', 'Write something first.'], ['too_long', 'Not sent: over 2000 letters. Send it in two parts.'], ['other', 'Not sent.']])('not sent, %s: he is told, and his words stay', async (reason, says) => {
    m.post.mockResolvedValue({ ok: false, reason });
    expect(await act('reply', { why: 'x', text: 'SYNTH', ref: id })).toMatchObject({ status: 400, data: { text: 'SYNTH', message: says } });
    m.held.mockResolvedValue(null);
    expect((await act('reply', { why: 'x', text: 'SYNTH', ref: id })).data!.message).toBe(`${says} ${GONE}`);
  });
});
