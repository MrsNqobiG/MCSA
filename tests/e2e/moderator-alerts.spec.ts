import { createECDH, randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** MD-24 and N55 (L979, L980) on real screens, at 320 px. The browser's push service is a stand-in: nothing leaves this machine. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
const ready = async (page: Page) => { test.setTimeout(60_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); };

test('a moderator picks what he is told about, sets quiet hours, and adds, tests and removes a phone', async ({ page }) => {
  const e = createECDH('prime256v1'); e.generateKeys();
  await page.addInitScript((s) => {
    Object.defineProperty(window, 'Notification', { value: { requestPermission: async () => 'granted', permission: 'default' }, configurable: true }); Object.defineProperty(window, 'PushManager', { value: function () {}, configurable: true });
    const reg = { pushManager: { getSubscription: async () => null, subscribe: async () => s } };
    Object.defineProperty(navigator, 'serviceWorker', { value: { register: async () => reg, ready: Promise.resolve(reg), getRegistrations: async () => [], addEventListener() {} }, configurable: true });
  }, { endpoint: `https://fcm.googleapis.com/fcm/send/${randomBytes(12).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } });
  await ready(page); await page.goto('/staff/shift'); await page.getByRole('link', { name: 'Alerts on my phone' }).click(); await expect(page.getByText('MCSA: something is waiting for you. Open MCSA when you can.')).toBeVisible(); await clean(page);
  const box = page.getByLabel('A report comes in'); await box.check(); await page.getByLabel('From').selectOption('22'); await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('Nothing was saved'); await expect(box).toBeChecked(); await page.getByLabel('Until').selectOption('6'); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible();
  await page.goto('/staff/shift/alerts'); await expect(box).toBeChecked(); await expect(page.getByLabel('Until')).toHaveValue('6');
  await page.getByRole('button', { name: 'Turn on alerts on this phone' }).click(); await expect(page.getByRole('status').filter({ hasText: 'Added.' })).toBeVisible(); await expect(page.getByText('Not tested yet.')).toBeVisible(); await clean(page);
  await page.getByRole('button', { name: /^Send a test/ }).click(); await expect(page.getByText('sent. The phone has not said it was shown.')).toBeVisible();
  await page.getByRole('button', { name: /^Remove/ }).click(); await expect(page.getByText('No phone of yours is set up.')).toBeVisible();
  await box.uncheck(); await page.getByLabel('From').selectOption(''); await page.getByLabel('Until').selectOption(''); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByRole('status').filter({ hasText: 'Saved.' })).toBeVisible();
});

test('facts are written down, opened with a reason, and decided once; the app says it sent nothing', async ({ page }) => {
  await ready(page); const facts = 'synthetic ' + randomBytes(5).toString('hex'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const before = (await db.query('SELECT id FROM operational.outside_reports')).rows.map((r) => r.id);
  try {
    await page.goto('/moderate/outside'); await clean(page); await page.getByLabel('A child').check(); await page.getByLabel('What you know').fill(facts); await page.getByRole('button', { name: 'Save, and ask the team' }).click();
    await expect(page.getByRole('status')).toContainText('Nothing was sent outside MCSA'); await expect(page.getByText(facts)).toHaveCount(0);
    const id = (await db.query('SELECT id FROM operational.outside_reports WHERE NOT (id = ANY($1::uuid[]))', [before])).rows[0].id, card = page.locator(`form[action="/moderate/outside/${id}"]`);
    await card.getByLabel('Why you open it').fill('synthetic: to decide'); await card.getByRole('button', { name: /^Read it and decide/ }).click(); await expect(page.getByText(facts)).toBeVisible(); await clean(page);
    await page.getByRole('radio', { name: 'A person reports it' }).check(); await page.getByRole('textbox', { name: 'Why', exact: true }).fill('synthetic why'); await page.getByRole('button', { name: 'Save the decision' }).click();
    await expect(page.getByRole('alert')).toContainText('write who does it'); await expect(page.getByRole('textbox', { name: 'Why', exact: true })).toHaveValue('synthetic why'); await page.getByLabel(/^Who reports it/).fill('synthetic colleague'); await page.getByRole('button', { name: 'Save the decision' }).click();
    await expect(page.getByRole('status')).toContainText('Your decision is written down'); await card.getByLabel('Why you open it').fill('synthetic: again'); await card.getByRole('button', { name: /^Read it again/ }).click();
    await expect(page.getByText('MCSA sent nothing.')).toBeVisible(); await expect(page.getByRole('button', { name: 'Save the decision' })).toHaveCount(0); await clean(page);
  } finally { await db.query('DELETE FROM operational.outside_reports WHERE NOT (id = ANY($1::uuid[]))', [before]); await db.end(); }
});
