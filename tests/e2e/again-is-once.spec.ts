import { test, expect, type Page, type Route } from '@playwright/test';
import pg from 'pg';
import { signInAsSyntheticExpert } from './targets';

/**
 * L1604 — what he sent arrived, but his phone never heard. He presses again: it is there once. The worker is off so that the routes below reach
 * the page's own requests on every engine.
 */
test.use({ serviceWorkers: 'block' });

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const handle = 'ao_' + Math.random().toString(36).slice(2, 10);
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle)).toBe(200);
  return handle;
}
async function rows(sql: string, v: unknown[]) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  try { return (await db.query(sql, v)).rows; } finally { await db.end(); }
}
/** the server does it; the answer to the first `lost` posts never comes */
async function lose(page: Page, url: string, lost = 1) {
  let n = 0;
  await page.route(url, async (r: Route) => { if (r.request().method() !== 'POST' || n++ >= lost) return r.continue(); await r.fetch(); await r.abort(); });
}
const checkins = async (handle: string) => (await rows(`SELECT c.id FROM clinical.checkins c JOIN operational.accounts a ON a.id = c.account_ref WHERE a.handle = $1`, [handle])).length;

for (const [what, index, times] of [['an ordinary face: there once', 2, 1], ['the heaviest face: each tap reaches a person', 0, 2]] as const) {
  test(`a check-in with no answer that the phone could not keep, tapped again. ${what}`, async ({ page }) => {
    await page.addInitScript(() => { IDBFactory.prototype.open = () => { throw new Error('this phone keeps nothing'); }; });
    const handle = await join(page);
    await lose(page, '**/api/checkin');
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]);
    const tap = async () => {
      const sent = page.waitForRequest((r) => r.url().endsWith('/api/checkin'));
      await page.locator('[data-action="m.pickAndClose"]').nth(index).click();
      return (await sent).postDataJSON().clientRef as string;
    };
    const first = await tap();
    await expect.poll(() => checkins(handle), { message: 'the first did arrive' }).toBe(1);
    if (index === 0) await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').filter({ visible: true }).first().click();
    await expect(page.getByText(/^Not sent — no connection, and this phone would not let us save it/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Sharp' }).click();
    await page.locator('[data-action="openCheckin"]').first().click();
    const second = await tap();
    expect(second === first).toBe(times === 1);
    await expect.poll(() => checkins(handle)).toBe(times);
  });
}

test('a Fireside message with no answer, sent again: there once. The same words once more after that are a new message', async ({ page }) => {
  const handle = await join(page), words = 'howzit ' + handle;
  await page.goto('/firesides');
  await page.evaluate(() => fetch('/api/firesides').then((r) => r.text())); // makes the rooms exist
  await rows(`UPDATE operational.rooms SET held_by = (SELECT id FROM operational.accounts WHERE handle = $1) WHERE id = 'fs-lgbtq'`, [handle]);
  try {
    expect(await page.evaluate(() => fetch('/api/firesides/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'fs-lgbtq', consented: true }) }).then((r) => r.status))).toBe(200);
    await page.reload();
    await page.getByRole('listitem').filter({ hasText: 'LGBTQ+ men' }).getByRole('button', { name: 'Open the conversation' }).click();
    await lose(page, '**/api/posts');
    const there = async () => (await rows(`SELECT id FROM operational.posts WHERE body = $1`, [words])).length;
    const box = page.getByLabel('Write to the Fireside'), send = page.getByRole('button', { name: 'Send' });
    await box.fill(words); await send.click();
    await expect(page.getByText('Not sent: no connection. Your words are still in the box.').first()).toBeVisible();
    expect(await there(), 'the first did arrive').toBe(1);
    await send.click();
    await expect(page.getByText('Sent to the Fireside.').first()).toBeVisible();
    expect(await there()).toBe(1);
    await box.fill(words); await send.click();
    await expect.poll(there).toBe(2);
  } finally { await rows(`UPDATE operational.rooms SET held_by = NULL WHERE id = 'fs-lgbtq'`, []); }
});

test('a booking with no answer, asked again: he reads that it is asked, not that the time is taken', async ({ page, browser }) => {
  test.skip(!process.env.SEED_MOD_PASSPHRASE, 'no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const ctx = await browser.newContext(), pro = await signInAsSyntheticExpert(await ctx.newPage()) as string;
  await ctx.close();
  const handle = await join(page);
  await page.goto('/?screen=experts');
  await page.locator('[data-screen-label="A22 Find an expert"] button', { hasText: pro }).click();
  await page.getByRole('button', { name: 'Book a session' }).click();
  await page.getByRole('button', { name: 'Text' }).click();
  await page.locator('[data-action="bd.pick"]').nth(3).click();
  await page.getByRole('button', { name: '08:00' }).click();
  await lose(page, '**/api/bookings');
  await page.getByRole('button', { name: 'Confirm session' }).click();
  await expect(page.getByText(/^Could not send that\. Try again/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Sharp' }).click();
  await page.getByRole('button', { name: 'Confirm session' }).click();
  await expect(page.getByText(/^Asked\. He confirms from his side/).first()).toBeVisible();
  expect((await rows(`SELECT b.id FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id WHERE a.handle = $1`, [handle])).length).toBe(1);
});
