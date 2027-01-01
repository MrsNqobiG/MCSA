import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/** F901, no signal at all. An update of the app clears the old saved files, so a page that is still open may ask for a Profile the phone no longer has. */
test.use({ actionTimeout: 8000, viewport: { width: 320, height: 640 } });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
async function joined(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'po_' + Math.random().toString(36).slice(2, 10))).toBe(200);
}
const you = (page: Page) => page.locator('[data-action="tb.go"]', { hasText: 'You' }).click();
/** every request fails, and the saved copy of the app is gone */
async function nothing(page: Page) {
  await page.evaluate(async () => { for (const k of await caches.keys()) { const c = await caches.open(k); for (const r of await c.keys()) if (new URL(r.url).pathname.startsWith('/_app/')) await c.delete(r); } });
  await page.context().route('**/*', (r) => r.abort('internetdisconnected'));
}

for (const saved of [true, false]) test(`no signal, ${saved ? 'and Profile is on his phone: it opens' : 'and the phone has no copy of Profile any more: he has Settings, Back and Help, never an empty screen'}`, async ({ page, browserName }) => {
  await joined(page); await page.goto('/?screen=home'); await expect(page.locator('.phone[data-screen="home"]')).toBeVisible(); await page.waitForLoadState('networkidle');
  // the phone saves the app in the background: until it is done, a file could come in after it was taken away
  let had = -1; await expect.poll(async () => { const n = await page.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; }); const same = n === had; had = n; return same; }, { timeout: 30_000, intervals: [1500] }).toBe(true);
  if (saved) { await you(page); await expect(page.locator('[data-screen-label="A14 Profile"]')).toBeVisible(); await page.locator('[data-action="tb.go"]', { hasText: 'Majita' }).click(); await page.context().route('**/*', (r) => r.abort('internetdisconnected')); }
  else await nothing(page);
  await you(page);
  if (saved) { await expect(page.locator('[data-screen-label="A14 Profile"]')).toBeVisible(); return; }
  // Firefox may still have the file in its own store, which a page can't empty: then Profile itself comes, which is better still
  const wait = page.locator('.wait'); await expect(page.locator('[data-screen-label="A14 Profile"], .wait [role="alert"]')).toBeVisible();
  if (browserName === 'firefox' && await page.locator('[data-screen-label="A14 Profile"]').isVisible()) return;
  await expect(wait.getByRole('alert')).toContainText('We could not get this page');
  for (const name of ['Back', 'Settings', 'Try again']) await expect(wait.getByRole('button', { name }), browserName).toBeVisible();
  await expect(wait.getByRole('link', { name: 'Help' })).toBeVisible();
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).click(); await expect(page.locator(NUMBERS).first()).toBeVisible();
});
