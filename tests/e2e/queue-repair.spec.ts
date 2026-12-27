import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * F163: an empty mcsa-queue left on the phone (version 1, no tables), as F133 found for the private stores. In it nothing could be
 * kept, so "I'm not safe" pressed with no signal was lost when he closed the app. Whatever makes it, the queue must mend it, without
 * ever deleting: a delete could take a request another tab has just kept. The store is made empty here by hand.
 */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const STATUS = '[data-host="ticket-status"]';

const leaveEmpty = (page: Page) => page.evaluate(() => new Promise<void>((ok, no) => {
  const d = indexedDB.deleteDatabase('mcsa-queue');
  d.onerror = () => no(d.error);
  d.onsuccess = () => { const r = indexedDB.open('mcsa-queue', 1); r.onsuccess = () => { r.result.close(); ok(); }; r.onerror = () => no(r.error); };
}));
/** the tables there, and how many writes wait; never makes the store */
const store = (page: Page) => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue')) return { tables: ['no store'], kept: 0 };
  return new Promise<{ tables: string[]; kept: number }>((ok, no) => {
    const r = indexedDB.open('mcsa-queue');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const db = r.result, tables = [...db.objectStoreNames];
      if (!tables.includes('items')) { db.close(); ok({ tables, kept: 0 }); return; }
      const c = db.transaction('items').objectStore('items').count();
      c.onsuccess = () => { db.close(); ok({ tables, kept: c.result }); };
    };
  });
});
const open = async (page: Page, screen: string) => {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await page.waitForTimeout(300);
};
async function join(page: Page) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const handle = 'qr_' + Math.random().toString(36).slice(2, 10);
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle)).toBe(200);
}
async function press(page: Page) {
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible({ timeout: 1000 }); // the repair never holds them up
}

test('"I\'m not safe" with no signal is kept where an empty store was left, and goes after the app was closed', async ({ page, context }) => {
  await join(page);
  await leaveEmpty(page);
  await open(page, 'crisis');
  await context.setOffline(true);
  await press(page);
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  expect((await store(page)).kept).toBe(1);
  await page.close(); // only the kept copy is left
  await context.setOffline(false);
  const later = await context.newPage();
  const landed = later.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200);
  await later.goto('/?screen=home');
  await landed;
  await expect.poll(() => store(later)).toEqual({ tables: ['items', 'keys'], kept: 0 });
});

test('two tabs mend it at the same moment: both requests are kept, neither is wiped', async ({ page, context }) => {
  await join(page);
  await open(page, 'crisis');
  const other = await context.newPage();
  await open(other, 'crisis');
  await leaveEmpty(page);
  await context.setOffline(true);
  await Promise.all([press(page), press(other)]);
  for (const p of [page, other]) await expect(p.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  expect((await store(page)).kept).toBe(2);
});

test('another tab that will not let go of the empty store cannot hold up his request', async ({ page, context }) => {
  await join(page);
  await open(page, 'crisis');
  await leaveEmpty(page);
  const holder = await context.newPage();
  await holder.goto('/help');
  await holder.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { (window as unknown as { held: IDBDatabase }).held = r.result; ok(); }; }));
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200, { timeout: 5000 });
  await press(page);
  await landed;
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
});

test('a look at an empty store: nothing waits, he is told so, and the look changes nothing', async ({ page }) => {
  await join(page);
  await open(page, 'home');
  await page.goto('/help'); // no app code here: only the look below touches the store
  await leaveEmpty(page);
  await page.goto('/settings/waiting');
  await expect(page.getByText('Nothing is waiting on this phone.')).toBeVisible();
  expect((await store(page)).tables).toEqual([]);
});
