import { test, expect } from '@playwright/test';

/** F236 — a professional nobody has checked yet reads nothing a man wrote (CLAUDE.md §4). Asked of the real server, path by path; help, his own data and his file stay open. */
test('before his check the community is closed on the server, and help is not', async ({ page, browser, baseURL }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const headers = { origin: baseURL! }, handle = 'aw_' + Math.random().toString(36).slice(2, 9), up = (r: string, h: string) => ({ headers, data: { handle: h, passphrase: 'correct horse battery', role: r, acks: [true, true, true], consents: [true, false, false, false] } });
  expect((await page.request.post('/api/auth/signup', up('expert', handle))).ok()).toBeTruthy();
  for (const p of ['/api/feed', '/api/rooms/father/posts', '/api/firesides', '/api/dm', '/api/wins', '/api/shoutouts', '/api/search?q=a']) { const r = await page.request.get(p); expect(r.status(), p).toBe(403); expect((await r.json()).reason, p).toBe('not_checked'); }
  const post = await page.request.post('/api/posts', { headers, data: { roomId: 'father', body: 'synthetic' } }); expect(post.status()).toBe(403);
  for (const p of ['/', '/?screen=home', '/firesides', '/wins', '/majita/map', '/crews']) { await page.goto(p); await expect(page, p).toHaveURL(/\/expert\/check$/); }
  for (const p of ['/help', '/settings/about', '/settings/contact', '/?screen=privacy', '/?screen=pro2', '/expert/notice', '/api/me', '/api/expert/status']) expect((await page.request.get(p, { maxRedirects: 0 })).status(), p).toBe(200);
  const man = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await man.request.post('/api/auth/signup', up('member', handle + 'm'))).ok()).toBeTruthy(); expect((await man.request.get('/api/feed')).status(), 'a man reads the wall').toBe(200); await man.close();
});
