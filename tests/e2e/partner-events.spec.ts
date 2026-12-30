import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsSyntheticAdmin, turn } from './targets';
import { letters } from './made-up';

/** F423 (N122, N12): an admin says which partner runs an event; men find it on the partner's page; off the list, the name goes. 320 px. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), page.url()).toEqual([]);
};
const day = (n: number) => new Date(Date.now() + n * 86_400_000 + 7_200_000).toISOString().slice(0, 11);
test.use({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' } as never);

test('a partner\'s event: posted by an admin, found on the partner\'s page, and nameless once the partner is off the list', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const tag = letters(), name = `Synthetic runners ${tag}`, title = `Run with us ${tag}`;
  await page.goto('/admin/partners'); await page.getByLabel('Name of the partner you type in').fill(name); await page.getByRole('button', { name: 'Type one in' }).click(); await page.getByLabel('Kind of partner').selectOption('fitness'); await page.getByLabel('What you offer').fill('We run on Sundays.'); await page.getByLabel('What it costs').fill('Free'); await page.getByLabel('Province').selectOption('Gauteng'); await page.getByLabel('English').check();
  await page.getByRole('button', { name: 'Save the draft' }).click(); await expect(page.getByRole('status')).toContainText('Saved.'); const at = page.url(), id = at.match(/partners\/([\w-]+)/)![1];
  await page.getByLabel('How did you check who this is?').fill('We met.'); await page.getByRole('checkbox', { name: /^The partne/ }).check(); await page.getByRole('button', { name: 'Put it on the list' }).click(); await expect(page.getByRole('status')).toBeVisible();

  // nobody runs it: refused, and what was typed is still there
  await page.goto('/admin/events'); await page.getByLabel('Type').selectOption('walk'); await page.getByLabel('Name', { exact: true }).fill(title); await page.getByLabel('What it is').fill('An easy run for men who have not run in years.'); await page.getByLabel('Starts (South African time)').fill(day(3) + '08:00'); await page.getByLabel('Ends').fill(day(3) + '09:00');
  await page.getByRole('button', { name: 'Post it' }).click(); await expect(page.getByRole('alert')).toContainText('Say who runs it. Nothing was posted.'); await expect(page.getByLabel('Name', { exact: true })).toHaveValue(title);
  await page.getByLabel('A community partner runs it').selectOption({ label: name }); await page.getByRole('button', { name: 'Post it' }).click(); await expect(page.getByRole('status')).toContainText('Posted.');
  const row = page.locator(`[data-event="${title}"]`); await expect(row).toContainText(`Run by ${name}, a community partner.`); await clean(page);

  const mc = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block', baseURL, viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
  try {
    const man = await mc.newPage(); await man.goto(`/partners/${id}`); await expect(man.getByRole('heading', { name: 'Coming up with them' })).toBeVisible(); await clean(man); await turn(man, 'dark'); await clean(man);
    await man.getByRole('link', { name: title }).click(); await man.waitForURL('**/events/on/**'); await expect(man.locator('dl')).toContainText(`${name}. Not a health professional.`); await clean(man);
    await man.getByRole('link', { name }).click(); await man.waitForURL(`**/partners/${id}`);
    await page.goto(at); await page.getByLabel(/^Why/).fill('A man said he was told to stop his medicine.'); await page.getByRole('button', { name: 'Take it off the list' }).click(); await expect(page.getByRole('status')).toBeVisible();
    // F483: who takes him off sees at once that men still plan to go
    await expect(page.locator('[data-events="1"]')).toContainText('An event this partner was to run is still to come. Men are not told.'); await clean(page);
    await page.goto('/admin'); await expect(page.locator('[data-waiting] a[href="/admin/events"]')).toContainText('with no partner on the list to run'); await page.goto(at); await page.getByRole('link', { name: 'Look, and call off what should not go on' }).click(); await page.waitForURL('**/admin/events');
    await man.goBack(); await man.reload(); await expect(man.locator('dl')).toContainText('A community partner. Not a health professional.'); await expect(man.locator('main')).not.toContainText(name);
    await page.goto('/admin/events'); await expect(row).toContainText('is not on the list now. Call it off if it should not go on.');
    await row.getByText('Call it off', { exact: true }).click(); await row.getByLabel('Why (the men read this)').fill('The partner left.'); await row.getByRole('button', { name: `Call off ${title}` }).click(); await expect(page.getByRole('status')).toContainText('Called off.');
  } finally { await mc.close(); }
});
