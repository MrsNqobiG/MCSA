import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsSyntheticExpert } from './targets';

/** F222 (PR-33, PR-34) — a professional asks, the man reads what a yes means and says it, the colleague sees his name, and he takes it back. Real screens at 320 px. */
const clean = async (page: Page) => {
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('nothing is shared before his yes, and nothing after he stops it', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin }, all = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [ec, cc, mc] = all;
  try {
    const e = await ec.newPage(), c = await cc.newPage(), expert = await signInAsSyntheticExpert(e), mate = await signInAsSyntheticExpert(c) as string; test.skip(!expert || !mate, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'rv_' + Math.random().toString(36).slice(2, 10);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const soon = new Date(Date.now() + 3 * 86_400_000), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][soon.getUTCDay()];
    expect((await mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: expert, mode: 'Text', day, time: '12:00' } })).ok()).toBeTruthy(); expect((await mc.request.get('/expert/referrals')).status()).toBe(403);
    await e.goto('/expert/bookings'); await e.getByRole('button', { name: `Confirm ${man}` }).click(); await expect(e.getByRole('button', { name: `Confirm ${man}` })).toHaveCount(0);
    await e.getByRole('link', { name: 'Pass a man on to a colleague' }).click(); await expect(e.getByRole('heading', { level: 1 })).toHaveText('Pass a man on'); await clean(e); // the click does not wait for the next page
    await e.getByLabel('Which man').selectOption({ index: 1 }); await e.getByLabel('Which colleague').selectOption(mate); await e.getByRole('button', { name: 'Ask him' }).click();
    await expect(e.getByRole('status')).toContainText('He is asked.'); const mine = e.locator('[data-referral]').filter({ hasText: man }); await expect(mine).toHaveAttribute('data-where', 'waiting'); await clean(e);
    await c.goto('/expert/referrals'); await expect(c.locator('main')).not.toContainText(man);

    const m = await mc.newPage(); await m.goto('/bookings'); await m.getByRole('link', { name: 'Passing you to a colleague' }).click();
    await expect(m.getByRole('heading', { level: 1 })).toHaveText(`May ${expert} give your name to ${mate}?`); await clean(m);
    const [yes, no] = await Promise.all(['Yes, give my name', "No, don't"].map((x) => m.getByRole('button', { name: x }).boundingBox())); expect([yes!.width, yes!.height]).toEqual([no!.width, no!.height]);
    await m.getByRole('button', { name: 'Yes, give my name' }).click(); await expect(m.locator('main')).toHaveAttribute('data-state', 'agreed'); await clean(m);
    await c.goto('/expert/referrals'); await expect(c.locator('[data-passed]').filter({ hasText: man })).toContainText(`From ${expert}`); await clean(c);
    await e.goto('/expert/referrals'); await expect(mine).toHaveAttribute('data-where', 'received');
    await m.reload(); await m.getByRole('button', { name: 'Stop sharing my name' }).click(); await expect(m.locator('main')).toHaveAttribute('data-state', 'refused');
    await c.reload(); await expect(c.locator('main')).not.toContainText(man); await e.reload(); await expect(mine).toContainText('He said no.');
  } finally { await Promise.all(all.map((x) => x.close())); }
});
