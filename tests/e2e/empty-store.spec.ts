import { test, expect, type Page } from '@playwright/test';

/**
 * F133: an empty private store left on the phone (version 1, no tables). Firefox in CI left one after log-out three times
 * (dm.spec.ts F20: `[{"name":"mcsa-messages","version":1}] then version 1, no stores`). Whatever makes it, the app must not keep
 * it: a look removes it, and keeping something makes a whole store in its place. The store is made empty here by hand.
 */
const leaveEmpty = (page: Page, name: string) => page.evaluate((n) => new Promise<void>((ok, no) => {
  const r = indexedDB.open(n, 1); r.onsuccess = () => { r.result.close(); ok(); }; r.onerror = () => no(r.error);
}), name);
const listed = (page: Page, name: string) => page.evaluate(async (n) => (await indexedDB.databases()).filter((d) => d.name === n).length, name);
async function join(page: Page) {
  await page.goto('/help');
  const handle = 'es_' + Math.random().toString(36).slice(2, 10);
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
}

test('a look at an empty leftover store removes it', async ({ page, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  await join(page);
  await leaveEmpty(page, 'mcsa-journal');
  expect(await listed(page, 'mcsa-journal')).toBe(1);
  await page.goto('/journal'); // the page looks for his entries
  await expect(page.getByLabel('Write what you want')).toBeVisible();
  await expect.poll(() => listed(page, 'mcsa-journal')).toBe(0);
});

test('keeping something where an empty store was left makes a whole one, and his words are saved', async ({ page, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  await join(page);
  await page.goto('/journal');
  await expect(page.getByLabel('Write what you want')).toBeVisible();
  await leaveEmpty(page, 'mcsa-journal');
  await page.getByLabel('Write what you want').fill('A synthetic line.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
  await page.reload();
  await expect(page.locator('main')).toContainText('A synthetic line.');
});

/** F326: the first tab knew its draft by a number; the journal made anew gave that number to his next entry, and the first tab deleted it. */
test('a draft open in one tab, the whole journal deleted in another: what he writes next stays', async ({ page, context, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  await join(page);
  const other = await context.newPage(), box = (p: Page) => p.getByLabel('Write what you want'), save = (p: Page) => p.getByRole('button', { name: 'Save to this phone' }).click();
  await page.goto('/journal'); await box(page).fill('Something he was still writing.'); await page.waitForTimeout(800); // the draft is kept
  await other.goto('/journal'); await expect(box(other)).toHaveValue('Something he was still writing.'); await box(other).fill('An old line.'); await save(other); await expect(other.getByRole('status')).toHaveText('Saved on this phone.');
  await page.waitForTimeout(400);
  await other.getByRole('button', { name: 'Delete my whole journal' }).click(); await other.getByRole('button', { name: "Yes, delete my journal" }).click();
  await expect(other.locator('main')).not.toContainText('An old line.');
  await box(other).fill('The words he writes next.'); await save(other); await expect(other.getByRole('status')).toHaveText('Saved on this phone.');
  await box(page).fill('Finished in the first tab.'); await page.waitForTimeout(800); await save(page); await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
  await other.reload(); await other.waitForTimeout(800);
  await expect(other.locator('main')).toContainText('Finished in the first tab.'); await expect(other.locator('main')).toContainText('The words he writes next.');
});
