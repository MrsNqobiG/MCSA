import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F428 (X-21) — the words of look-backs from before F16 are his only copy: deleting them asks first and says what goes. Synthetic words only. */
test.use({ viewport: { width: 320, height: 640 }, contextOptions: { reducedMotion: 'reduce' } });
const WORDS = 'synthetic: I called my brother';

test('his earlier look-backs go only after he says yes, and his goals stay', async ({ page }) => {
  await page.goto('/better-man/plans/new');
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.waitForURL(/started=1$/);
  await expect(page.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
  // an old record as the app wrote it then: no page writes words there any more
  await page.evaluate(async (worked) => {
    const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const name = (await indexedDB.databases()).find((d) => d.name!.startsWith('mcsa-goals'))!.name!, db = await done(indexedDB.open(name));
    const key = await done(db.transaction('keys').objectStore('keys').get('k')) as CryptoKey, iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify({ kind: 'lookback', lb: { day: '2026-10-25', worked } }))));
    await done(db.transaction('entries', 'readwrite').objectStore('entries').add({ iv, ct })); db.close();
  }, WORDS);

  const main = page.locator('main[data-screen-code="N91"]'), open = async () => { await page.goto('/goals'); await main.getByText('Your earlier look-backs').click(); };
  await open();
  await expect(main).toContainText(WORDS);
  await main.getByRole('button', { name: 'Delete them' }).click();
  await expect(main.locator('#confirm-q')).toBeFocused();
  await expect(main.locator('#confirm-q')).toHaveText("Delete these words? They can't be brought back.");
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await main.getByRole('button', { name: 'Keep them' }).click();
  await expect(main.getByRole('button', { name: 'Delete them' })).toBeFocused();
  await open();
  await expect(main, 'one press deleted nothing').toContainText(WORDS);
  await main.getByRole('button', { name: 'Delete them' }).click();
  await main.getByRole('button', { name: 'Yes, delete them' }).click();
  await expect(main.getByRole('status')).toHaveText('Your earlier look-backs are deleted.');
  await page.goto('/goals');
  await expect(main).toContainText('Walk every morning');
  await expect(main).not.toContainText('Your earlier look-backs');
});
