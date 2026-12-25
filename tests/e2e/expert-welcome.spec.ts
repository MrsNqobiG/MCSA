import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F176 (N107) — a checked professional says yes, and a man sees "New here" beside his name; no takes it away. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('men see that he is new only after his yes', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL }, ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e); test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    expect((await mc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'nw_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    expect((await mc.request.get('/expert/welcome')).status()).toBe(403);
    // a phone keeps the list for a minute, so each look is a fresh phone with his sign-in
    const look = async (shown: boolean) => {
      const c = await browser.newContext({ ...VP, storageState: await mc.storageState() }), m = await c.newPage(), row = m.locator('[data-action="ex.open"]').filter({ hasText: expert as string });
      try { await m.goto('/?screen=experts'); await expect(row).toBeVisible(); await expect(row.locator('[data-new]')).toHaveCount(shown ? 1 : 0); if (shown) await clean(m); } finally { await c.close(); }
    };
    await look(false);
    await e.goto('/expert'); await e.getByRole('link', { name: 'Welcome to the team' }).click(); await expect(e.getByLabel('Yes, show it')).not.toBeChecked(); await clean(e);
    await e.getByLabel('Yes, show it').check(); await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('status')).toContainText('Saved. Men see it within a minute'); await clean(e);
    await look(true);
    await e.getByLabel('No', { exact: true }).check(); await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('status')).toContainText('It is off within a minute.');
    await look(false);
  } finally { await ec.close(); await mc.close(); }
});
