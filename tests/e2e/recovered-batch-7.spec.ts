import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** G51: HP-24 with ST-20 and HP-25, N30, N28, N110 — recovered from Gemini; only the next session has a server behind it. */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
test.use({ viewport: { width: 320, height: 640 } });

const LINKS = [
  { link: 'Free sessions and codes', code: 'HP-24', first: 'The app takes no payments.' },
  { link: 'What a professional sees', code: 'N28', first: "isn't built yet" },
  { link: 'Refer a brother', code: 'N110', first: "You can't send a professional's card from the app yet." }
];
for (const { link, code, first } of LINKS) {
  test(`${code}: reached from My bookings, says what is not built, and offers nothing that pretends`, async ({ page }) => {
    await page.goto('/bookings');
    await page.getByRole('link', { name: link }).click();
    await expect(page.locator('main .lede')).toContainText(first);
    await expect(page.locator('main').locator('button, input, textarea, form')).toHaveCount(0);
    await shell(page, code);
  });
}

const at = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const row = (id: string, status: string, startsAt: string) => ({ id, expertHandle: `Pro_${id}`, mode: 'Call', day: 'Thu', time: '10:00', startsAt, status });

test('N30: shows his soonest confirmed session, and no Join button', async ({ page }) => {
  await page.route('**/api/bookings', (r) => r.fulfill({ json: { ok: true, bookings: [row('later', 'confirmed', at(48)), row('asked', 'requested', at(2)), row('soon', 'confirmed', at(24))] } }));
  await page.goto('/bookings/session');
  await expect(page.locator('main [role="status"]')).toContainText('Pro_soon');
  await expect(page.locator('main')).not.toContainText('Pro_asked');
  await expect(page.getByRole('button', { name: /join/i })).toHaveCount(0);
  await shell(page, 'N30');
});

test('N30: a failure is never "no session", and Try again works', async ({ page }) => {
  let fail = true;
  await page.route('**/api/bookings', (r) => (fail ? r.fulfill({ status: 500, body: '' }) : r.fulfill({ json: { ok: true, bookings: [] } })));
  await page.goto('/bookings/session');
  const said = page.locator('main [role="status"]');
  await expect(said).toContainText("Couldn't get your bookings");
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(said).toContainText('You have no confirmed session coming up.');
});

test('N30: signed out, it says so', async ({ page }) => {
  await page.route('**/api/bookings', (r) => r.fulfill({ status: 401, json: { ok: false } }));
  await page.goto('/bookings/session');
  await expect(page.locator('main [role="status"]')).toContainText('Help never needs an account.');
});
