import { test, expect, type Page } from '@playwright/test';
/** F331: "Your week" shows what the server knows at once, also when the phone is slow to say which Plan steps he did, and says so meanwhile. */
test.use({ timezoneId: 'Africa/Johannesburg', serviceWorkers: 'block' });
const send = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
const COMING = '[data-plans-coming]', week = (page: Page, k: string) => page.locator(`[data-week="${k}"]`);
test.beforeEach(async ({ page, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/help'); expect(await send(page, '/api/auth/signup', { handle: 'wk_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
});
/** an empty store of goals, and another tab that holds the turn to clear it: the slow case that was measured (about 5 seconds) */
async function slowPhone(page: Page) {
  const other = await page.context().newPage(); await other.goto('/help/numbers');
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-goals'); r.onsuccess = () => { r.result.close(); ok(); }; }));
  await other.evaluate(() => { void navigator.locks.request('mcsa-repair|mcsa-goals', () => new Promise(() => {})); }); return other;
}
test('a slow phone: his day stands there at once, the Plan steps are said to be coming, and nothing calls it a quiet week meanwhile', async ({ page }) => {
  expect(await send(page, '/api/posts', { roomId: 'father', body: 'here today' })).toBe(200); await slowPhone(page);
  const t = Date.now(); await page.goto('/majita/week'); await expect(week(page, 'days')).toHaveText('1', { timeout: 3000 }); const at = Date.now() - t;
  await expect(page.locator(COMING)).toBeVisible(); await expect(week(page, 'steps')).not.toHaveText('0'); await expect(page.locator('[data-quiet-week]')).toHaveCount(0);
  await expect(page.locator(COMING)).toHaveCount(0, { timeout: 15_000 }); console.log(`WEEK server part ${at} ms, whole ${Date.now() - t} ms`); await expect(week(page, 'steps')).toHaveText('0'); await expect(week(page, 'days')).toHaveText('1');
});
test('a slow phone and an empty week: it is called quiet only once the phone has answered', async ({ page }) => {
  await slowPhone(page); await page.goto('/majita/week'); await expect(page.locator(COMING)).toBeVisible({ timeout: 3000 }); await expect(page.locator('[data-quiet-week]')).toHaveCount(0);
  await expect(page.locator('[data-quiet-week]')).toBeVisible({ timeout: 15_000 }); await expect(page.locator(COMING)).toHaveCount(0);
});
test('a phone that answers in time: one answer, no word about waiting', async ({ page }) => {
  await page.addInitScript(() => { new MutationObserver(() => { if (document.querySelector('[data-plans-coming]')) (window as any).said = true; }).observe(document, { subtree: true, childList: true }); });
  await page.goto('/majita/week'); await expect(page.locator('[data-quiet-week]')).toBeVisible(); expect(await page.evaluate(() => (window as any).said ?? false)).toBe(false);
});
