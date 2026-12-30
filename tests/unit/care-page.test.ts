import { describe, it, expect, vi, beforeEach } from 'vitest';

/** His page of messages with the on-call team: what each answer of the store below it becomes. The store itself: care-thread.test.ts. */
const care = vi.hoisted(() => ({ ownThreads: vi.fn(), readCareThread: vi.fn(), postCareMessage: vi.fn(), closeThread: vi.fn() }));
vi.mock('$lib/server/care', () => care);
import { load, actions, csr } from '../../src/routes/care/+page.server';

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', REF = '33333333-3333-4333-8333-333333333333';
const at = new Date('2026-12-01T08:00:00Z'), session = { accountId: 'me' };
const open = (q = '', s: unknown = session) => load({ locals: { session: s }, url: new URL('https://mcsa.test/care' + q) } as never) as Promise<Record<string, unknown>>;
const act = (name: 'send' | 'close', fields: Record<string, string>, s: unknown = session) => {
  const body = new FormData(); for (const [k, v] of Object.entries(fields)) body.set(k, v);
  return (actions[name] as unknown as (e: unknown) => Promise<{ status?: number; data?: object; done?: string }>)({ locals: { session: s }, request: new Request('https://mcsa.test/care', { method: 'POST', body }) });
};
beforeEach(() => { for (const f of Object.values(care)) f.mockReset(); care.ownThreads.mockResolvedValue([{ id: A, at, closed: false }, { id: B, at, closed: true }]); care.readCareThread.mockResolvedValue({ ok: true, messages: [{ text: 'synthetic' }] }); });

describe('/care', () => {
  it('needs no app code; opens the newest, or the one asked for, and lists the others', async () => {
    expect(csr).toBe(false);
    for (const q of ['', '?t=unknown']) expect(await open(q)).toMatchObject({ signedIn: true, down: false, thread: { id: A, at: at.toISOString(), closed: false }, messages: [{ text: 'synthetic' }], others: [{ id: B, at: at.toISOString() }] });
    expect(await open('?t=' + B)).toMatchObject({ thread: { id: B, closed: true }, others: [{ id: A }] });
    expect(care.readCareThread).toHaveBeenLastCalledWith({ ticketId: B, readerId: 'me', reason: 'his own messages' });
  });
  it('nothing yet; signed out; the messages or the list will not load', async () => {
    care.ownThreads.mockResolvedValueOnce([]);
    expect(await open()).toMatchObject({ signedIn: true, down: false, thread: null, messages: [], others: [], ref: expect.stringMatching(/^[0-9a-f-]{36}$/) });
    expect(await open('', null)).toMatchObject({ signedIn: false, down: false, thread: null });
    care.readCareThread.mockResolvedValueOnce({ ok: false });
    expect(await open()).toMatchObject({ down: true, thread: { id: A }, messages: [] });
    care.ownThreads.mockRejectedValueOnce(new Error('down'));
    expect(await open()).toMatchObject({ signedIn: true, down: true, thread: null });
  });
  it('sends his words as typed; not sent: they come back, with why', async () => {
    care.postCareMessage.mockResolvedValueOnce({ ok: true });
    expect(await act('send', { id: A, ref: REF, text: ' my words ' })).toEqual({ done: 'Sent.' });
    expect(care.postCareMessage).toHaveBeenLastCalledWith({ ticketId: A, senderId: 'me', text: ' my words ', clientRef: REF });
    for (const [reason, message] of [['empty', 'Write something first.'], ['too_long', 'Not sent: that is over 2000 letters. Send it in two parts.'], ['closed', 'Not sent. Please try again.']]) {
      care.postCareMessage.mockResolvedValueOnce({ ok: false, reason });
      expect(await act('send', { id: 'no id', ref: 'x', text: 'w' })).toMatchObject({ status: 400, data: { text: 'w', message } });
    }
    expect(care.postCareMessage).toHaveBeenLastCalledWith({ ticketId: '', senderId: 'me', text: 'w', clientRef: '' });
    care.postCareMessage.mockRejectedValueOnce(new Error('down'));
    expect(await act('send', { id: A, text: 'w' })).toMatchObject({ status: 503, data: { text: 'w', message: expect.stringMatching(/^We can't tell if that was sent\. .* use a number above now/) } });
    expect(await act('send', { id: A }, null)).toMatchObject({ status: 401, data: { text: '' } });
  });
  it('closing: done, or told it did not work', async () => {
    care.closeThread.mockResolvedValueOnce(true);
    expect(await act('close', { id: A })).toEqual({ done: '' });
    expect(care.closeThread).toHaveBeenLastCalledWith(A, 'me');
    care.closeThread.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('down'));
    const no = { status: 400, data: { message: 'That did not work. Please try again.' } };
    for (const s of [session, session, null]) expect(await act('close', { id: A }, s)).toMatchObject(no);
    expect(care.closeThread).toHaveBeenCalledTimes(3);
  });
});
