import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F182 (PR-46) — he can't make a session, names a colleague, and the man reads both and picks for himself. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); // F354: a page that has only half arrived has nothing to measure
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('the man is told once, with the name, and nothing is booked for him', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin }, all = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [ec, cc, mc] = all;
  try {
    const e = await ec.newPage(), c = await cc.newPage(), expert = await signInAsSyntheticExpert(e), mate = await signInAsSyntheticExpert(c); test.skip(!expert || !mate, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    expect(mate).not.toBe(expert); const man = 'hv_' + Math.random().toString(36).slice(2, 10);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const soon = new Date(Date.now() + 3 * 86_400_000), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][soon.getUTCDay()];
    expect((await mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: expert, mode: 'Text', day, time: '12:00' } })).ok()).toBeTruthy(); expect((await mc.request.get('/expert/handover')).status()).toBe(403);
    await e.goto('/expert/bookings'); await e.getByRole('link', { name: "Can't make several? Tell the men together" }).click(); await clean(e);
    await e.getByRole('button', { name: 'Tell these men' }).click(); await expect(e.getByRole('alert')).toContainText('Tick at least one');
    await e.getByRole('checkbox', { name: man }).check(); await e.getByLabel('Name a colleague').selectOption(mate as string); await e.getByRole('button', { name: 'Tell these men' }).click();
    await expect(e.getByRole('status')).toHaveText('1 man is told.'); await expect(e.locator('main')).toContainText('No session is waiting for you.'); await clean(e);
    const m = await mc.newPage(); await m.goto('/bookings'); await expect(m.locator('[data-suggests]')).toContainText(`They suggest ${mate}`); await clean(m); await m.goto('/?screen=notifs'); await expect(m.locator('main')).toContainText(`They suggest ${mate}`);
    await c.goto('/expert/bookings'); await expect(c.locator('main')).not.toContainText(man);
  } finally { await Promise.all(all.map((x) => x.close())); }
});
