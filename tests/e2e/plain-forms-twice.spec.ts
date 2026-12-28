import { test, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';

/** F393: on a page with no app code, a second press while the first is on its way sent the form twice. */
test('a second press while the form is on its way sends nothing more; the next press on the new page is his again', async ({ page, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  expect((await page.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'pt_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).status()).toBe(200);
  await page.goto('/profile/aims'); await page.waitForLoadState(); const save = page.locator('main form button').last(), posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST') posts.push(r.url()); });
  // the save's own answer takes 2 seconds; the page itself presses again every 100 ms (Playwright would wait for the new page first)
  await page.route('**/profile/aims**', async (r) => { if (r.request().method() === 'POST') await new Promise((ok) => setTimeout(ok, 2000)); await r.continue(); });
  await page.locator('main input[type="checkbox"]').first().check();
  await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLButtonElement>('main form button')].at(-1)!; b.click(); setInterval(() => { b.click(); sessionStorage.setItem('again', String(Number(sessionStorage.getItem('again') ?? 0) + 1)); sessionStorage.setItem('busy', b.getAttribute('aria-busy') ?? ''); }, 100); });
  await expect(page.getByRole('status')).toContainText('Saved', { timeout: 15_000 }); expect(posts).toHaveLength(1);
  expect(await page.evaluate(() => [Number(sessionStorage.getItem('again')) > 3, sessionStorage.getItem('busy')])).toEqual([true, 'true']); // it did press again, and the button said it was busy
  await save.click(); await expect.poll(() => posts.length).toBe(2); await expect(page.getByRole('status')).toContainText('Saved');
});
