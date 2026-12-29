import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters, madeUpCrew } from './made-up';
import { signInAsDemoModerator, turn } from './targets';

/** F446 (N12, N89) through the real screens: he suggests a link-up, a moderator reads it, his crew mate says he's coming, he takes it off and the other hears it. */
test.use({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = async (page: Page, handle: string) => {
  const r = await page.request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } });
  expect(r.ok()).toBe(true);
};

test.describe('with the database', () => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — these legs DID NOT RUN');
  let db: pg.Client;
  test.beforeAll(async () => { db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); });
  test.afterAll(async () => { await db?.end(); });

  test('suggested, read by a moderator, seen by the crew, "I\'m coming", taken off; a lost send says so and keeps his words', async ({ page: a, browser }) => {
    test.setTimeout(180_000);
    const open = async () => (await browser.newContext({ baseURL: BASE, viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' })).newPage();
    const [b, mod] = [await open(), await open()], [ha, hb] = ['la_' + letters(), 'lb_' + letters()], place = `Library steps ${letters()}`;
    try {
      await join(a, ha); await join(b, hb);
      await a.goto('/events/linkups'); await expect(a.getByText('you are not in one yet')).toBeVisible();
      const crew = await madeUpCrew(db);
      await db.query(`INSERT INTO operational.rooms (id, name, description, minors, sensitive, tier) VALUES ($1, 'Test crew', 'A crew', false, true, 'crew')`, [crew]);
      for (const h of [ha, hb]) for (const [t, c, more, v] of [['crew_members', 'crew_id', ', charter_version', `, 't'`], ['room_members', 'room_id', '', '']]) await db.query(`INSERT INTO operational.${t} (${c}, account_id${more}) SELECT $1, id${v} FROM operational.accounts WHERE handle = $2`, [crew, h]);
      // from the crew's page to the form
      await a.goto(`/crews/${crew}`); await expect(a.getByText('None planned yet.')).toBeVisible();
      await a.getByRole('link', { name: 'Suggest one' }).click(); await a.getByRole('link', { name: 'Suggest a link-up' }).click(); await a.waitForURL('**/events/linkups/new');
      const day = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
      await a.getByLabel('Day').fill(day); await a.getByLabel('Time').fill('10:00'); await a.getByLabel('Where?').fill(place); await a.getByLabel('Anything they should know?').fill('Bring a ball.');
      await a.getByRole('button', { name: 'Send it to a moderator' }).click(); await expect(a.getByRole('alert')).toContainText('Tick that it is a public place');
      await a.getByLabel('It is a public place').check();
      for (const theme of ['dark', 'light'] as const) { await turn(a, theme); await clean(a); }
      await a.route('**/api/linkups', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
      await a.getByRole('button', { name: 'Send it to a moderator' }).click(); await expect(a.getByRole('alert')).toContainText('What you typed is still here');
      await expect(a.getByLabel('Where?')).toHaveValue(place); await a.unroute('**/api/linkups');
      await a.getByRole('button', { name: 'Send it to a moderator' }).click(); await a.waitForURL('**/events/linkups');
      await expect(a.getByText('Sent. A moderator reads it first.')).toBeVisible();
      await expect(a.getByText('Waiting for a moderator to read it.')).toBeVisible();
      await b.goto('/events/linkups'); await expect(b.getByText('No link-up is planned in your crew.')).toBeVisible();
      // a person lets it through
      await signInAsDemoModerator(mod); await mod.goto('/moderate/held?why=e2e');
      const held = mod.locator('[data-held="linkup"]', { hasText: place }); await expect(held).toContainText('Look for a public place'); await clean(mod);
      await held.getByRole('button', { name: /let/i }).click(); await expect(held).toHaveCount(0);
      // his crew mate
      await b.goto(`/crews/${crew}`); await expect(b.getByText(new RegExp(`10:00\\. ${place}`))).toBeVisible(); await b.getByRole('link', { name: 'Open it', exact: true }).click(); await b.waitForURL('**/events/linkups');
      await b.getByRole('button', { name: "I'm coming" }).click(); await expect(b.locator('[data-coming]')).toBeVisible();
      for (const theme of ['dark', 'light'] as const) { await turn(b, theme); await clean(b); }
      await b.reload(); await expect(b.getByRole('button', { name: "I'm not coming any more" })).toBeVisible();
      await a.reload(); await expect(a.locator('[data-total]')).toContainText('One man says he is coming.'); await expect(a.locator('main')).not.toContainText(hb); await expect(a.getByText('Sent. A moderator')).toHaveCount(0); await clean(a);
      // off
      await a.getByRole('button', { name: 'Take it off' }).click(); await a.getByRole('alertdialog').getByRole('button', { name: 'Take it off' }).click();
      await expect(a.getByText('Every man who said he was coming is told.')).toBeVisible(); await expect(a.getByText(place)).toHaveCount(0);
      await b.reload(); await expect(b.getByText('No link-up is planned in your crew.')).toBeVisible();
      expect((await db.query(`SELECT n.text FROM operational.notifications n JOIN operational.accounts x ON x.id = n.account_id WHERE x.handle = $1 AND n.why = 'linkup_off'`, [hb])).rows).toHaveLength(1);
    } finally { await b.context().close(); await mod.context().close(); }
  });
});
