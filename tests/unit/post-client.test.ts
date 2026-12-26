import { describe, it, expect, vi } from 'vitest';
import { ago, whyNot, loadPost, reply, editWords, switchReplies, showCounts, removePost, react, save, askRally } from '../../src/lib/post-client';

const answer = (status: number, body: unknown) => vi.fn(async (_url: string, _init?: RequestInit) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
const f = (m: ReturnType<typeof answer>) => m as unknown as typeof fetch;

describe('F1: the phone never says done before the server did', () => {
  it('each action goes to its own address with its own words, with a timeout', async () => {
    const m = answer(200, { ok: true });
    await reply(f(m), { id: 'p', roomId: 'father' }, 'hi');
    await editWords(f(m), 'p', 'new', 'old');
    await switchReplies(f(m), 'p', 'closed');
    await showCounts(f(m), 'p', true);
    await removePost(f(m), 'p');
    await react(f(m), 'p', 'respect', true);
    await save(f(m), 'p', false);
    await askRally(f(m), 'p');
    expect(m.mock.calls.map(([u, i]) => [i!.method, u, i!.body ? JSON.parse(String(i!.body)) : null])).toEqual([
      ['POST', '/api/posts', { roomId: 'father', body: 'hi', parentId: 'p' }],
      ['PATCH', '/api/posts/p', { body: 'new', was: 'old' }],
      ['PATCH', '/api/posts/p', { replies: 'closed' }],
      ['PATCH', '/api/posts/p', { showCounts: true }],
      ['DELETE', '/api/posts/p', null],
      ['POST', '/api/posts/p/react', { kind: 'respect', on: true }],
      ['POST', '/api/saved', { postId: 'p', on: false }],
      ['POST', '/api/rally/p', { on: true }]
    ]);
    for (const [, i] of m.mock.calls) expect(i!.signal).toBeInstanceOf(AbortSignal);
  });

  it('only a yes from the server is a yes', async () => {
    expect(await removePost(f(answer(200, { ok: true, keptForReview: true })), 'p')).toEqual({ ok: true, body: { ok: true, keptForReview: true } });
    expect(await removePost(f(answer(404, { ok: false, reason: 'not_found' })), 'p')).toEqual({ ok: false, reason: 'not_found' });
    expect(await removePost(f(answer(502, '<html>bad gateway</html>')), 'p')).toEqual({ ok: false, reason: 'error' });
    expect(await removePost(f(answer(200, '<html>a proxy page</html>')), 'p')).toEqual({ ok: false, reason: 'error' });
    expect(await removePost((async () => { throw new TypeError('network'); }) as unknown as typeof fetch, 'p')).toEqual({ ok: false, reason: 'offline' });
  });

  it('a post that did not come is an error state, never an empty post', async () => {
    const post = { id: 'p', items: [] };
    expect(await loadPost(f(answer(200, { ok: true, post })), 'p')).toEqual({ state: 'ok', post });
    expect(await loadPost(f(answer(200, { ok: true })), 'p')).toEqual({ state: 'error' });
    expect(await loadPost(f(answer(401, { ok: false })), 'p')).toEqual({ state: 'signed_out' });
    expect(await loadPost(f(answer(404, { ok: false })), 'p')).toEqual({ state: 'not_found' });
    expect(await loadPost(f(answer(500, { ok: false })), 'p')).toEqual({ state: 'error' });
    const m = answer(200, { ok: true, post });
    await loadPost(f(m), 'a b', '2026-01-01T00:00:00Z_x');
    expect(m.mock.calls[0][0]).toBe('/api/posts/a%20b?after=2026-01-01T00%3A00%3A00Z_x');
  });

  it('says what did not happen, then one next step', () => {
    expect(whyNot('Not saved.', 'offline')).toBe("MCSA didn't answer, so we can't say if that went through. Check your signal and try again."); // nobody knows, so it never claims either way
    expect(whyNot('Not saved.', 'something new')).toBe('Not saved. Try again in a moment.');
  });

  it('times in plain words', () => {
    const now = Date.parse('2026-12-22T12:00:00Z'), at = (min: number) => ago(new Date(now - min * 60_000).toISOString(), now);
    expect([0, 1, 59, 60, 23 * 60 + 59, 24 * 60, 2 * 24 * 60, 6 * 24 * 60, 7 * 24 * 60].map(at)).toEqual(
      ['just now', '1 min ago', '59 min ago', '1 h ago', '23 h ago', 'yesterday', '2 days ago', '6 days ago', '15 December 2026']);
  });
});
