import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/**
 * F165: what a man writes in a room, under a rally or in a private Fireside reaches the human queue like any post, but those boxes
 * showed him no help. The offer never stops him sending, and stays once his words are gone from the box. Synthetic words only.
 */
const HEAVY = 'Synthetic. I want to kill myself.';
const signup = async (page: Page) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts || !process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const handle = 'rh_' + Math.random().toString(36).slice(2, 10);
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle)).toBe(200);
  return handle;
};
const sql = async (q: string, v: unknown[]) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await db.connect(); try { return (await db.query(q, v)).rows; } finally { await db.end(); } };
const offerIn = (page: Page) => page.getByRole('complementary', { name: 'Help is available' });

/** the box, the send button and the offer all work on a small phone, and the words really go */
async function offered(page: Page, box: string, send: string, thread: string) {
  const input = page.getByPlaceholder(box), offer = offerIn(page);
  await expect(async () => { await input.fill(''); await input.fill('Braai on Saturday?'); await expect(input).toHaveValue('Braai on Saturday?', { timeout: 500 }); }).toPass();
  await expect(offer).toHaveCount(0);
  await input.fill(HEAVY);
  await expect(offer).toContainText('You can still send them');
  await expect(offer.getByRole('link')).toHaveAttribute('href', '/help');
  const [o, i, b] = await Promise.all([offer.boundingBox(), input.boundingBox(), page.locator(send).boundingBox()]);
  expect(o!.y + o!.height).toBeLessThanOrEqual(i!.y); // above the box, not over it
  expect(b!.x + b!.width).toBeLessThanOrEqual(320);
  expect(i!.width).toBeGreaterThan(150);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => v.id)).toEqual([]);
  // the last words of the thread can still be read above the offer
  const last = page.locator(thread).last();
  if (await last.count()) { await page.locator('.lk-scroll').last().evaluate((el) => el.scrollTo(0, el.scrollHeight)); const l = await last.boundingBox(); expect(l!.y + l!.height).toBeLessThanOrEqual(o!.y); }
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/posts' && r.request().method() === 'POST');
  await page.locator(send).click();
  expect((await landed).status()).toBe(200);
  await expect(input).toHaveValue('');
  await expect(offer, 'it stays after his words went').toContainText('A real person is one tap away');
  await offer.getByRole('link').click();
  await page.waitForURL((u) => u.pathname === '/help');
}

test.describe('on a small phone', () => {
  test.use({ viewport: { width: 320, height: 640 } });
  test('a room', async ({ page }) => {
    await signup(page);
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=room&room=father')]);
    await offered(page, 'Say something, mfethu', '[data-action="sendRoomMsg"]', '.thread .msg');
  });
  test('a rally', async ({ page, browser }) => {
    const him = await (await browser.newContext()).newPage(); await signup(him);
    const marker = 'Synthetic. Back me, majita ' + Math.random().toString(36).slice(2, 10);
    const id = await him.evaluate(async (body) => (await (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body }) })).json()).postId, marker);
    await sql('UPDATE operational.posts SET rally_opened_at = now() WHERE id = $1', [id]);
    await signup(page);
    await page.goto('/?screen=home');
    await page.locator('[data-screen-label^="A4"] [data-action="p.open"]', { hasText: marker }).first().click();
    await expect(page.locator('[data-screen-label="A12 Rally moment"]')).toContainText(marker);
    await offered(page, 'Say something to him, bra', '[data-action="sendComment"]', '.words .cmt');
    await him.context().close();
  });
});
