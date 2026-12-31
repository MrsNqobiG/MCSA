import { beforeEach, describe, expect, it, vi } from 'vitest';
/** The professional's forms: claiming a request, saying he has made contact, his on-call switch, a session, reading; and his phones for alerts. What is handed on, and what is refused with nothing done. */
const f = vi.hoisted(() => Object.fromEntries(['claim', 'progress', 'back', 'outOf', 'book', 'onCall', 'held', 'guard', 'q', 'open', 'add', 'remove', 'test', 'phone', 'many', 'key', 'devices', 'dead', 'sms', 'has'].map((k) => [k, vi.fn()])) as Record<string, ReturnType<typeof vi.fn>>);
vi.mock('$lib/server/authz', () => ({ requireStaff: (l: { session: { role: string } }, roles: string[]) => { if (!roles.includes(l.session.role)) throw new Error('refused'); return l.session; }, isPendingExpert: vi.fn() }));
vi.mock('$lib/server/db', () => ({ getPool: () => ({ query: f.q }), giveBack: vi.fn() }));
vi.mock('$lib/server/triage', () => ({ claimResult: f.claim, recordProgress: f.progress, handBackHeld: f.back, heldOutOf: f.outOf, sweepTimeouts: vi.fn(), returnedFor: vi.fn(), RETURNED_LINE: 'returned line' }));
vi.mock('$lib/server/crypto', () => ({ decryptField: f.open }));
vi.mock('$lib/server/audit', () => ({ auditEvent: vi.fn() }));
vi.mock('$lib/server/bookings', () => ({ decideBooking: f.book, setOnCall: f.onCall, expertBookingsWithMembers: vi.fn(), onCallState: vi.fn() }));
vi.mock('$lib/server/staff-push', () => ({ addDevice: f.add, removeDevice: f.remove, testDevice: f.test, devicesOf: f.devices, pushPublicKey: f.key, unreachable: f.dead }));
vi.mock('$lib/server/staff-sms', () => ({ hasPhone: f.has, savePhone: f.phone, smsOn: f.sms }));
vi.mock('$lib/server/ratelimit', () => ({ limited: f.many }));
vi.mock('$lib/server/decrypt-guard', () => ({ beforeDecrypt: f.guard, isHeld: f.held }));
for (const m of ['staff-read', 'queue-watch', 'log', 'metrics']) vi.doMock(`$lib/server/${m}`, () => ({ recordStaffRead: vi.fn(), queueMark: vi.fn(), log: {}, recordFailOpen: vi.fn() }));
const expert = (await import('../../src/routes/expert/+page.server')).actions, page = await import('../../src/routes/expert/alerts/+page.server'), alerts = page.actions;
type Said = { status?: number; data?: object } & Record<string, unknown>;
const send = async (on: typeof expert | typeof alerts, name: string, body: Record<string, string>, role = 'expert') => { const form = new FormData(); for (const [k, v] of Object.entries(body)) form.set(k, v); return (on as unknown as Record<string, (e: object) => Promise<Said>>)[name]({ locals: { session: { accountId: 'me', role } }, request: new Request('https://x/', { method: 'POST', body: form, headers: { 'user-agent': 'a phone' } }) }); };
const ID = crypto.randomUUID(), BAD = { status: 400, data: { message: 'Bad request.' } }, not = (s: number, message: string, more = {}) => ({ status: s, data: { message, ...more } });
beforeEach(() => { vi.resetAllMocks(); f.held.mockResolvedValue(false); f.outOf.mockResolvedValue(false); f.many.mockResolvedValue(false); f.guard.mockResolvedValue({ ok: true }); });

