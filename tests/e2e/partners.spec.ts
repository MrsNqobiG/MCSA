import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsSyntheticAdmin } from './targets';

/** letters only: seven digits in a row read as a phone number, and a name that holds one is refused */
const letters = () => randomBytes(4).toString('hex').replace(/\d/g, (d) => 'ghijklmnop'[Number(d)]);
/** F268 (N123, CP-01, CP-02, CP-03, CP-05, N121, N122) — an admin's link, the partner's own steps, the check, and what men then read. Real screens at 320 px. */
const clean = async (page: Page) => {
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), page.url()).toEqual([]);
};
test('a partner joins by a link, is checked by an admin, is read by men, and comes off the moment he takes it off', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 });
  const VP = { ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL, viewport: { width: 320, height: 640 } }, pc = await browser.newContext(VP), mc = await browser.newContext(VP), tag = letters(), name = `Synthetic walkers ${tag}`, handle = `cpe_${tag}`;
  try {
    const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await page.goto('/admin'); await page.getByRole('link', { name: /^Community partners/ }).click(); await page.getByLabel('Name men will see').fill(name); await page.getByRole('button', { name: 'Make a link' }).click(); const link = (await page.locator('[data-link]').innerText()).trim(); expect(link).toMatch(/\/partner\/join\/[\w-]{32}$/); await clean(page);
    const p = await pc.newPage(); await p.goto(link); await expect(p.locator('main')).toContainText('Sign in first'); expect(await p.content()).not.toContain(a as string); await clean(p);
    expect((await pc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).status()).toBe(200);
    expect((await pc.request.get('/partner')).status()).toBe(404); expect((await pc.request.get('/admin/partners')).status()).toBe(403);
    await p.goto(link); await p.getByRole('button', { name: 'Accept and start' }).click(); await expect(p.getByRole('status')).toContainText('You are in.'); await clean(p); await expect(p.getByRole('button', { name: 'Send it to the admins' })).toHaveCount(0);
    // his words come back to him when one is refused
    await p.getByRole('link', { name: 'What men will read' }).click(); await p.getByLabel('Kind of partner').selectOption('fitness'); await p.getByLabel('What you offer').fill('Find us on WhatsApp'); await p.getByLabel('What it costs').fill('Free'); await p.getByLabel('Province').selectOption('Gauteng'); await p.getByLabel('isiZulu').check(); await clean(p);
    await p.getByRole('button', { name: 'Save' }).click(); await expect(p.getByRole('alert')).toContainText('Leave out phone numbers'); await expect(p.getByLabel('What you offer')).toHaveValue('Find us on WhatsApp'); await expect(p.getByLabel('isiZulu')).toBeChecked();
    await p.getByLabel('What you offer').fill('We walk on Saturdays at eight.'); await p.getByLabel(/^A body you belong to/).fill('Made-up walking council'); await p.getByRole('button', { name: 'Save' }).click(); await expect(p.getByRole('status')).toContainText('Saved');
    for (const [to, tick, press] of [['How partners work here', /^I read this and I keep/, 'Sign'], ['When a man is not well', /^I read this, and I know/, 'Done']] as const) { await p.getByRole('link', { name: to }).click(); await expect(p.getByRole('heading', { level: 1 })).toHaveText(to); await clean(p); await p.getByRole('checkbox', { name: tick }).check(); await p.getByRole('button', { name: press, exact: true }).click(); await expect(p.getByRole('heading', { level: 1 })).toHaveText(name); }
    await p.getByRole('button', { name: 'Send it to the admins' }).click(); await expect(p.getByRole('status')).toContainText('Sent.');

    await page.goto('/admin/partners'); await page.locator('[data-partner="waiting"]').getByRole('link', { name }).click(); await expect(page.locator('main')).toContainText('Made-up walking council'); expect(await page.content()).not.toContain(handle); await clean(page);
    await page.getByLabel('How did you check who this is?').fill('I met him at the park.'); await page.getByLabel('How did you check with Made-up walking council?').fill('I called them.'); await page.getByRole('button', { name: 'Put it on the list' }).click(); await expect(page.getByRole('status')).toContainText('It is live.');

    const man = await mc.newPage(); await man.goto('/partners'); await man.waitForLoadState('networkidle'); const card = man.locator('.list-real li', { hasText: name }); await expect(card).toContainText('Not a health professional'); await clean(man);
    await man.getByLabel('Kind of partner', { exact: true }).selectOption('faith'); await expect(card).toHaveCount(0); await man.getByRole('button', { name: 'Clear filters' }).click(); await card.getByRole('link').click();
    await expect(man.getByRole('heading', { level: 1 })).toHaveText(name); const at = man.url(); await expect(man.locator('main')).toContainText('We walk on Saturdays at eight.'); await expect(man.locator('main')).not.toContainText('Demo data'); expect(await man.content()).not.toMatch(new RegExp(`${handle}|walking council|at the park`)); await clean(man);
    await expect(man.getByRole('link', { name: 'Report a concern about this partner' })).toHaveAttribute('href', /\/settings\/contact\?partner=Synthetic/);

    // his own side: a total under ten is never told; a lesson of his own; and off means off at once
    await p.goto('/?screen=home'); const doors = (await (await pc.request.get('/api/me')).json()).doors.map((d: { href: string }) => d.href); expect(doors).toContain('/partner');
    await p.goto('/partner'); await expect(p.locator('main')).toContainText('Opened fewer than 10 times'); await expect(p.getByRole('link', { name: /worried about him/ })).toHaveAttribute('href', '/worried'); await clean(p);
    await p.getByLabel('Name of a new lesson').fill('Walk first'); await p.getByRole('button', { name: 'Start the lesson' }).click(); await expect(p.getByRole('heading', { level: 1 })).toHaveText('Walk first'); await clean(p); await p.getByLabel('The lesson', { exact: true }).fill('Walk with him.'); await p.getByLabel('Sources', { exact: true }).fill('Our own words'); await p.getByRole('checkbox', { name: /^I wrote this/ }).check(); await p.getByRole('button', { name: 'Sign and send for a second look' }).click(); await expect(p.getByRole('status')).toContainText('A professional looks at it next.');
    await p.goto('/partner'); await p.getByRole('button', { name: 'Take it off, to change it' }).click(); await expect(p.getByRole('status')).toContainText('It is off the list.');
    await man.goto(at); await expect(man.getByRole('status').first()).toContainText('No longer listed.'); await expect(man.locator('main')).not.toContainText('Saturdays'); await clean(man); await man.goto('/partners'); await expect(man.getByText(name)).toHaveCount(0);
  } finally { await Promise.all([pc.close(), mc.close()]); }
});
test('a partner with no account is typed in, listed only with the partner\'s yes, and taken off with the reason', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const name = `Synthetic coach ${letters()}`;
  await page.goto('/admin/partners'); await page.getByLabel('Name of the partner you type in').fill(name); await page.getByRole('button', { name: 'Type one in' }).click(); await page.getByLabel('Kind of partner').selectOption('healer'); await page.getByLabel('What you offer').fill('A made-up offer.'); await page.getByLabel('What it costs').fill('R50'); await page.getByLabel('Province').selectOption('Limpopo'); await page.getByLabel('English').check(); await clean(page);
  await page.getByRole('button', { name: 'Save the draft' }).click(); await expect(page.getByRole('status')).toContainText('Saved.'); await page.getByLabel('How did you check who this is?').fill('We met.'); await page.getByRole('checkbox', { name: /^The partner read/ }).check(); await page.getByRole('button', { name: 'Put it on the list' }).click(); await expect(page.getByRole('status')).toContainText('It is live.');
  const id = page.url().match(/partners\/([\w-]+)/)![1]; expect((await page.request.get(`/api/partners/${id}`)).status()).toBe(200); await page.getByLabel(/^Why/).fill('A man said he was told to stop his medicine.'); await page.getByRole('button', { name: 'Take it off the list' }).click(); await expect(page.locator('main')).toContainText('A man said he was told'); expect(await (await page.request.get(`/api/partners/${id}`)).json()).toEqual({ gone: true });
});
