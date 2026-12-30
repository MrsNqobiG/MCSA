import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, turn } from './targets';

/** F442 (A6 in a DM) — he answers without words; the other man sees it; with no signal it waits and goes once. Real screens at 320 px. */
test.use({ viewport: { width: 320, height: 640 }, contextOptions: { reducedMotion: 'reduce' } });

test('a sticker goes at once, leaves his unfinished words alone, waits with no signal, and is never offered with a professional', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const tag = randomBytes(4).toString('hex'), [h1, h2, hp] = [`s1_${tag}`, `s2_${tag}`, `sp_${tag}`], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), other = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  try {
    const up = { passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers = { origin: baseURL! };
    expect((await page.request.post('/api/auth/signup', { data: { handle: h1, ...up }, headers })).ok()).toBe(true); expect((await other.request.post('/api/auth/signup', { data: { handle: h2, ...up }, headers })).ok()).toBe(true);
    await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified')`, [hp]);
    const thread = async (h: string) => (await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, o.id), GREATEST(m.id, o.id), m.id FROM operational.accounts m, operational.accounts o WHERE m.handle = $1 AND o.handle = $2 RETURNING id`, [h1, h])).rows[0].id as string;
    const [t, tp] = [await thread(h2), await thread(hp)];

    await page.goto(`/messages/${t}`); const said = page.locator('#dm-write'), box = page.locator('#dm-box'), sticker = (s: string) => page.getByRole('button', { name: s, exact: true });
    await box.fill('Half a thought'); await expect(sticker('Respect')).toBeHidden(); await page.getByText('Answer without words').click(); await expect(sticker('Respect')).toBeVisible();
    await sticker('Respect').click(); await expect(said).toHaveText('Sent.'); await expect(box).toHaveValue('Half a thought'); await expect(page.locator('ol[aria-label="Messages"] li')).toHaveCount(1); await expect(page.locator('ol[aria-label="Messages"] li')).toContainText('Sticker: Respect');
    for (const theme of ['light', 'dark'] as const) {
      await turn(page, theme); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    }
    await page.locator('[id^="o-"]').first().click(); await expect(page.getByRole('button', { name: 'Delete message' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Edit message' })).toHaveCount(0); await page.keyboard.press('Escape'); await expect(page.getByRole('button', { name: 'Delete message' })).toBeHidden();

    const landed = async () => (await db.query(`SELECT body, card FROM operational.dm_messages WHERE thread_id = $1 ORDER BY created_at`, [t])).rows;
    await page.route('**/api/dm/**', (r) => r.abort()); await sticker('Stay standing').click(); await expect(said).toHaveText('Not sent yet. It is kept on this phone.'); await expect(box).toHaveValue('Half a thought');
    await expect(page.locator('li', { hasText: 'Not sent yet' })).toContainText('Sticker: Stay standing'); expect(await landed()).toEqual([{ body: 'Respect', card: 'sticker' }]);
    await page.unroute('**/api/dm/**'); await page.getByRole('button', { name: 'Try to send it now' }).click(); await expect(page.locator('li', { hasText: 'Not sent yet' })).toHaveCount(0);
    expect(await landed()).toEqual([{ body: 'Respect', card: 'sticker' }, { body: 'Stay standing', card: 'sticker' }]);

    const him = await other.newPage(); await him.goto(`/messages/${t}`); await expect(him.locator('ol[aria-label="Messages"] li')).toHaveCount(2); await expect(him.locator('ol[aria-label="Messages"] li').first()).toContainText('Sticker: Respect');
    await him.goto('/messages'); await expect(him.locator('main')).toContainText('Stay standing');

    await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, status) SELECT m.id, o.id, 'Text', 'Mon', '10:00', 'confirmed' FROM operational.accounts m, operational.accounts o WHERE m.handle = $1 AND o.handle = $2`, [h1, hp]);
    await page.goto(`/messages/${tp}`); await expect(box).toBeVisible(); await expect(page.getByText('Answer without words')).toHaveCount(0);
  } finally { await other.close(); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[h1, h2, hp]]); await db.end(); }
});
