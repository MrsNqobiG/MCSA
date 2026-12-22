import { describe, it, expect } from 'vitest';
import { groupBookings } from '../../src/lib/bookings-flow.js';
import { areaFromStorage } from '../../src/lib/profile-settings.js';
import { change, loadMen } from '../../src/lib/blocks-client';

const NOW = Date.parse('2026-12-21T12:00:00Z');
const bk = (id: string, status: 'requested' | 'confirmed' | 'declined' | 'cancelled', startsAt: string | null, expertHandle = 'ex_' + id) =>
  ({ id, status, startsAt, expertHandle, mode: 'Text', day: 'Mon', time: '10:00', remindDay: false, remindHour: false, rating: null, chips: [], askFirst: false });
const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

const offline = (async () => { throw new Error('offline'); }) as unknown as typeof fetch;

describe('G28: recovered Gemini pages, batch 1', () => {
  it('PF-07: open future bookings come up; ended, cancelled and declined ones are past; only confirmed pros are listed, once', () => {
    const g = groupBookings([
      bk('1', 'requested', '2026-12-22T08:00:00Z'), bk('2', 'confirmed', '2026-12-20T08:00:00Z', 'ex_same'), bk('3', 'confirmed', null, 'ex_same'),
      bk('4', 'cancelled', '2026-12-22T08:00:00Z'), bk('5', 'declined', null)
    ], NOW);
    expect(g.coming.map((b) => b.id)).toEqual(['1', '3']);
    expect(g.past.map((b) => b.id)).toEqual(['2', '4', '5']);
    expect(g.pros).toEqual(['ex_same']);
  });

  it('ST-25: only a real province is read back; junk is "no area"', () => {
    expect(areaFromStorage('{"province":"Gauteng"}')).toBe('Gauteng');
    for (const raw of [null, '', 'x', 'null', '{}', '{"province":"Atlantis"}', '{"province":["Gauteng"]}']) expect(areaFromStorage(raw)).toBe('');
  });

  it('N37: a failure is never an empty list', async () => {
    expect(await loadMen(answer(200, { ok: true, me: 'me_x', handles: ['a', 3, 'b'] }), 'block')).toEqual({ state: 'ok', who: 'me_x', old: 0, men: [{ handle: 'a', waits: null }, { handle: 'b', waits: null }] });
    expect(await loadMen(answer(401, {}), 'block')).toEqual({ state: 'signed_out' });
    for (const bad of [answer(500, {}), answer(200, { ok: true }), offline]) expect(await loadMen(bad, 'block')).toEqual({ state: 'error' });
  });

  it('MS-14: "unblocked" only when the server says so', async () => {
    expect((await change(answer(200, { ok: true, blocked: false }), 'block', 'me_x', 'x', false)).state).toBe('done');
    expect((await change(answer(500, { ok: false }), 'block', 'me_x', 'x', false)).state).toBe('refused');
    expect((await change(offline, 'block', 'me_x', 'x', false)).state).toBe('unkept'); // no store here (Node): nobody can say
  });
});
