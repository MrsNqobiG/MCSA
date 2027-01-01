import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';

/** F517 (N14): his name card and his picks came after the room switches and pushed them down, so a tap could put the wrong room on his profile. Needs the database. */
test('nothing on "Edit profile" moves once it is there, in whatever order the answers come', async ({ page, baseURL }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 });
  const headers = { origin: baseURL! };
  expect((await page.request.post('/api/auth/signup', { headers, data: { handle: 'ps_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBe(true);
  for (const roomId of ['father', 'money']) expect((await page.request.post('/api/rooms/join', { headers, data: { roomId } })).ok(), roomId).toBe(true);
  // the rooms answer first, his picks next, his name last
  const free: Record<string, () => void> = {}, hold = async (url: RegExp, name: string) => { const wait = new Promise<void>((ok) => { free[name] = ok; }); await page.route(url, async (r) => { await wait; await r.continue(); }); };
  await hold(/\/api\/me(\?|$)/, 'me'); await hold(/\/api\/profile\/details/, 'picks');
  let rooms = false; page.on('response', (r) => { if (/\/api\/rooms/.test(r.url())) rooms = true; });
  await page.goto('/profile/edit'); await expect(page.locator('main')).toHaveAttribute('data-state', 'ok'); expect(rooms).toBe(true); await page.evaluate(() => document.fonts.ready.then(() => null));
  const press = page.locator('main :is(a, button, select, input)'), where = () => press.evaluateAll((all) => Object.fromEntries(all.map((e) => [`${e.textContent!.trim()}|${(e as HTMLInputElement).value ?? ''}|${e.getAttribute('href') ?? ''}`, Math.round(e.getBoundingClientRect().top + scrollY)])));
  const seen: Record<string, number> = await where(); expect(Object.keys(seen).length).toBeGreaterThanOrEqual(3);
  for (const name of ['picks', 'me']) {
    free[name](); await page.waitForTimeout(700); const now = await where(); // moved is measured, so a moment for it to land is enough
    for (const [what, top] of Object.entries(seen)) expect(now[what], `${what} after ${name}`).toBe(top);
    Object.assign(seen, now);
  }
  const sw = page.getByRole('switch').first(); await expect(sw).toBeVisible(); // and everything is there in the end
  await expect(page.getByLabel('Province')).toBeVisible(); await expect(page.getByLabel('Your handle and avatar')).toBeVisible();
  const was = await sw.getAttribute('aria-checked'); await sw.click(); await expect(sw).not.toHaveAttribute('aria-checked', was!); await expect(page.getByText(/^Saved\. .+: (on|off)\.$/)).toBeVisible();
});
