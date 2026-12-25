import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F48 (N91, N92, BM-09): his own reminder and the ways out when he is stuck. Kept on his phone; Home never says what the Plan is. */
test.use({ viewport: { width: 320, height: 640 }, timezoneId: 'Africa/Johannesburg' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
async function plan(page: Page, title = 'zebra words of mine') {
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill(title);
  await page.getByLabel('When…').fill('after supper'); await page.getByLabel('I will…').fill('walk to the gate');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/plans\/\d+\?started=1$/);
}

test('he sets a reminder: Home says so at its time, never what it is about, and it goes when he answers', async ({ page }) => {
  await page.clock.setSystemTime(new Date('2026-12-23T17:30:00+02:00')); // a Wednesday
  await page.goto('/signin');
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'pr_' + randomBytes(4).toString('hex'))).toBe(200);
  const sent: string[] = []; page.on('request', (r) => sent.push(r.url() + (r.postData() ?? '')));
  await plan(page);
  const box = page.getByRole('region', { name: 'Reminder' });
  await expect(box).toContainText('None. You choose if you want one.');
  await box.getByRole('button', { name: 'Set a reminder' }).click();
  await expect(box.getByLabel('Monday')).toBeFocused();
  await box.getByRole('button', { name: 'Save the reminder' }).click();
  await expect(box.getByRole('alert')).toHaveText('Pick at least one day.');
  await box.getByLabel('Wednesday').check();
  await box.getByRole('button', { name: 'Save the reminder' }).click();
  await expect(box.getByRole('alert')).toHaveText('Pick a time.');
  await clean(page);
  await box.getByLabel('What time?').fill('18:05');
  await box.getByRole('button', { name: 'Save the reminder' }).click();
  await expect(box).toContainText('Wednesday at 18:05');
  await expect(box.getByRole('button', { name: 'Change the reminder' })).toBeFocused();
  await page.reload();
  await expect(box).toContainText('Wednesday at 18:05');
  const card = page.locator('[data-today]'), it = card.getByRole('link', { name: 'A reminder you set' });
  await page.goto('/?screen=home');
  await expect(card.getByRole('link', { name: 'Your next step' })).toBeVisible(); // half an hour early
  await expect(it).toHaveCount(0);
  await page.clock.setSystemTime(new Date('2026-12-23T18:06:00+02:00'));
  await page.goto('/?screen=home');
  await expect(it).toBeVisible();
  expect(await card.innerText()).not.toMatch(/zebra|gate/);
  await it.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('zebra words of mine');
  await page.getByRole('button', { name: 'Not today', exact: true }).click();
  await expect(page.getByText('Not today. That is fine.').first()).toBeVisible();
  await page.goto('/?screen=home');
  await expect(card.getByRole('link', { name: 'Your next step' })).toBeVisible();
  await expect(it).toHaveCount(0);
  expect(sent.join(' ')).not.toMatch(/zebra|gate|18:05/);
  await page.goto('/better-man/plans');
  await expect(page.getByText('Reminder at 18:05')).toBeVisible();
  await page.getByRole('link', { name: /zebra/ }).click();
  await box.getByRole('button', { name: 'Turn it off' }).click();
  await expect(box).toContainText('None. You choose if you want one.');
});

