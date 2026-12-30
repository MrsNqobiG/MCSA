import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters } from './made-up';
import { settled } from './targets';

/** F493 (CP-05, N122): a partner with more lessons than one page. He and the men are told there are older ones, get them, and keep their place. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: import('@playwright/test').Page) => { await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); };

test('every lesson of a partner can be reached, by him and by men, and going further back is not counted as a visit', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = letters(), handle = 'pl_' + w; let id = '';
  try {
    expect((await page.request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).status()).toBe(200);
    const me = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id;
    id = (await db.query(`INSERT INTO operational.partners (name, kind, offer, cost, province, languages, status, account_id, checked_who, note, decided_at, agreed_at, trained_at) VALUES ($1, 'fitness', 'We walk.', 'Free', 'Gauteng', '{English}', 'live', $2, 'We met.', 'A note.', now(), now(), now()) RETURNING id`, ['Zz ' + w, me])).rows[0].id;
    await db.query(`INSERT INTO operational.pro_lessons (author_id, partner, partner_id, title, body, sources, status, signed_at, live_at, updated_at) SELECT $1, $2, $3, 'Walk ' || $4 || ' ' || chr(96 + i / 26 + 1) || chr(97 + i % 26), repeat('Made-up words. ', 40), 'Made-up source', 'live', now(), timestamptz '2001-06-01' - (i || ' days')::interval, timestamptz '2001-06-01' - (i || ' days')::interval FROM generate_series(1, 101) i`, [me, 'Zz ' + w, id, w]);
    const older = page.getByRole('link', { name: 'Show older lessons' }), last = page.getByRole('link', { name: `Walk ${w} dx` });
    for (const [at, rows] of [[`/partners/${id}`, page.locator('[id^="l-"]')], ['/partner', page.locator('li[id^="l-"]')]] as const) {
      await page.goto(at); await expect(rows).toHaveCount(100); await expect(last).toHaveCount(0); await settled(page); await older.click();
      await expect(last).toBeVisible(); await expect(older).toHaveCount(0); await expect(rows.nth(99)).toBeInViewport(); await clean(page);
    }
    expect((await db.query('SELECT sum(n)::int AS n FROM operational.partner_opens WHERE what = $1', [id])).rows[0].n).toBe(1);
  } finally { if (id) await db.query('DELETE FROM operational.pro_lessons WHERE partner_id = $1', [id]); await db.query('DELETE FROM operational.partners WHERE name = $1', ['Zz ' + w]); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [handle]); await db.end(); }
});
