import { test, expect, type Page } from '@playwright/test';

/** F26: words that did not send in one Fireside go back in THAT Fireside's box and nowhere else; a saved line stays. Needs the database. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
const box = (page: Page) => page.locator('[data-screen-label="A10 Room"] input, [data-screen-label="A10 Room"] textarea').last();
const room = (page: Page) => page.locator('[data-screen-label="A10 Room"]');
async function openRoom(page: Page, name: string) {
  const list = page.locator('[data-screen-label="A11 Room discovery"]');
  if (!(await list.isVisible())) await page.locator('[data-action="tb.go"]', { hasText: /Rooms|Firesides/ }).click();
  await list.locator('[data-action="r.open"]', { hasText: name }).first().click();
}
async function join(page: Page) {
  await page.goto('/');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'ru_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/?screen=room&room=bmj');
  await expect(page.locator('.demo-chip')).toHaveCount(0);
}

test('private words that did not go stay in the Fireside he wrote them in, and can be tried again', async ({ page }) => {
  await join(page);
  let fail = () => {}; const held = new Promise<void>((ok) => { fail = ok; });
  await page.route('**/api/posts', async (r) => { if (r.request().method() !== 'POST') return r.continue(); await held; await r.abort(); });
  await box(page).fill('only for these men'); await room(page).getByRole('button', { name: 'Send' }).click();
  await expect(box(page)).toHaveValue('');
  await box(page).fill('and a second thought');
  await room(page).getByRole('button', { name: 'Back' }).click();
  await openRoom(page, 'Money & Work');
  await expect(room(page).getByRole('heading', { name: 'Money & Work' })).toBeVisible();
  fail();
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('Not posted');
  await page.getByRole('button', { name: 'Sharp' }).click();
  await expect(box(page)).toHaveValue(''); // nothing private lands here
  await room(page).getByRole('button', { name: 'Back' }).click();
  await openRoom(page, 'Better Man Journey');
  await expect(box(page)).toHaveValue('and a second thought'); // he was already writing: that is left alone
  const lost = room(page).getByRole('listitem').filter({ hasText: 'only for these men' });
  await expect(lost).toContainText('Not posted.');
  await expect(lost.getByRole('button', { name: 'Report' })).toHaveCount(0);
  await expect(lost.getByRole('button', { name: 'Remove' })).toBeVisible();
  await page.unroute('**/api/posts');
  await lost.getByRole('button', { name: 'Try again' }).click();
  await expect(lost).not.toContainText('Not posted.');
  await expect(lost.getByRole('button', { name: 'Replies' })).toBeVisible();
  await expect(lost).toHaveCount(1);
  // his box was empty: then the words simply go back in it
  await box(page).fill(''); await page.route('**/api/posts', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await box(page).fill('a third'); await room(page).getByRole('button', { name: 'Send' }).click();
  await expect(box(page)).toHaveValue('a third'); await expect(room(page).getByRole('listitem').filter({ hasText: 'a third' })).toHaveCount(0);
});

test('the same words twice: when the second does not go, the first one stays and can be opened', async ({ page }) => {
  await join(page);
  const words = 'said twice ' + Math.random().toString(36).slice(2, 8);
  const send = async () => { await box(page).fill(words); await room(page).getByRole('button', { name: 'Send' }).click(); };
  await send();
  await expect(room(page).getByText(words)).toHaveCount(1);
  await expect.poll(() => page.evaluate(async (w) => (await (await fetch('/api/rooms/bmj/posts')).json()).posts.filter((p: { body: string }) => p.body === w).length, words)).toBe(1);
  await page.route('**/api/posts', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await send();
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('Not posted');
  await page.getByRole('button', { name: 'Sharp' }).click();
  await expect(room(page).getByText(words)).toHaveCount(1);
  await room(page).getByRole('listitem').filter({ hasText: words }).getByRole('button', { name: 'Replies' }).click();
  await expect(page).toHaveURL(/\/posts\/[0-9a-f-]{36}/);
});
