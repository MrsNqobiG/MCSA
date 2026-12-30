import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters } from './made-up';
import { settled } from './targets';

/** F487 (A19, N103): more than one page of conversations and of shoutouts he sent. He is told there are older ones, gets them, keeps his place, and can open or take back the oldest. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
test('older conversations and older shoutouts can be reached', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const me = 'lm_' + letters(), p = 'lb_' + letters() + '_';
  try {
    const r = await page.request.post('/api/auth/signup', { data: { handle: me, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } }); expect(r.status()).toBe(200);
    const id = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [me])).rows[0].id;
    const men = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) SELECT $1 || chr(96 + i / 26 + 1) || chr(97 + i % 26), 'member', 'x' FROM generate_series(1, 52) i RETURNING id, handle`, [p])).rows as { id: string; handle: string }[];
    await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by, last_at) SELECT LEAST($1::uuid, x), GREATEST($1::uuid, x), $1, now() - (n || ' minutes')::interval FROM unnest($2::uuid[]) WITH ORDINALITY t(x, n)`, [id, men.map((m) => m.id)]);
    await db.query(`INSERT INTO operational.shoutouts (from_id, to_id, line, created_at) SELECT $1, $2, 'synthetic line ' || i, now() - (i || ' days')::interval FROM generate_series(1, 51) i`, [id, men[0].id]);

    await page.goto('/messages'); const talks = page.getByRole('region', { name: 'Conversations' }).getByRole('listitem'), more = page.getByRole('button', { name: 'Show older conversations' });
    await expect(talks).toHaveCount(50);
    await page.getByRole('button', { name: 'MCSA & experts' }).click(); await expect(page.getByText('No messages about a session yet.')).toHaveCount(0); await expect(more).toBeVisible(); // it can't say "none" while it hasn't looked at all of them
    await page.getByRole('button', { name: 'Brothers', exact: true }).click();
    await page.route('**/api/dm?*', (x) => x.abort()); await more.click(); await expect(page.getByText("MCSA didn't answer.")).toBeVisible(); await expect(talks).toHaveCount(50); await page.unroute('**/api/dm?*');
    await page.getByRole('button', { name: 'Try again' }).click(); await expect(talks).toHaveCount(52); await expect(more).toHaveCount(0);
    await page.reload(); await expect(talks).toHaveCount(50); await more.focus(); await page.keyboard.press('Enter'); await expect(talks).toHaveCount(52);
    await expect(talks.nth(50).getByRole('link')).toBeFocused(); // he goes on where he was
    await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    await page.getByRole('link', { name: men[51].handle }).click(); await expect(page).toHaveURL(/\/messages\/[0-9a-f-]{36}$/); await expect(page.locator('main')).toContainText(men[51].handle);

    await page.goto('/shoutouts'); const sent = page.getByRole('list', { name: 'Shoutouts you sent' }).getByRole('listitem'), oldest = sent.filter({ hasText: 'synthetic line 51' });
    await expect(sent).toHaveCount(50); await expect(page.getByRole('button', { name: 'Show older shoutouts' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Show older ones you sent' }).click(); await expect(sent).toHaveCount(51); await expect(oldest).toBeFocused();
    await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await oldest.getByRole('button', { name: 'Take it back' }).click(); await page.getByRole('button', { name: 'Delete', exact: true }).click(); await expect(oldest).toHaveCount(0);
    await expect.poll(async () => (await db.query('SELECT count(*)::int AS n FROM operational.shoutouts WHERE from_id = $1', [id])).rows[0].n).toBe(50);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [p + '%']); await db.end(); }
});
