import { test, expect, type Page } from '@playwright/test';
import { appSaved, goTrulyOffline } from './offline';

/** BM-42 (L1131): something shared from another app goes to his journal's box, on this phone only. The phone sends a share as a form post, so the test does too. */
const share = async (page: Page, fields: Record<string, string>) => {
  await page.evaluate((f) => {
    const form = Object.assign(document.createElement('form'), { method: 'POST', action: '/journal/shared', enctype: 'multipart/form-data' });
    for (const [name, value] of Object.entries(f)) form.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }));
    document.body.append(form); form.submit();
  }, fields);
  await page.waitForURL(/\/journal$/);
};
const box = (page: Page) => page.locator('#entry');

test('it is added after his unsaved words, never sent, and he can leave it out or save it', async ({ page, context }) => {
  const sent: string[] = [];
  await page.goto('/journal'); await appSaved(page);
  await box(page).fill('My own line.');
  await page.waitForTimeout(600);
  context.on('request', (r) => { if (!r.serviceWorker() && r.isNavigationRequest()) return; if (/stone/.test(r.postData() ?? '') || /stone/.test(decodeURIComponent(r.url()))) sent.push(r.url()); });
  await share(page, { title: 'A song', text: 'A man is not a stone.', url: 'https://example.com/song' });
  await expect(box(page)).toHaveValue('My own line.\nA song\nA man is not a stone.\nhttps://example.com/song');
  await expect(page.locator('#journal-status')).toHaveText('What you shared is in the box. Save it, or leave it out.');
  await page.getByRole('button', { name: 'Leave out what I shared' }).click();
  await expect(box(page)).toHaveValue('My own line.');
  await expect(box(page)).toBeFocused();
  await share(page, { text: 'A man is not a stone.' });
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.locator('.text')).toContainText('A man is not a stone.');
  await expect(page.getByRole('button', { name: 'Leave out what I shared' })).toHaveCount(0);
  expect(sent, 'nothing of it left the phone').toEqual([]);
  // it is handed over once: opening the page again finds nothing, and says so
  await page.goto('/journal?shared=1');
  await expect(page.locator('#journal-status')).toContainText('did not arrive');
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).not.toContain('stone');
});

test('it works with no signal', async ({ page, context, browserName }) => {
  await page.goto('/journal'); await appSaved(page);
  await goTrulyOffline(context, page, browserName);
  await share(page, { text: 'Kept with no signal.' });
  await expect(box(page)).toHaveValue('Kept with no signal.');
});
