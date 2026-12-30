import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters } from './made-up';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F494: four staff lists that stopped at 50 or 100 without a word. An admin is told there are older ones, gets them, and can act on the last one. The made-up rows are from 2001, so tests beside this one see what they always see. */
test.use({ viewport: { width: 320, height: 640 } });
const older = (page: Page) => page.getByRole('link', { name: /^Show older/ });
async function toTheLast(page: Page, at: string, last: string) {
  await page.goto(at); await settled(page); const row = page.locator(`[id="${last}"]`); await expect(row).toHaveCount(0);
  for (let n = 0; n < 6 && !(await row.count()); n++) { const was = page.url(); await older(page).click(); await page.waitForURL((u) => u.href !== was); await settled(page); }
  await expect(row).toBeVisible(); await expect(older(page)).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), at).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), at).toBe(true);
  return row;
}

test('the oldest ban, ended role, incident and closed data request can be reached, and acted on', async ({ page }) => {
  test.setTimeout(150_000); await page.emulateMedia({ reducedMotion: 'reduce' });
  const admin = await signInAsSyntheticAdmin(page); test.skip(!admin || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = 'zz' + letters(), one = async (sql: string, v: unknown[]) => (await db.query(sql, v)).rows[0].id as string;
  const ago = (i: string) => `timestamptz '2001-06-01' - (${i} || ' days')::interval`;
  try {
    await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) SELECT $1 || '_' || i, 'member', 'x' FROM generate_series(1, 101) i`, [w]);
    await db.query(`INSERT INTO operational.bans (account_id, reason, staff_note, asked_at, outcome, decided_at) SELECT id, 'synthetic', 'synthetic', ${ago('n')}, 'agreed', ${ago('n')} FROM (SELECT id, split_part(handle, '_', 2)::int AS n FROM operational.accounts WHERE handle LIKE $1) a`, [w + '\\_%']);
    await db.query(`INSERT INTO operational.role_removals (account_id, was, reason, removed_at, kind) SELECT id, 'moderator', 'synthetic', ${ago('n')}, 'paused' FROM (SELECT id, split_part(handle, '_', 2)::int AS n FROM operational.accounts WHERE handle LIKE $1) a WHERE n <= 51`, [w + '\\_%']);
    const by = await one('SELECT id FROM operational.accounts WHERE handle = $1', [admin]);
    await db.query(`INSERT INTO operational.incidents (title_enc, started_at, opened_by, opened_at, personal_data, closed_at, guard_enc, derived_from) SELECT '\\x00', ${ago('i')}, $1, ${ago('i')}, 'no', ${ago('i')} + interval '1 hour', '\\x00', $2 FROM generate_series(1, 51) i`, [by, w]);
    await db.query(`INSERT INTO operational.rights_requests (ref, kind, came_by, came_on, opened_by, opened_at, outcome, closed_at, derived_from) SELECT translate(upper(left(md5($2 || i), 6)), '01', 'YZ'), 'copy', 'letter', '2001-01-01', $1, ${ago('i')}, 'done', ${ago('i')}, $2 FROM generate_series(1, 51) i`, [by, w]);

    const man = `${w}_101`, ban = await one('SELECT b.id FROM operational.bans b JOIN operational.accounts a ON a.id = b.account_id WHERE a.handle = $1', [man]);
    const banned = await toTheLast(page, '/moderate/bans', `b-${ban}`); await expect(banned).toHaveAttribute('data-ban', man);
    await banned.getByRole('button', { name: `End this ban: ${man}` }).click(); await page.waitForURL(/did=/);
    expect((await db.query('SELECT lifted_at IS NOT NULL AS over FROM operational.bans WHERE id = $1', [ban])).rows[0].over).toBe(true);

    const stop = await one('SELECT r.id FROM operational.role_removals r JOIN operational.accounts a ON a.id = r.account_id WHERE a.handle = $1', [`${w}_51`]), stopped = await toTheLast(page, '/admin/access', `t-${stop}`);
    await stopped.getByText(`Lift the stop on ${w}_51`).first().click(); await stopped.getByLabel(/^Why/).fill('synthetic: sorted out'); await stopped.getByRole('button', { name: /^Lift the stop/ }).click(); await page.waitForURL(/lifted=/);
    expect((await db.query('SELECT back_how FROM operational.role_removals WHERE id = $1', [stop])).rows[0].back_how).toBe('lifted');

    const last = (table: string, by2: string) => one(`SELECT id FROM operational.${table} WHERE derived_from = $1 ORDER BY ${by2} LIMIT 1`, [w]);
    const inc = await last('incidents', 'opened_at'); await (await toTheLast(page, '/admin/incidents', `i-${inc}`)).getByRole('link').click(); await expect(page).toHaveURL(new RegExp(`id=${inc}`));
    const req = await last('rights_requests', 'closed_at'); await (await toTheLast(page, '/admin/rights', `r-${req}`)).getByRole('link').click(); await expect(page).toHaveURL(new RegExp(`id=${req}`));
  } finally { for (const t of ['incidents', 'rights_requests']) await db.query(`DELETE FROM operational.${t} WHERE derived_from = $1`, [w]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [w + '\\_%']); await db.end(); }
});
