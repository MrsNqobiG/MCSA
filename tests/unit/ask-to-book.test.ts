// L968: no clear answer to a request for a session. His bookings are read before anything is said, and before another is sent.
import { describe, it, expect } from 'vitest';
import { askToBook, type Ask } from '../../src/lib/phone-errands';

const b: Ask = { expertHandle: 'Pro_1', mode: 'Call', day: 'Thu 12', time: '10:00', at: '2026-11-12T08:00:00.000Z' };
const other: Ask = { ...b, time: '12:00', at: '2026-11-12T10:00:00.000Z' };
const row = (x: Ask, o = {}) => ({ id: '11111111-1111-4111-8111-111111111111', expertHandle: x.expertHandle, mode: 'Call', day: x.day, time: x.time, startsAt: x.at, status: 'requested', ...o });
type Post = 'lost' | { status: number; json: unknown };
function server(post: Post, list: unknown[] | 'lost') {
  const posts: unknown[] = [];
  const f = (async (_u: string, init?: RequestInit) => {
    if (init?.method === 'POST') { posts.push(JSON.parse(String(init.body))); if (post === 'lost') throw new TypeError('network'); return new Response(JSON.stringify(post.json), { status: post.status }); }
    if (list === 'lost') throw new TypeError('network');
    return new Response(JSON.stringify({ ok: true, bookings: list }));
  }) as unknown as typeof fetch;
  return { f, posts };
}

describe('askToBook', () => {
  it('a clear yes, and a clear no, are passed on', async () => {
    expect(await askToBook(server({ status: 200, json: { ok: true } }, []).f, b, null)).toEqual({ ok: true });
    expect(await askToBook(server({ status: 400, json: { ok: false, reason: 'other_date' } }, []).f, b, null)).toEqual({ reason: 'other_date' });
  });
  for (const [what, post] of [['no answer', 'lost'], ['a server fault', { status: 500, json: { message: 'Internal Error' } }]] as [string, Post][]) {
    it(`${what}: saved after all, not saved, and not known are three different answers`, async () => {
      const yes = await askToBook(server(post, [row(b)]).f, b, null);
      expect(yes).toMatchObject({ see: true }); expect(yes.say).toContain('your request is there'); expect(yes.unsure).toBeUndefined();
      const no = await askToBook(server(post, [row(b, { status: 'cancelled' }), row(other)]).f, b, null);
      expect(no.say).toContain("it wasn't booked. Try again."); expect(no.unsure).toEqual(b);
      const unknown = await askToBook(server(post, 'lost').f, b, null);
      expect(unknown).toMatchObject({ see: true, unsure: b }); expect(unknown.say).toContain("we can't say if that was saved");
    });
  }
  it('pressing again after no answer looks first: nothing is sent when it is there, or when that is not known', async () => {
    const there = server({ status: 200, json: { ok: true } }, [row(b)]);
    expect((await askToBook(there.f, b, b)).say).toContain('your request is there');
    const e = await askToBook(there.f, other, b); // he picked another time meanwhile: never a second booking he does not know of
    expect(e.say).toMatch(/Your request from before did arrive: .*12 Nov.*10:00.*sent nothing new/); expect(e.see).toBe(true);
    expect(there.posts).toEqual([]);
    const dark = server({ status: 200, json: { ok: true } }, 'lost');
    expect(await askToBook(dark.f, other, b)).toMatchObject({ see: true, unsure: b });
    expect(dark.posts).toEqual([]);
    const free = server({ status: 200, json: { ok: true } }, []);
    expect(await askToBook(free.f, other, b)).toEqual({ ok: true });
    expect(free.posts).toHaveLength(1);
  });
  it('"taken" by his own request is not "somebody else took it"', async () => {
    const taken: Post = { status: 400, json: { ok: false, reason: 'slot_taken' } };
    expect((await askToBook(server(taken, [row(b)]).f, b, null)).say).toContain('your request is there');
    expect(await askToBook(server(taken, []).f, b, null)).toEqual({ reason: 'slot_taken' });
    expect(await askToBook(server(taken, 'lost').f, b, null)).toEqual({ reason: 'slot_taken' });
  });
});
