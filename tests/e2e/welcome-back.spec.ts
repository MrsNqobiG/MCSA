import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters } from './made-up';
import { settled } from './targets';

/** F408 (ON-24): a man who comes back is greeted once, with what he has not read, and it is gone when he is back on Home. */
test('nothing on his first day; on the next, one line when the app opens and not again until it opens anew', async ({ page, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 760 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const handle = `wb_${letters()}`, db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), card = page.getByRole('region', { name: 'Today' }), hello = card.getByText(/^Welcome back/), ready = () => expect(card).toHaveAttribute('data-today', 'ok'); await db.connect();
  try {
    expect((await page.request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBe(true);
    await page.goto('/?screen=home'); await ready(); await expect(hello).toHaveCount(0);
    await db.query(`UPDATE operational.accounts SET created_at = now() - interval '90 days' WHERE handle = $1`, [handle]); await db.query(`INSERT INTO operational.notifications (account_id, kind, text) SELECT id, 'Mentions', 'made-up' FROM operational.accounts, generate_series(1, 3) WHERE handle = $1`, [handle]);
    await page.reload(); await ready(); await expect(hello).toHaveText(`Welcome back, @${handle}. You have 3 unread notifications.`); await page.goto('/?screen=notifs'); await expect(page.getByRole('button', { name: 'Mark all read' })).toBeVisible(); await page.goto('/?screen=home'); await ready(); await expect(hello).toContainText('3 unread'); // F410: looking is not marking
    for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page); expect((await new AxeBuilder({ page }).include('.today-card').analyze()).violations.map((v) => v.id)).toEqual([]); }
    await page.evaluate(() => document.documentElement.style.setProperty('--access-text', '2')); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await page.locator('[data-action="tb.go"]', { hasText: /Rooms|Firesides/ }).click(); await expect(card).toHaveCount(0); await page.locator('[data-action="tb.go"]', { hasText: /Majita|Home/ }).click(); await ready(); await expect(hello).toHaveCount(0);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = $1', [handle]); await db.end(); }
});