it('nobody but a verified professional: refused, on every one', async () => { for (const name of Object.keys(expert)) await expect(send(expert, name, {}, 'member'), name).rejects.toThrow('refused'); for (const name of Object.keys(alerts)) await expect(send(alerts, name, {}, 'moderator'), name).rejects.toThrow('refused'); expect(Object.keys(expert)).toHaveLength(5); });
describe('claiming a request', () => {
  it.each([['won', [true, false, false]], ['yours', [true, true, false]], ['gone', [false, false, true]], ['taken', [false, false, false]]] as const)('%s: he is told that', async (how, [claimed, already, gone]) => { f.claim.mockResolvedValue(how); expect(await send(expert, 'claim', { ticketId: ID })).toEqual({ claimed, already, gone }); expect(f.claim.mock.calls).toEqual([[ID, 'me']]); });
  it('no request, or not the number of one: nothing is claimed', async () => { for (const b of [{}, { ticketId: '' }, { ticketId: 'x' }, { ticketId: ID + 'a' }, { ticketId: 'a' + ID }]) expect(await send(expert, 'claim', b as never)).toMatchObject(BAD); expect(f.claim).not.toHaveBeenCalled(); });
  it('held, and this one went back from him: refused; any other, or when we cannot tell: he may claim', async () => {
    f.held.mockResolvedValue(true); f.outOf.mockResolvedValue(true); expect(await send(expert, 'claim', { ticketId: ID })).toMatchObject({ status: 403, data: { held: true, message: expect.stringContaining('You can still claim other tickets.') } }); expect(f.claim).not.toHaveBeenCalled(); expect(f.outOf.mock.calls).toEqual([[ID, 'me']]);
    f.claim.mockResolvedValue('won'); for (const how of [() => f.outOf.mockResolvedValueOnce(false), () => f.outOf.mockRejectedValueOnce(new Error('x')), () => f.held.mockRejectedValueOnce(new Error('x'))]) { how(); expect(await send(expert, 'claim', { ticketId: ID })).toMatchObject({ claimed: true }); }
  });
});
describe('contact made, and still with him', () => {
  it.each(['contact', 'still_with_him'])('%s: handed on, and said', async (kind) => { f.progress.mockResolvedValue({ ok: true }); expect(await send(expert, 'progress', { ticketId: ID, kind })).toEqual({ progress: kind }); expect(f.progress.mock.calls).toEqual([[ID, 'me', kind]]); });
  it('it went back to the queue, or it is not his: each is said as it is', async () => { f.progress.mockResolvedValueOnce({ ok: false, reason: 'returned' }).mockResolvedValueOnce({ ok: false, reason: 'not_yours' }); const go = () => send(expert, 'progress', { ticketId: ID, kind: 'contact' }); expect(await go()).toMatchObject(not(409, 'returned line')); expect(await go()).toMatchObject(not(400, 'That ticket is not claimed by you.')); });
  it('anything else: nothing is written', async () => { for (const b of [{ ticketId: ID }, { ticketId: ID, kind: 'done' }, { ticketId: 'x', kind: 'contact' }]) expect(await send(expert, 'progress', b as never)).toMatchObject(BAD); expect(f.progress).not.toHaveBeenCalled(); });
});
describe('his on-call switch', () => {
  it('on and off, as he set it', async () => { f.onCall.mockImplementation(async (_: string, active: boolean) => ({ ok: true, active })); expect([await send(expert, 'oncall', { active: 'true' }), await send(expert, 'oncall', { active: 'false' })]).toEqual([{ oncall: true }, { oncall: false }]); expect(f.onCall.mock.calls).toEqual([['me', true], ['me', false]]); });
  it('a form that says neither never takes him off call; and one that could not be saved is said', async () => { const no = not(400, 'Could not change the on-call switch.'); for (const b of [{}, { active: '' }, { active: 'yes' }]) expect(await send(expert, 'oncall', b as never)).toMatchObject(no); expect(f.onCall).not.toHaveBeenCalled(); f.onCall.mockResolvedValue({ ok: false }); expect(await send(expert, 'oncall', { active: 'true' })).toMatchObject(no); });
});
describe('a session he is asked for', () => {
  it('yes or no, with the time he saw, if he saw one', async () => { f.book.mockResolvedValue({ ok: true }); expect(await send(expert, 'book', { id: ID, decision: 'confirmed', startsAt: '2026-12-31T08:00:00Z' })).toEqual({ booked: 'confirmed' }); await send(expert, 'book', { id: ID, decision: 'declined' }); await send(expert, 'book', { id: ID, decision: 'declined', startsAt: '' }); expect(f.book.mock.calls).toEqual([['me', ID, 'confirmed', '2026-12-31T08:00:00Z'], ['me', ID, 'declined', null], ['me', ID, 'declined', null]]); });
  it('refused: a time that is none, another answer, no number; moved or not his is said', async () => {
    for (const b of [{ id: ID, decision: 'confirmed', startsAt: 'soon' }, { id: ID, decision: 'maybe' }, { id: 'x', decision: 'confirmed' }]) expect(await send(expert, 'book', b as never)).toMatchObject(BAD); expect(f.book).not.toHaveBeenCalled();
    f.book.mockResolvedValueOnce({ ok: false, reason: 'moved' }).mockResolvedValueOnce({ ok: false, reason: 'x' }); const go = () => send(expert, 'book', { id: ID, decision: 'confirmed' }); expect(await go()).toMatchObject(not(409, 'He has changed the time since you opened this page. Look at the new time, then decide.')); expect(await go()).toMatchObject(not(400, 'That request is not yours or was already decided.'));
  });
});
describe('reading what he wrote', () => {
  const row = (o: object = {}) => f.q.mockResolvedValue({ rows: [{ content_enc: 'sealed', claimed_by: 'me', ...o }] }), read = (o: object = {}) => send(expert, 'view', { ticketId: ID, why: ' to help him ', ...o });
  it('with a reason, once he has claimed it: the guard is asked first, the read is noted, and he gets the words', async () => { row(); f.open.mockReturnValue('made up'); expect(await read()).toEqual({ viewed: ID, content: 'made up' }); expect(f.guard.mock.calls).toEqual([[{ accountId: 'me', role: 'expert' }, { ticketId: ID, reason: 'to help him', claimed: true }]]); expect(f.q.mock.calls[0][1]).toEqual([ID]); expect(f.q.mock.calls[1]).toEqual([expect.stringContaining("'decrypted'"), [ID, JSON.stringify({ by: 'me' })]]); });
  it('no words were sent; and a read under a lockdown is said to be logged', async () => { row({ content_enc: null }); f.guard.mockResolvedValue({ ok: true, breakGlass: true }); expect(await read()).toEqual({ viewed: ID, content: '(no text content)', message: 'Read during a security lockdown, once, for the ticket you claimed. Logged as break-glass.' }); expect(f.open).not.toHaveBeenCalled(); });
  it('no reason, no number, no such request, or not claimed by him: the guard is never asked and nothing opens', async () => {
    row({ claimed_by: 'another' }); for (const why of ['', '   ']) expect(await read({ why })).toMatchObject(not(400, 'A reason is required to view clinical content (justification checkpoint).')); expect(await send(expert, 'view', { ticketId: ID })).toMatchObject({ status: 400 }); expect(await read({ ticketId: 'x' })).toMatchObject(BAD); expect(f.q).not.toHaveBeenCalled();
    expect(await read()).toMatchObject(not(403, 'claim the ticket first')); f.q.mockResolvedValue({ rows: [] }); expect(await read()).toMatchObject(not(404, 'no such ticket')); expect([f.guard.mock.calls.length, f.open.mock.calls.length]).toEqual([0, 0]);
  });
  it('his reads are held: it goes back to the queue, and he is told whether it did; a lockdown gives nothing back', async () => {
    row(); f.guard.mockResolvedValue({ ok: false, held: true }); f.back.mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('x'));
    const says = [await read(), await read(), await read()].map((r) => (r.data as { message: string; held: boolean })); expect(says.map((d) => [d.held, d.message.includes('has gone back to the queue'), d.message.includes('Ask another on-call professional')])).toEqual([[true, true, false], [true, false, true], [true, false, true]]); expect(f.back.mock.calls[0]).toEqual([ID, 'me']);
    f.guard.mockResolvedValue({ ok: false, lockdown: true }); expect(await read()).toMatchObject({ status: 403, data: { held: true, message: expect.stringContaining('a security lockdown') } }); expect(f.back).toHaveBeenCalledTimes(3); expect(f.open).not.toHaveBeenCalled();
  });
});
describe('his phones for alerts', () => {
  it('the page: his own phones; an admin also reads who cannot be reached; the number only when messages are on; never kept by the browser', async () => {
    f.key.mockReturnValue('k'); f.devices.mockResolvedValue(['d']); f.dead.mockResolvedValue(['one']); f.sms.mockReturnValue(false); f.has.mockResolvedValue(true); const setHeaders = vi.fn(), load = (role: string) => (page.load as unknown as (e: object) => Promise<object>)({ locals: { session: { accountId: 'me', role } }, setHeaders });
    expect(await load('expert')).toEqual({ key: 'k', devices: ['d'], back: '/expert', unreachable: null, sms: null }); expect(f.dead).not.toHaveBeenCalled(); f.sms.mockReturnValue(true); expect(await load('admin')).toEqual({ key: 'k', devices: ['d'], back: '/admin', unreachable: ['one'], sms: { saved: true } });
    expect(setHeaders.mock.calls).toEqual([[{ 'cache-control': 'no-store' }], [{ 'cache-control': 'no-store' }]]); expect(f.devices).toHaveBeenLastCalledWith('me'); await expect(load('moderator')).rejects.toThrow('refused'); expect(page.csr).toBe(false);
  });
  const sub = { endpoint: 'https://push.example/x' };
  it('adding one: what the browser gave is handed on as it is, with the old one it replaces', async () => {
    f.add.mockResolvedValue('added'); expect(await send(alerts, 'add', { subscription: JSON.stringify(sub), old: 'o' })).toEqual({ done: 'Added. Now press "Send a test" and check that it shows.' }); await send(alerts, 'add', { subscription: JSON.stringify(sub) });
    expect(f.add.mock.calls).toEqual([['me', { subscription: sub, old: 'o', userAgent: 'a phone' }], ['me', { subscription: sub, old: null, userAgent: 'a phone' }]]);
  });
  it('not one we can use, or too many: said, never "added"', async () => { f.add.mockResolvedValue('bad'); for (const b of [{}, { subscription: '{' }]) expect(await send(alerts, 'add', b as never)).toMatchObject(not(400, 'This browser cannot be used for alerts. Use Chrome, Firefox or Safari.')); expect(f.add.mock.calls.map((c) => c[1].subscription)).toEqual([null, null]); f.add.mockResolvedValue('too_many'); expect(await send(alerts, 'add', { subscription: '{}' })).toMatchObject(not(400, 'You already have five phones here. Remove one first.')); });
  it('removing one and testing one: his own, by its number', async () => {
    f.remove.mockResolvedValueOnce(true).mockResolvedValueOnce(false); expect(await send(alerts, 'remove', { id: ID })).toEqual({ done: 'Removed. That phone gets no more alerts.' }); for (const id of [ID, 'x']) expect(await send(alerts, 'remove', { id })).toMatchObject(not(400, 'That phone is not on your list any more.')); expect(f.remove.mock.calls).toEqual([['me', ID], ['me', ID]]);
    f.test.mockResolvedValueOnce(true).mockResolvedValueOnce(false); expect(await send(alerts, 'test', { id: ID })).toMatchObject({ done: expect.stringMatching(/^Test sent\./) }); expect(await send(alerts, 'test', { id: ID })).toMatchObject({ status: 502, data: { message: expect.stringMatching(/^The test did not go out\./) } }); expect(await send(alerts, 'test', { id: ID + 'a' })).toMatchObject(BAD);
    expect(f.many.mock.calls[0]).toEqual(['alert-test:me', 10, 600_000]); f.many.mockResolvedValue(true); expect(await send(alerts, 'test', { id: ID })).toMatchObject(not(429, 'Too many tests. Wait ten minutes.')); expect(f.test).toHaveBeenCalledTimes(2);
  });
  it('his number: saved, or said that it is not one; a very long one is never handed on', async () => { f.phone.mockResolvedValueOnce(true).mockResolvedValue(false); const bad = not(400, 'That is not a South African cell number.'); expect(await send(alerts, 'phone', { phone: 'made up' })).toEqual({ done: 'Saved.' }); expect(await send(alerts, 'phone', { phone: 'x'.repeat(30) })).toMatchObject(bad); for (const b of [{}, { phone: 'x'.repeat(31) }]) expect(await send(alerts, 'phone', b as never)).toMatchObject(bad); expect(f.phone).toHaveBeenCalledTimes(2); });
});
