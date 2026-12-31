import { describe, it, expect, vi, beforeEach } from 'vitest';

/** His own messages page (/care), in every case: which thread opens, and what he is told when a message did not go. */
const m = vi.hoisted(() => ({ threads: vi.fn(), read: vi.fn(), post: vi.fn(), close: vi.fn(), seal: vi.fn(), error: vi.fn() }));
vi.mock('$lib/server/care', () => ({ ownThreads: m.threads, readCareThread: m.read, postCareMessage: m.post, closeThread: m.close }));
vi.mock('$lib/server/crypto', () => ({ canSeal: m.seal }));
vi.mock('$lib/server/log', () => ({ log: { error: m.error } }));
const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b', at = new Date(0), session = { accountId: 'me' };
const page = () => import('../../src/routes/care/+page.server');
const open = async (s: unknown, t = '') => (await page()).load({ locals: { session: s }, url: new URL('http://x/care' + t) } as never);
type Out = { status?: number; data?: Record<string, unknown>; done?: string };
const act = async (name: 'send' | 'close' | 'look', body: Record<string, string>, s: unknown = session, sessionUnknown = false) => (await page()).actions[name]({ locals: { session: s, sessionUnknown }, request: new Request('http://x/care', { method: 'POST', body: new URLSearchParams(body) }) } as never) as unknown as Out;
const none = { signedIn: true, down: false, canWrite: true, thread: null, messages: [], others: [], looked: '', ref: expect.stringMatching(/^[0-9a-f-]{36}$/) };
beforeEach(() => { vi.resetAllMocks(); m.seal.mockReturnValue(true); m.threads.mockResolvedValue([{ id: A, at, closed: false }, { id: B, at, closed: true }]); m.read.mockResolvedValue({ ok: true, messages: ['his'] }); m.post.mockResolvedValue({ ok: true }); m.close.mockResolvedValue(true); });

describe('he opens his messages', () => {
  it('signed out, or with none: an empty page, and nothing is read', async () => {
    expect((await page()).csr).toBe(false);
    expect(await open(null)).toEqual({ ...none, signedIn: false }); expect(m.threads).not.toHaveBeenCalled();
    m.threads.mockResolvedValue([]); expect(await open(session)).toEqual(none); expect(m.read).not.toHaveBeenCalled();
    m.seal.mockReturnValue(false); expect(await open(session)).toMatchObject({ canWrite: false });
  });
  it('the newest opens, or the one he picked; an unknown one opens the newest', async () => {
    const one = (id: string, closed: boolean, other: string) => ({ ...none, thread: { id, at: at.toISOString(), closed }, messages: ['his'], others: [{ id: other, at: at.toISOString() }] });
    expect(await open(session)).toEqual(one(A, false, B)); expect(m.read).toHaveBeenLastCalledWith({ ticketId: A, readerId: 'me', reason: 'his own messages' });
    expect(await open(session, '?t=' + B)).toEqual(one(B, true, A)); expect(await open(session, '?t=no')).toEqual(one(A, false, B));
  });
  it('L942: he asked if there is a reply: told, either way; and not when his messages could not be read', async () => {
    const pro = (n: number) => m.read.mockResolvedValue({ ok: true, messages: [{ role: 'member' }, ...Array(n).fill({ role: 'expert' })] });
    for (const [now, seen, says] of [[1, '1', 'none'], [2, '1', 'new'], [0, '0', 'none'], [2, null, ''], [12, '10', 'new'], [2, 'x', ''], [2, '1x', ''], [2, 'x1', ''], [2, '', '']] as const) { pro(now); expect(await open(session, `?t=${A}${seen === null ? '' : '&seen=' + seen}`), `${now}/${seen}`).toMatchObject({ looked: says }); }
    pro(1); expect(await open(session, `?t=${B}&seen=1`), 'he stopped them: nobody can write, so "no reply yet" would be wrong').toMatchObject({ thread: { closed: true }, looked: '' });
    pro(2); expect(await open(session, `?t=${B}&seen=1`), 'a reply that came before he stopped them is still said').toMatchObject({ thread: { closed: true }, looked: 'new' });
    m.read.mockResolvedValue({ ok: false }); expect(await open(session, '?seen=0')).toMatchObject({ down: true, looked: '' });
  });
  it('they can not be read, or the store is down: he is told, never shown an empty thread as if that were all', async () => {
    m.read.mockResolvedValue({ ok: false }); expect(await open(session)).toMatchObject({ down: true, thread: { id: A }, messages: [] });
    m.threads.mockRejectedValue(new Error('down')); expect(await open(session)).toEqual({ ...none, down: true });
  });
});

