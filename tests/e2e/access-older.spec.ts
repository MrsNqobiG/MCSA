import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters } from './made-up';
import { settled } from './targets';

/** F496 (N33): more reads of his record than one page. He is told there are older ones, gets them, and keeps his place. */
test('every read of his record can be reached', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const handle = 'ao_' + letters();
  try {
    expect((await page.request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).status()).toBe(200);
    const me = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id;
    await db.query(`INSERT INTO audit.log (at, actor, event_type, meta) SELECT now() - ((502 - i) || ' hours')::interval, 'made-up', 'record.read', jsonb_build_object('role', 'moderator', 'what', CASE i WHEN 1 THEN 'report_review' ELSE 'distress_review' END, 'subjects', jsonb_build_array($1::text)) FROM generate_series(1, 501) i`, [me]); // through the chain, oldest first
    await page.goto('/privacy/access'); const rows = page.locator('ol.lines li'), older = page.getByRole('link', { name: 'Show older reads' }); await expect(rows).toHaveCount(500); await settled(page);
    await older.click(); await expect(rows).toHaveCount(501); await expect(older).toHaveCount(0); await expect(rows.nth(499)).toBeInViewport(); await expect(rows.nth(500)).not.toHaveText((await rows.nth(499).innerText()).split('\n').at(-1)!);
    await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = $1', [handle]); await db.end(); }
});
