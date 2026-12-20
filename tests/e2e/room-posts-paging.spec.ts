import { test, expect } from '@playwright/test';

/**
 * F-08 (corrector B, 20 Dec): /api/rooms/[id]/posts sent a room's OLDEST 100 posts; past 100 a new post was on no screen.
 * Now it sends one page of the newest, newest first, with `next` (the cursor for ?before=, older) — the /moderate shape.
 * A forged cursor is a plain 400, never a server error. The module's paging is proven in tests/tier1/room-posts-paging.test.ts.
 */
test('a room\'s posts come newest first, his new post included; a forged page cursor is a plain 400', async ({ page }) => {
  await page.goto('/help');
  const handle = 'rp_' + Math.random().toString(36).slice(2, 10);
  const out = await page.evaluate(async (h) => {
    const su = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
    if (su.status !== 200) return { error: 'signup ' + su.status };
    const ids: string[] = [];
    for (let i = 0; i < 2; i++) {
      const r = await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body: `synthetic room paging post ${i}` }) });
      if (r.status !== 200) return { error: 'post ' + r.status };
      ids.push((await r.json()).postId);
    }
    const list = await (await fetch('/api/rooms/father/posts')).json();
    const bad = await fetch('/api/rooms/father/posts?before=nonsense');
    const forged = await fetch('/api/rooms/father/posts?before=' + encodeURIComponent('2026-13-45T99:99:99.000000Z|00000000-0000-4000-8000-000000000000'));
    return { ids, list, bad: bad.status, forged: forged.status };
  }, handle);
  expect(out.error, 'sign-up and posts answered 200').toBeUndefined();
  const ids = out.ids as string[];
  const list = out.list as { ok: boolean; posts: { id: string; createdAt: string }[]; next: string | null };
  expect(list.ok).toBe(true);
  expect(list.posts.slice(0, 2).map((p) => p.id), 'his two new posts are the newest, newest first').toEqual([ids[1], ids[0]]);
  const stamps = list.posts.map((p) => p.createdAt);
  expect([...stamps].sort().reverse()).toEqual(stamps);
  expect('next' in list).toBe(true);
  expect(out.bad).toBe(400);
  expect(out.forged).toBe(400);
});
