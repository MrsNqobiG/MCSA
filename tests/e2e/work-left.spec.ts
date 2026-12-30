import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters, madeUpCrew } from './made-up';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F492 (N62, MD-25): a crew that nobody holds stands on the team's front page, and an admin gets from there to taking it over. 320 px, light and dark. */
test('a crew with no moderator waits for somebody, on the front page, until it is taken over', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const admin = await signInAsSyntheticAdmin(page); test.skip(!admin || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const crew = await madeUpCrew(db), name = 'Aa ' + letters();
  const row = page.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /Moderator desk/ });
  try {
    await db.query('UPDATE operational.crews SET name = $2 WHERE id = $1', [crew, name]);
    await page.goto('/admin'); await expect(row).toContainText(/\d+ Firesides? (and crews have|or crew has) no moderator\./); await expect(page.locator('main')).not.toContainText(name);
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => localStorage.setItem('mcsa.theme.v1', t), theme); await page.reload(); await settled(page);
      expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
    await row.click(); await page.getByLabel('Why are you opening this queue?').fill('e2e: nobody holds it'); await page.getByRole('button', { name: 'Open queue' }).click();
    await page.getByRole('button', { name: `Take over ${name}` }).click(); await expect(page.getByRole('button', { name: `Take over ${name}` })).toHaveCount(0);
    await expect.poll(async () => (await db.query('SELECT a.handle FROM operational.crews w JOIN operational.accounts a ON a.id = w.held_by WHERE w.id = $1', [crew])).rows[0]?.handle).toBe(admin);
  } finally { await db.query('DELETE FROM operational.crews WHERE id = $1', [crew]); await db.end(); }
});
