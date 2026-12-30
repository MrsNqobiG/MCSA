// N29 / HP-26 / HP-28 bookings: behaviour of the client module that reads and cancels through the existing /api/bookings
// (rewritten 19 Dec 2026 from Gemini's batch 02 part 2 tests, whose sponsor-code, SMS-reminder and first-question
// helpers were dropped with their screens). Uses a fake fetch: no network.
import { describe, it, expect, vi } from 'vitest';
import {
  BOOKINGS_FLOW,
  buildCalendarIcs,
  canCancel,
  cancelMyBooking,
  cleanBookings,
  loadMyBookings,
  statusLabel,
  bookingLine, canRate, namesAPro, when
} from '../../src/lib/bookings-flow.js';

const row = { id: 'b1', expertHandle: 'Expert_demo', mode: 'Call', day: 'Thu', time: '10:00', startsAt: '2026-12-24T08:00:00.000Z', status: 'requested', createdAt: 'x' };
const reply = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

describe('bookings client (N29, HP-26, HP-28)', () => {
  it('never calls a booking confirmed unless the server says so', () => {
    expect(statusLabel('requested')).toBe(BOOKINGS_FLOW.statusLabels.requested);
    expect(statusLabel('confirmed')).toBe(BOOKINGS_FLOW.statusLabels.confirmed);
    expect(statusLabel('weird')).toBe(BOOKINGS_FLOW.statusLabels.requested);
  });

  it('only requested or confirmed bookings can be cancelled', () => {
    expect(canCancel({ status: 'requested' })).toBe(true);
    expect(canCancel({ status: 'confirmed' })).toBe(true);
    expect(canCancel({ status: 'declined' })).toBe(false);
    expect(canCancel({ status: 'cancelled' })).toBe(false);
  });

  it('drops malformed rows from the server answer', () => {
    const out = cleanBookings([row, { id: 5, status: 'requested' }, { id: 'b2', status: 'hacked' }, null, { ...row, id: 'b3', startsAt: 'not a date' }]);
    expect(out.map((b) => b.id)).toEqual(['b1', 'b3']);
    expect(out[1].startsAt).toBeNull();
    expect(cleanBookings('nope')).toEqual([]);
  });

  it('F21: a passed time never reads as still to come, and the shown day and time are the real ones in South Africa', () => {
    const [b] = cleanBookings([{ ...row, day: 'Thu 18', time: '08:00', startsAt: '2026-12-24T08:00:00Z', status: 'requested', rating: 'five', chips: ['on_time', 'x'] }]);
    const before = Date.parse('2026-12-24T07:59:00Z'), after = Date.parse('2026-12-24T08:00:00Z');
    expect(when(b)).toBe('Thu, 24 Dec, 10:00');
    expect(b).toMatchObject({ rating: null, chips: ['on_time'], askFirst: false });
    expect(bookingLine(b, before)).toBe(BOOKINGS_FLOW.statusLabels.requested);
    expect(bookingLine(b, after)).toBe(BOOKINGS_FLOW.past.requested);
    expect(bookingLine({ ...b, status: 'confirmed' }, after)).toBe(BOOKINGS_FLOW.past.confirmed);
    expect([bookingLine({ ...b, offered: true }, before), bookingLine({ ...b, offered: true }, after)]).toEqual([BOOKINGS_FLOW.statusLabels.offered, BOOKINGS_FLOW.past.offered]); // L841
    expect(canRate({ ...b, status: 'confirmed' }, before)).toBe(false);
    expect(canRate({ ...b, status: 'confirmed' }, after)).toBe(true);
    expect(canRate(b, after)).toBe(false);
  });

  it('loads: ok, signed out, server error, and a timeout are told apart (an error is never an empty list)', async () => {
    expect(await loadMyBookings(() => reply(200, { ok: true, bookings: [row] }))).toEqual({ state: 'ok', bookings: [expect.objectContaining({ id: 'b1', status: 'requested' })] });
    expect(await loadMyBookings(() => reply(401, { ok: false, reason: 'signed_out' }))).toEqual({ state: 'signed_out' });
    expect(await loadMyBookings(() => reply(500, { ok: false }))).toEqual({ state: 'error' });
    expect(await loadMyBookings(() => Promise.reject(new TypeError('offline')))).toEqual({ state: 'error' });
    const hang = (_u: string, init?: RequestInit) => new Promise<Response>((_, rej) => init?.signal?.addEventListener('abort', () => rej(new Error('aborted'))));
    expect(await loadMyBookings(hang, 20)).toEqual({ state: 'error' });
  });

  it('cancel posts { cancel: id } and reports success only when the server does', async () => {
    const f = vi.fn((_u: string, _i?: RequestInit) => reply(200, { ok: true }));
    expect(await cancelMyBooking(f, 'b1')).toEqual({ ok: true });
    const init = f.mock.calls[0][1]!;
    expect(f.mock.calls[0][0]).toBe('/api/bookings');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ cancel: 'b1' });
    expect(await cancelMyBooking(() => reply(400, { ok: false, reason: 'not_yours_or_done' }), 'b1')).toEqual({ ok: false, reason: 'not_yours_or_done' });
    expect(await cancelMyBooking(() => Promise.reject(new TypeError('offline')), 'b1')).toEqual({ ok: false, reason: 'network' });
    // an answer he can't read may still have been saved: never "nothing changed"
    expect(await cancelMyBooking(() => reply(500, { ok: false, reason: 'server' }), 'b1')).toEqual({ ok: false, reason: 'network' });
    expect(await cancelMyBooking(async () => new Response('{"ok":tr'), 'b1')).toEqual({ ok: false, reason: 'network' });
  });

  it('the calendar file is neutral: no name, no health words, no invented end time, no header injection', () => {
    const ics = buildCalendarIcs({ uid: 'b1\r\nATTENDEE:x', start: row.startsAt }, new Date('2026-12-19T00:00:00Z'))!;
    expect(ics).toContain('DTSTART:20261224T080000Z');
    expect(ics).toContain('SUMMARY:MCSA appointment');
    expect(ics).toContain('UID:b1ATTENDEEx@mcsa.local');
    expect(ics).not.toMatch(/Expert_demo|DTEND|ATTENDEE:/);
    expect(buildCalendarIcs({ uid: 'b1', start: null })).toBeNull();
  });

  it('HP-30: his words never carry the name of a professional he booked, however it is written', () => {
    const pros = ['Dr_Naledi_K', 'Expert_demo', 'Sam-07'];
    for (const t of ['I saw Dr Naledi K', 'naledi helped me', 'NALEDI!', 'I saw @Dr_Naledi_K', 'expert demo was good', 'thanks sam 07']) expect(namesAPro(t, pros), t).toBe(true);
    for (const t of ['Talking to someone helped me.', 'An expert helped me', 'the doctor listened', 'same time next week', '']) expect(namesAPro(t, pros), t).toBe(false);
    expect(namesAPro('Naledi', [])).toBe(false);
    expect(namesAPro('I saw Tom', ['Tom'])).toBe(true); expect(namesAPro('tomorrow', ['Tom'])).toBe(false);
  });
});
