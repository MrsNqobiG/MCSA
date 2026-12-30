import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import pg from 'pg';
import cfg from '../../config/majita-map.v0.json' with { type: 'json' };

/**
 * F105 (A13): the Majita map on the real count (GET/POST /api/map, main PR 63). Only men who said yes are counted, once a
 * day; numbers come already hidden under 10 and rounded to 5. He sees them after his check-in or "Not today". His yes, his
 * province and his no are saved on the server, and this test reads them back from the database.
 */
test.use({ viewport: { width: 320, height: 700 }, serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); });

const join = async (page: Page) => {
  const me = 'mp_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, me)).toBe(200);
  return me;
};
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll').toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const main = (page: Page) => page.locator('main[data-screen-code="A13"]');
const cell = (page: Page, province: string) => page.locator('.prov-table tbody tr', { has: page.getByRole('rowheader', { name: province, exact: true }) }).locator('td');

test('his yes with a province is saved; his check-in is counted once; he changes province, loses signal, and stops', async ({ page, context }) => {
  test.setTimeout(180_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const mine = async (h: string) => (await db.query(`SELECT p.province, (SELECT array_agg(c.granted ORDER BY c.id) FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'majita_map') AS answers FROM operational.accounts a JOIN operational.profiles p ON p.account_id = a.id WHERE a.handle = $1`, [h])).rows[0];
  const today = `(now() AT TIME ZONE 'Africa/Johannesburg')::date`;
  const seed = (province: string, n: number) => db.query(`INSERT INTO analytics.map_today (province, day, n) VALUES ($1, ${today}, $2) ON CONFLICT (province) DO UPDATE SET n = $2, day = ${today}`, [province, n]);
  try {
    await db.query('DELETE FROM analytics.map_today');
    const me = await join(page);

    // before anything: today's numbers are hidden, he is not counted, and the words of the yes are the ones on record
    await page.goto('/majita/map');
    await expect(main(page)).toHaveAttribute('data-map', 'ok');
    await expect(main(page)).toHaveAttribute('data-revealed', 'false');
    await expect(page.locator('.prov-table')).toHaveCount(0);
    await expect(page.locator('[data-mine-state]')).toHaveText('Off. Your check-ins are not counted on the map.');
    await expect(page.locator('[data-words]')).toHaveText(cfg.consent.wording);
    await expect(main(page)).not.toContainText(/demo/i);
    await clean(page);

    // "Not today": nobody has been counted, so every number says too few, never zero
    await page.locator('[data-action="a13.notToday"]').click();
    await expect(page.locator('#today')).toBeFocused();
    await expect(page.locator('[data-national]')).toHaveText('Too few check-ins to show a number yet.');
    await expect(page.locator('.prov-table tbody tr')).toHaveCount(9);
    await expect(cell(page, 'Gauteng')).toHaveText('Too few to show');
    await clean(page);

    // his yes, with a province
    await page.getByLabel('Your province (you can leave it out)').selectOption('Gauteng');
    await page.getByRole('button', { name: cfg.consent.yes }).click();
    await expect(page.locator('[data-said]')).toHaveText('Saved. Your next check-in is counted.');
    await expect(page.locator('[data-mine-state]')).toHaveText('On. You are counted in Gauteng on a day you check in.');
    await expect(page.locator('[data-words]')).toHaveCount(0);
    expect(await mine(me)).toEqual({ province: 'Gauteng', answers: [true] });

    // other men's check-ins (synthetic), then his own from the app
    await seed('Gauteng', 22); await seed('Western Cape', 14); await seed('KwaZulu-Natal', 31); await seed('none', 12);
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]);
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); await page.getByRole('button', { name: 'Check in', exact: true }).click();
    await expect.poll(async () => (await db.query(`SELECT n FROM analytics.map_today WHERE province = 'Gauteng'`)).rows[0]?.n, { timeout: 15_000 }).toBe(23);

    // after his check-in the map shows by itself, rounded, and says his check-in was counted
    await page.goto('/majita/map');
    await expect(main(page)).toHaveAttribute('data-revealed', 'true');
    const api = await page.evaluate(async () => (await fetch('/api/map')).json());
    expect(api.national % 5).toBe(0);
    await expect(page.locator('[data-national]')).toHaveText(`About ${api.national} majita checked in today.`);
    await expect(cell(page, 'Gauteng')).toHaveText('About 25');
    await expect(cell(page, 'Western Cape')).toHaveText('About 15');
    await expect(cell(page, 'KwaZulu-Natal')).toHaveText('About 30');
    await expect(cell(page, 'Limpopo')).toHaveText('Too few to show');
    await expect(main(page)).not.toContainText(/\b(22|23|14|31|12)\b/); // never a true count
    await expect(page.locator('[data-counted]')).toHaveText("Today's check-in was counted.");
    await clean(page);
    await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(main(page)).toHaveAttribute('data-map', 'ok'); await clean(page);
    await page.evaluate(() => { document.documentElement.setAttribute('data-access-text', '2'); document.documentElement.style.setProperty('--access-text', '2'); }); await clean(page);

    // a second check-in today is not counted again
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]);
    await page.locator('[data-action="m.pickAndClose"]').nth(1).click().catch(() => {});
    await page.waitForTimeout(1500);
    expect((await db.query(`SELECT n FROM analytics.map_today WHERE province = 'Gauteng'`)).rows[0].n).toBe(23);

    // he moves: the province goes with the yes
    await page.goto('/majita/map');
    const save = page.getByRole('button', { name: 'Save my province' });
    await expect(save).toBeDisabled(); // nothing to save yet
    await page.getByLabel('Your province (you can leave it out)').selectOption('Limpopo');
    await save.click();
    await expect(page.locator('[data-mine-state]')).toHaveText('On. You are counted in Limpopo on a day you check in.');
    expect((await mine(me)).province).toBe('Limpopo');

    // no signal: said plainly, focus on the line, nothing changed
    await context.setOffline(true);
    await page.getByRole('button', { name: 'Stop counting me' }).click();
    await expect(page.locator('#map-failed')).toHaveText('No signal, so nothing changed. Try again when you have signal.');
    await expect(page.locator('#map-failed')).toBeFocused();
    await expect(page.locator('[data-mine]')).toHaveAttribute('data-mine', 'on');
    await context.setOffline(false);
    expect((await mine(me)).province).toBe('Limpopo');

    // he stops: the province is erased, the no is on record, and the words are back for next time
    await page.getByRole('button', { name: 'Stop counting me' }).click();
    await expect(page.locator('[data-said]')).toHaveText('Stopped. Your next check-in is not counted, and your province is erased.');
    await expect(page.locator('#mine')).toBeFocused();
    await expect(page.locator('[data-mine-state]')).toHaveText('Off. Your check-ins are not counted on the map.');
    await expect(page.locator('[data-words]')).toHaveText(cfg.consent.wording);
    const end = await mine(me);
    expect(end.province).toBeNull();
    expect(end.answers.at(-1)).toBe(false);

    // his receipts name it, and his profile row opens this page
    await page.getByRole('link', { name: 'See what you said yes to' }).click();
    await expect(page.getByText('Being counted on the Majita map').first()).toBeVisible();
    await page.goto('/?screen=profile');
    await page.locator('[data-map-link]').click();
    await expect(main(page)).toHaveAttribute('data-map', 'ok');
  } finally { await db.query('DELETE FROM analytics.map_today').catch(() => {}); await db.end(); }
});

