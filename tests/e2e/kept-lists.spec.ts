import AxeBuilder from './axe';
import pg from 'pg';
import { test, expect, openFresh } from './signal';
import { letters } from './made-up';
import { settled } from './targets';
import { appSaved } from './offline';
import { listsHere } from './jobs-kept';
import { homeThatKnowsHim } from './phone-has';

/** F502 (GM-11, N29, N12, N121, N122): with no signal, his men, his bookings, events and partners open as he last saw them; gone after a log-out. Signal is really cut (GC17). */
test.use({ serviceWorkers: 'allow', viewport: { width: 320, height: 640 } });

test('the lists he saw open with no signal, say how old they are, and go with a log-out', async ({ page, signal }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), tag = letters(), [me, man, pro] = ['la_' + tag, 'lb_' + tag, 'lc_' + tag], one = async (q: string, v: unknown[]) => (await db.query(q, v)).rows[0].id as string;
  const other = (h: string) => one(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, [h, h === pro ? 'expert' : 'member']);
  let event = '', partner = '';
  try {
    await page.goto('/better-man/tools'); await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    expect((await page.request.post('/api/auth/signup', { data: { handle: me, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: signal.url } })).ok()).toBeTruthy();
    await homeThatKnowsHim(page);
    const mine = await one('SELECT id FROM operational.accounts WHERE handle = $1', [me]), his = await other(man), who = await other(pro);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e')`, [his, mine]);
    await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Thu 18', '10:00', now() + interval '2 days', 'confirmed')`, [mine, who]);
    event = await one(`INSERT INTO operational.events (kind, title, about, host, province, place, starts_at, ends_at, code) VALUES ('talk', $1, 'A synthetic talk for a test.', 'MCSA test', 'Gauteng', 'A made-up hall', now() + interval '1 day', now() + interval '25 hours', 'ABCDEF') RETURNING id`, ['Zz talk ' + tag]);
    partner = await one(`INSERT INTO operational.partners (name, kind, offer, cost, province, languages, status, checked_who, note, decided_at, agreed_at, trained_at) VALUES ($1, 'fitness', 'We walk.', 'Free', 'Gauteng', '{English}', 'live', 'We met.', 'A note.', now(), now(), now()) RETURNING id`, ['Zz walkers ' + tag]);
    for (const [path, name] of [['/grootman', man], ['/bookings', pro], ['/events', 'Zz talk ' + tag], ['/partners', 'Zz walkers ' + tag]] as const) { await page.goto(path); await expect(page.locator('main').getByText(name).first()).toBeVisible(); await settled(page); await expect.poll(() => listsHere(page), path).toContain(path.slice(1) === 'grootman' ? 'men' : path.slice(1)); }
    await page.goto('/settings/kept'); const main = page.locator('main'), list = (n: string) => main.locator(`[data-list="${n}"]`);
    await expect(main.locator('[data-list]')).toHaveCount(4); await page.waitForLoadState('networkidle');

    await signal.cut(page);
    for (const [path, name, says] of [['/grootman', 'men', man], ['/bookings', 'bookings', pro], ['/events', 'events', 'Zz talk ' + tag], [`/events/on/${event}`, 'events', 'Gauteng'], [`/partners/${partner}`, 'partners', 'Zz walkers ' + tag]] as const) {
      await openFresh(page, path); await expect(list(name), path).toContainText(says); await expect(list(name)).toContainText('It may have changed.');
    }
    await expect(list('partners')).toContainText('Not a health professional'); await expect(list('partners').locator('li')).not.toContainText(['Demo']);
    await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
    await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

    await openFresh(page, '/?screen=settings'); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
    await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).filter((d) => d.name?.startsWith('mcsa-drafts')).length).catch(() => -1)).toBe(0);
    await openFresh(page, '/bookings'); await expect(main).toHaveAttribute('data-kept', 'none'); await expect(main).not.toContainText(pro);
  } finally {
    await db.query('DELETE FROM operational.events WHERE title = $1', ['Zz talk ' + tag]); await db.query('DELETE FROM operational.partners WHERE name = $1', ['Zz walkers ' + tag]);
    await db.query('DELETE FROM operational.bookings WHERE expert_account_id IN (SELECT id FROM operational.accounts WHERE handle = $1)', [pro]); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[me, man, pro]]); await db.end();
  }
});

test('a visitor\'s phone keeps none of it, and the page says so', async ({ page, signal }) => {
  await page.goto('/partners'); await page.waitForFunction(() => !!navigator.serviceWorker.controller); await page.goto('/events'); await settled(page); await page.goto('/settings/kept');
  await expect(page.locator('main')).toHaveAttribute('data-kept', 'none'); await appSaved(page); await signal.cut(page);
  await openFresh(page, '/partners'); await expect(page.locator('main')).toContainText('Nothing is kept here.'); await expect(page.getByRole('link', { name: 'I need help now' })).toBeVisible();
});