describe('he sends one', () => {
  const said = { id: A, ref: B, text: ' SYNTH words ' };
  it('it went', async () => { expect(await act('send', said)).toEqual({ done: 'Sent.' }); expect(m.post).toHaveBeenCalledExactlyOnceWith({ ticketId: A, senderId: 'me', text: ' SYNTH words ', clientRef: B }); });
  it('signed out: his words come back, nothing is sent', async () => {
    expect(await act('send', said, null)).toMatchObject({ status: 401, data: { text: ' SYNTH words ', id: A, ref: B, message: 'Not sent: you are signed out. Sign in, then send it again.' } }); expect(m.post).not.toHaveBeenCalled();
  });
  it.each([['empty', 'Write something first.'], ['too_long', 'Not sent: that is over 2000 letters. Send it in two parts.'], ['closed', 'Not sent. Please try again.']])('refused (%s): the reason, and his words', async (reason, message) => {
    m.post.mockResolvedValue({ ok: false, reason }); expect(await act('send', said)).toMatchObject({ status: 400, data: { text: ' SYNTH words ', id: A, ref: B, message } });
  });
  it('L942: it failed on our side: we can not tell, his words and the same reference stay, and it is on record without them; with no key the page says it', async () => {
    m.post.mockRejectedValue(new Error('down')); expect(await act('send', said)).toMatchObject({ status: 503, data: { text: ' SYNTH words ', id: A, ref: B, message: "We can't tell if that was sent. The fault is on our side. Please use a number above now. Your words are still here to try again." } });
    expect(m.error.mock.calls).toEqual([['care_message_failed', { count: 1 }]]);
    m.seal.mockReturnValue(false); expect(await act('send', said)).toMatchObject({ status: 503, data: { ref: B, message: '' } });
  });
  it('a bad id or reference counts as none', async () => { await act('send', { id: 'x', ref: 'y' }); expect(m.post).toHaveBeenCalledWith({ ticketId: '', senderId: 'me', text: '', clientRef: '' }); });
});

it('L942: "Check for a reply" gives back what he is writing, as it is, signed in or not; nothing is sent, stored or logged', async () => {
  const his = { id: A, ref: B, text: ' SYNTH half a wo' }; expect(await act('look', his)).toEqual({ looked: true, ...his });
  expect(await act('look', his, null), 'nobody looked, so it is not said that somebody did').toMatchObject({ status: 401, data: { ...his, message: 'We did not look for a reply. You are signed out. Sign in to see your messages.' } });
  expect(await act('look', his, null, true)).toMatchObject({ status: 401, data: { ...his, message: "We did not look for a reply. We can't tell who is signed in now. The fault is on our side." } });
  expect([m.post, m.close, m.error].map((x) => x.mock.calls.length)).toEqual([0, 0, 0]);
});
it('he closes one: done, or told that it did not work; what he was writing comes back either way', async () => {
  const typed = { id: A, ref: B, text: 'SYNTH half' };
  expect(await act('close', typed)).toEqual({ done: '', ...typed }); m.close.mockResolvedValue(false); expect(await act('close', typed)).toMatchObject({ status: 400, data: typed }); m.close.mockReset(); m.close.mockResolvedValue(true);
  expect(await act('close', { id: A })).toEqual({ done: '', id: A, ref: '', text: '' }); expect(m.close).toHaveBeenCalledExactlyOnceWith(A, 'me');
  const not = { status: 400, data: { message: 'That did not work. Please try again.' } };
  m.close.mockResolvedValue(false); expect(await act('close', { id: A })).toMatchObject(not); m.close.mockRejectedValue(new Error('down')); expect(await act('close', { id: A })).toMatchObject(not);
  m.close.mockClear(); m.close.mockResolvedValue(true); expect(await act('close', typed, null)).toMatchObject({ status: 401, data: { ...typed, message: 'Your messages are not stopped. You are signed out. Sign in, then stop them.' } }); expect(await act('close', typed, null, true)).toMatchObject({ status: 401, data: { message: "Your messages are not stopped. We can't tell who is signed in now. The fault is on our side." } }); expect(m.close).not.toHaveBeenCalled();
});
