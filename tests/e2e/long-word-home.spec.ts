import { test, expect } from '@playwright/test';
import { settled } from './targets';

/** L1541: a man can write one very long word (a link, a row of letters). On Home every letter of it stays on a small phone's screen. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
for (const scale of [1, 2]) test(`Home, 320 px, text at ${scale * 100}%: a very long word in a post breaks, and none of it is cut off`, async ({ page, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const words = `long word ${Math.random().toString(36).slice(2, 8)} ` + 'x'.repeat(80);
  const send = async (url: string, data: object) => (await page.request.post(url, { data, headers: { origin: new URL(baseURL!).origin } })).status(); // from outside the page: nothing it does while loading can stop this
  expect(await send('/api/auth/signup', { handle: 'lw_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  expect(await send('/api/posts', { roomId: 'father', body: words })).toBe(200);
  await page.addInitScript((t) => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: t })), scale);
  await page.goto('/?screen=home');
  const post = page.locator('.post .body', { hasText: words }); await expect(post).toBeVisible(); await settled(page);
  // where the ink ends, not where the box does: a word that runs out of its box leaves the box's own size as it was
  const got = await post.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); const box = e.getBoundingClientRect(); return { past: Math.max(0, Math.round(Math.max(...[...r.getClientRects()].map((q) => q.right)) - box.right)), cut: e.scrollWidth > e.clientWidth + 1, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
  expect(got).toEqual({ past: 0, cut: false, wide: 0 });
});
