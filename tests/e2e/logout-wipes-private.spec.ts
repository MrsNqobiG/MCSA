import { test, expect, type Page } from '@playwright/test';
import { leftOf } from './left';

/**
 * K4 (found by Knip: wipeAllPrivate had no caller). Log-out and account deletion must remove his encrypted journal and
 * goals from the phone at once (device storage policy, Gate 0.5; s24), not only later, the next time a store is opened.
 * Synthetic handle and passphrase only.
 */
async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const ok = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'lw_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status);
  expect(ok).toBe(200);
}
/** the browser's own list, as it is this moment: it waits for nothing */
const listed = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).sort());
const stores = (page: Page) => page.evaluate(async () => ((await indexedDB.databases?.()) ?? []).map((d) => d.name).filter((n) => /^mcsa-(journal|goals|courses|growth)(~\d)?$/.test(n ?? '')));

test('log-out removes the journal store from the phone at once', async ({ page, browserName }) => {
  await join(page);
  await page.goto('/journal');
  await page.getByLabel('Write what you want').fill('Synthetic line for the wipe test.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
  await page.goto('/better-man/courses/fatherhood-steady/complete?lesson=l1');
  await page.getByRole('button', { name: 'Mark it as finished' }).click();
  await expect(page.getByRole('button', { name: 'Yes', exact: true })).toBeEnabled(); // ticked
  await page.goto('/better-man/challenges/ch-walk');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText("You're in. Only this phone knows.");
  expect(await stores(page)).toEqual(expect.arrayContaining(['mcsa-journal', 'mcsa-courses', 'mcsa-growth']));
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await expect.poll(() => listed(page)).toContain('mcsa-queue');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  // leftOf waits for a delete that is still going on. Chromium has no reason to be late: everything is gone by the time he lands (F277)
  if (browserName === 'chromium') expect(await listed(page)).toEqual([]);
  await expect.poll(() => leftOf(page, /^mcsa-(journal|goals|courses|growth)/)).toEqual([]);
});
