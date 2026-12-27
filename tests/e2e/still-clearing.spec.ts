import { test, expect, type Page } from '@playwright/test';

/** L1118: a page that cannot open because this phone is still clearing the last log-out says that, and does not blame the browser.
 *  The clearing is held up on purpose: another page keeps the store open, so its delete has to wait. */
test.use({ serviceWorkers: 'block' });
const WORDS = 'This phone is still finishing the last log-out. Try again in a moment.';
const PAGES: [string, string][] = [
  ['/goals', 'mcsa-goals'], ['/journal', 'mcsa-journal'], ['/better-man', 'mcsa-goals'], ['/better-man/plans', 'mcsa-goals'], ['/better-man/plans/1', 'mcsa-goals'],
  ['/better-man/plans/1/journal', 'mcsa-goals'], ['/better-man/plans/done?plan=1', 'mcsa-goals'], ['/better-man/tools/patterns', 'mcsa-growth'],
  ['/better-man/lookback', 'mcsa-growth'], ['/better-man/challenges', 'mcsa-growth']
];
const main = (page: Page) => page.locator('main').first();

async function heldUp(page: Page, stores: string[]) {
  const holder = await page.context().newPage(); await holder.goto('/help');
  await holder.evaluate((names) => Promise.all(names.map((n) => new Promise<void>((ok) => { const r = indexedDB.open(n); r.onsuccess = () => { ((window as unknown as { held: IDBDatabase[] }).held ??= []).push(r.result); ok(); }; }))), stores);
  await holder.evaluate((names) => { for (const n of names) localStorage.setItem('mcsa.left.' + n, 'x'); localStorage.setItem('mcsa.begun.v1', '1'); localStorage.setItem('mcsa.out.v1', 'w'); }, stores);
  return holder;
}

test('every page that keeps his things here gives the real reason, and opens once the clearing is over', async ({ page }) => {
  test.setTimeout(150_000);
  const holder = await heldUp(page, ['mcsa-goals', 'mcsa-journal', 'mcsa-growth', 'mcsa-courses']);
  for (const [path] of PAGES) {
    await page.goto(path);
    await expect(main(page), path).toContainText(WORDS, { timeout: 15_000 });
    await expect(main(page), path).not.toContainText(/browser won't/);
  }
  await holder.close();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.out.v1')), { timeout: 20_000 }).toBeNull();
  await page.goto('/goals');
  await expect(main(page)).toContainText('goal'); await expect(main(page)).not.toContainText(WORDS);
});

test('lessons and a solo challenge give the real reason too', async ({ page }) => {
  test.setTimeout(90_000);
  await heldUp(page, ['mcsa-growth', 'mcsa-courses']);
  for (const [list, link] of [['/better-man/challenges', 'a[href^="/better-man/challenges/"]'], ['/better-man/courses', 'a[href^="/better-man/courses/"]']]) {
    await page.goto(list); const href = await main(page).locator(link).first().getAttribute('href');
    await page.goto(href!); await expect(main(page), href!).toContainText(WORDS, { timeout: 15_000 });
    await expect(main(page), href!).not.toContainText(/browser won't/);
  }
});

test('a browser that keeps nothing is still told so: nothing is owed', async ({ page }) => {
  await page.addInitScript(() => { indexedDB.open = () => { throw new Error('blocked'); }; indexedDB.databases = () => Promise.reject(new Error('blocked')); });
  await page.goto('/goals');
  await expect(main(page)).toContainText("This browser won't let the app keep anything on the phone", { timeout: 15_000 });
  await expect(main(page)).not.toContainText(WORDS);
});

test('the front page says it while it is so, then stops; the numbers are there all the while and help is one tap', async ({ page }) => {
  test.setTimeout(60_000);
  const holder = await heldUp(page, ['mcsa-goals']);
  await page.goto('/');
  const line = page.locator('[data-saving]');
  await expect(line).toHaveText(WORDS, { timeout: 15_000 });
  await expect(page.locator('[data-action="goHelp"]').first()).toBeEnabled();
  await holder.close();
  await expect(line).not.toHaveText(WORDS, { timeout: 20_000 });
  await page.goto('/help'); await expect(page.locator('body')).not.toContainText('last log-out');
});
