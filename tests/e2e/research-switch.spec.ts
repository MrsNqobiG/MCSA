import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { letters } from './made-up';
import { settled, turn } from './targets';

/** F429 (ST-10) — the research switch on "Research: your say" is the same one as in the privacy centre: his press is kept, both pages say the same, and his receipt holds the words he read. */
test.use({ viewport: { width: 320, height: 640 }, contextOptions: { reducedMotion: 'reduce' } });
const clean = async (page: Page) => {
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
const held = (page: Page) => page.evaluate(async () => (await (await fetch('/api/consent')).json()).consents.research as boolean);

test('off until he switches it on; both pages agree; off again at once, and a failed save claims nothing', async ({ page, request, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/privacy/research');
  const main = page.locator('main[data-screen-code="ST-10"]'), state = main.locator('[data-switch]');
  await expect(main).toContainText('Sign in to see your own switch.'); await expect(state).toHaveCount(0);
  expect((await page.context().request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'rsw_' + letters(), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).status()).toBe(200);
  await page.goto('/privacy/research');
  await expect(state).toHaveText('It is off.');
  const words = (await main.locator('#a-w strong').innerText()).trim(); expect(words.length).toBeGreaterThan(20);
  await clean(page);

  // nothing gets through: it says so, and the switch is still what the server holds
  await page.route('**/privacy/research?/totals', (r) => r.abort());
  await main.getByRole('button', { name: 'Switch it on' }).click();
  await expect(main.getByRole('alert')).toContainText("MCSA didn't answer"); await expect(state).toHaveText('It is off.');
  await page.unroute('**/privacy/research?/totals'); expect(await held(page)).toBe(false);

  await main.getByRole('button', { name: 'Switch it on' }).click();
  await expect(main.getByRole('status')).toHaveText('The research switch is on.'); await expect(state).toHaveText('It is on.');
  expect(await held(page)).toBe(true);
  await turn(page, 'dark'); await page.evaluate(() => document.documentElement.style.setProperty('--access-text', '2')); await clean(page);
  await page.goto('/privacy/receipts'); await page.getByRole('link', { name: /^Research: yes/ }).first().click(); await page.waitForURL(/receipts\/./); await expect(page.locator('main')).toContainText(words);

  // the privacy centre shows the same switch, and what he does there shows here
  await page.goto('/?screen=privacy');
  const row = page.locator('[data-action="c.toggle"]').nth(2); await expect(row).toHaveAttribute('aria-checked', 'true');
  for (const part of words.split(' — ')) await expect(row).toContainText(part);
  const saved = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/consent' && r.request().method() === 'POST' && r.ok()); await row.click(); await saved;
  await page.goto('/privacy/research'); await expect(state).toHaveText('It is off.');

  // on and off again, here
  await main.getByRole('button', { name: 'Switch it on' }).click(); await expect(state).toHaveText('It is on.');
  await main.getByRole('button', { name: 'Switch it off' }).click();
  await expect(main.getByRole('status')).toContainText('The research switch is off.'); expect(await held(page)).toBe(false);
  // signed out, a press asks for the sign-in and saves nothing
  const out = await request.post('/privacy/research?/totals', { headers: { origin: baseURL! }, form: { say: 'on', version: '0'.repeat(16) }, maxRedirects: 0 });
  expect([303, 200]).toContain(out.status()); expect(await out.text()).not.toContain('research switch is on');
});