test('F154: he stopped it on another page; "Save my province" on this one does not switch it back on', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    const me = await join(page);
    await page.goto('/majita/map');
    await page.getByLabel('Your province (you can leave it out)').selectOption('Gauteng');
    await page.getByRole('button', { name: cfg.consent.yes }).click();
    await expect(page.locator('[data-mine]')).toHaveAttribute('data-mine', 'on');
    expect(await page.evaluate(async () => (await fetch('/api/map', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"on":false}' })).status)).toBe(200); // the other page
    await page.getByLabel('Your province (you can leave it out)').selectOption('Limpopo');
    await page.getByRole('button', { name: 'Save my province' }).click();
    await expect(page.locator('#map-failed')).toHaveText('You stopped being counted after this page opened, so your province was not saved. You are still not counted.');
    await expect(page.locator('#map-failed')).toBeFocused();
    await expect(page.locator('[data-mine]')).toHaveAttribute('data-mine', 'off');
    await expect(page.locator('[data-words]')).toHaveText(cfg.consent.wording);
    await clean(page);
    const got = (await db.query(`SELECT p.province, (SELECT array_agg(c.granted ORDER BY c.id) FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'majita_map') AS answers FROM operational.accounts a JOIN operational.profiles p ON p.account_id = a.id WHERE a.handle = $1`, [me])).rows[0];
    expect(got).toEqual({ province: null, answers: [true, false] });
  } finally { await db.end(); }
});

test('the server does not answer: the page says so and offers another try; it never shows a number it does not have', async ({ page }) => {
  await join(page);
  await page.route('**/api/map', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' }));
  await page.goto('/majita/map');
  await expect(main(page)).toHaveAttribute('data-map', 'error');
  await expect(main(page)).not.toContainText(/About \d/);
  await expect(page.getByRole('link', { name: 'I need help now' }).first()).toHaveAttribute('href', '/help');
  await page.unroute('**/api/map');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(main(page)).toHaveAttribute('data-map', 'ok');
});