test('Home is open when its time comes: it shows without him doing anything', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T18:04:30+02:00') });
  await page.goto('/signin');
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'pr_' + randomBytes(4).toString('hex'))).toBe(200);
  await plan(page);
  const box = page.getByRole('region', { name: 'Reminder' });
  await box.getByRole('button', { name: 'Set a reminder' }).click();
  await box.getByLabel('Wednesday').check(); await box.getByLabel('What time?').fill('18:30');
  await box.getByRole('button', { name: 'Save the reminder' }).click();
  await expect(box).toContainText('Wednesday at 18:30');
  await page.goto('/?screen=home');
  await expect(page.getByRole('link', { name: 'Your next step' })).toBeVisible();
  await page.clock.fastForward('30:00');
  const it = page.getByRole('link', { name: 'A reminder you set' });
  await expect(it).toBeVisible();
  await page.clock.fastForward('06:00:00'); // Home stays open past midnight: Thursday is not his day
  await expect(it).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Your next step' })).toBeVisible();
  // a second Plan due at the same time: one line, and it opens the list
  await plan(page, 'second one');
  await box.getByRole('button', { name: 'Set a reminder' }).click();
  for (const d of ['Wednesday', 'Thursday']) await box.getByLabel(d).check();
  await box.getByLabel('What time?').fill('00:01');
  await box.getByRole('button', { name: 'Save the reminder' }).click();
  await expect(box).toContainText('Wednesday, Thursday at 00:01');
  await page.goto('/?screen=home');
  await expect(it).toHaveAttribute('href', /\/better-man\/plans\/\d+$/);
  await page.clock.fastForward((167 * 60 + 15) * 60_000); // the next Wednesday, about 23:50
  await page.goto('/?screen=home');
  await expect(it).toHaveAttribute('href', '/better-man/plans');
});

test('Stuck? gives him ways on, and a day he showed up can become a win in his own words', async ({ page }) => {
  await plan(page);
  const more = page.getByRole('button', { name: 'Stuck?' });
  await expect(page.getByRole('link', { name: 'Ask my crew' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Share this as a win' })).toHaveCount(0);
  await more.click();
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  for (const [name, href] of [['Try a short tool', '/tools'], ['Ask my crew', '/crews'], ['Talk to a professional', '/?screen=experts']]) await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
  await clean(page);
  await page.getByRole('button', { name: 'Make the step smaller' }).click();
  await expect(page.getByLabel('I will…')).toBeFocused();
  await page.getByLabel('I will…').fill('put on my shoes');
  await page.getByRole('button', { name: 'Save the step' }).click();
  await expect(page.getByText('When after supper, I will put on my shoes.')).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  const writes: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r.url()); });
  await page.getByRole('button', { name: 'Share this as a win' }).click();
  await expect(page).toHaveURL(/\/wins\/new$/);
  await expect(page.locator('textarea')).toHaveValue('zebra words of mine');
  expect(writes).toEqual([]);
});

test('a full phone: it says so once, keeps what he picked, and never looks saved', async ({ page }) => {
  await page.addInitScript(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (...a: Parameters<typeof put>) { if ((window as unknown as { full?: boolean }).full) throw new DOMException('full', 'QuotaExceededError'); return put.apply(this, a); }; });
  await plan(page);
  const box = page.getByRole('region', { name: 'Reminder' }), full = (on: boolean) => page.evaluate((v) => { (window as unknown as { full: boolean }).full = v; }, on);
  await box.getByRole('button', { name: 'Set a reminder' }).click();
  await box.getByLabel('Friday').check(); await box.getByLabel('What time?').fill('07:15');
  await full(true);
  await box.getByRole('button', { name: 'Save the reminder' }).click();
  await expect(box.getByRole('alert')).toHaveText('That did not save. Try again.');
  await expect(box.getByLabel('Friday')).toBeChecked(); await expect(box.getByLabel('What time?')).toHaveValue('07:15');
  await expect(page.getByText('QuotaExceeded')).toHaveCount(0);
  await full(false);
  await box.getByRole('button', { name: 'Save the reminder' }).click();
  await expect(box).toContainText('Friday at 07:15');
  await full(true);
  await box.getByRole('button', { name: 'Turn it off' }).click();
  await expect(box.getByRole('alert')).toHaveText('That did not save. Try again.');
  await expect(box).toContainText('Friday at 07:15');
  // the step he is rewriting is kept as well
  await page.getByRole('button', { name: 'Change the step' }).click();
  await page.getByLabel('I will…').fill('stretch');
  await page.getByRole('button', { name: 'Save the step' }).click();
  await expect(page.getByText('Your words are still here.')).toBeVisible();
  await expect(page.getByLabel('I will…')).toHaveValue('stretch');
  await full(false);
  await page.getByRole('button', { name: 'Save the step' }).click();
  await expect(page.getByText('When after supper, I will stretch.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change the step' })).toBeFocused();
  await page.reload();
  await expect(box).toContainText('Friday at 07:15');
});
