import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F343 (N45): a professional with ten men in hand is offered to no new man; one he already sees still finds times. Real screens; the ten are made in the database. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('ten men in hand: he sees it, a new man finds no time and can pick another, a man he sees still can ask', async ({ browser, baseURL }) => {
  test.setTimeout(120_000); const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const, baseURL: origin }, cs = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [e, his, fresh] = await Promise.all(cs.map((c) => c.newPage()));
  const { default: pg } = await import('pg'), db = process.env.PG_URL_OWNER ? new pg.Client({ connectionString: process.env.PG_URL_OWNER }) : null;
  try {
    const pro = await signInAsSyntheticExpert(e); test.skip(!pro || !db, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await db!.connect();
    const join = async (i: number) => { const h = 'cap_' + Math.random().toString(36).slice(2, 10); expect((await cs[i].request.post('/api/auth/signup', { headers: { origin }, data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); return h; }, old = await join(1); await join(2);
    await e.goto('/expert/hours'); await expect(e.locator('[data-hand="room"]')).toContainText('0 of 10 at most.'); await clean(e);
    // his own session is over since a week, nine others are ahead
    await db!.query(`WITH pro AS (SELECT id FROM operational.accounts WHERE handle = $1), men AS (INSERT INTO operational.accounts (handle, role, pass_hash) SELECT 'capx_' || substr(md5(random()::text), 1, 10), 'member', 'x' FROM generate_series(1, 9) RETURNING id),
      who AS (SELECT id, row_number() OVER () AS n FROM men UNION ALL SELECT id, -7 FROM operational.accounts WHERE handle = $2)
      INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT who.id, pro.id, 'Text', 'Mon', '08:00', now() + make_interval(days => 20 + who.n::int) * CASE WHEN who.n < 0 THEN -0.5 ELSE 1 END, 'confirmed' FROM who, pro`, [pro, old]);
    await e.reload(); await expect(e.locator('[data-hand="full"]')).toContainText('10 of 10 at most.'); await clean(e);
    const book = async (p: Page) => { await p.goto('/?screen=experts'); await p.getByText(String(pro), { exact: true }).first().click(); await p.getByRole('button', { name: /book/i }).first().click(); }, none = (p: Page) => p.getByRole('status').filter({ hasText: 'no open time in the next five days' });
    await book(fresh); await expect(none(fresh)).toBeVisible(); await clean(fresh);
    const day = (await (await cs[1].request.get(`/api/experts/${pro}/availability`)).json()).days[2], ask = (i: number) => cs[i].request.post('/api/bookings', { headers: { origin }, data: { expertHandle: pro, mode: 'Text', day: day.dow, time: '10:00' } });
    expect((await (await ask(2)).json()).reason).toBe('not_open'); await book(his); await expect(his.locator('[data-screen-label="A24 Book a session"]')).toBeVisible(); await expect(none(his)).toHaveCount(0); expect((await ask(1)).ok()).toBeTruthy();
  } finally { await db?.end(); await Promise.all(cs.map((c) => c.close())); }
});
