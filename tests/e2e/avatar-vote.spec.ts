import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F199 (ON-21, ON-22, ON-23): he asks, three brothers say yes on their own screens, and he reads what it means. Real server and saved data. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
async function man(browser: Browser, baseURL: string) {
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
  const handle = 'av_' + Math.random().toString(36).slice(2, 10), page = await c.newPage();
  const r = await c.request.post('/api/auth/signup', { headers: { origin: baseURL }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } });
  expect(r.ok(), await r.text()).toBeTruthy();
  return { c, page, handle };
}
/** his card, however many others are asking */
async function card(page: Page, handle: string) {
  await page.goto('/avatar/votes');
  const it = page.locator(`[data-ask="${handle}"]`), more = page.getByRole('button', { name: 'Show more' });
  await expect(page.locator('main[data-state="ok"]')).toBeVisible();
  while (!(await it.count()) && (await more.count())) { const n = await page.locator('[data-ask]').count(); await more.click(); await expect.poll(() => page.locator('[data-ask]').count()).toBeGreaterThan(n); }
  return it;
}

test('he asks, three brothers say yes, and he is told what he can and cannot do with it', async ({ browser, baseURL, request }) => {
  test.setTimeout(120_000);
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const [him, a, b, c] = [await man(browser, baseURL!), await man(browser, baseURL!), await man(browser, baseURL!), await man(browser, baseURL!)];
  try {
    const p = him.page, main = p.locator('main');
    await p.goto('/profile/avatar'); await p.getByRole('link', { name: 'Ask the brothers for a new avatar' }).click();
    await expect(main).toContainText("We can't make new avatars yet."); await clean(p); // said before he asks
    // no signal: nothing was asked, and it says so
    await p.route('**/api/avatar/ask', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
    await p.getByRole('button', { name: 'Ask the brothers' }).click(); await expect(p.getByRole('alert')).toContainText("MCSA didn't answer");
    await p.unroute('**/api/avatar/ask');
    await p.getByRole('button', { name: 'Ask the brothers' }).click();
    await expect(p.getByRole('heading', { name: 'You asked the brothers' })).toBeFocused(); await clean(p);

    for (const m of [a, b, c]) {
      const his = await card(m.page, him.handle);
      await his.getByRole('button', { name: `Yes, do-over for ${him.handle}` }).click();
      await expect(his.getByRole('status')).toContainText('You said yes. He is not told who did.');
      if (m === a) {
        await clean(a.page); await a.page.reload();
        const again = await card(a.page, him.handle); await expect(again).toContainText('You said yes.'); await expect(again.getByRole('button', { name: /^Yes/ })).toHaveCount(0); // saved
        await p.reload(); await expect(main).toHaveAttribute('data-state', 'open'); await expect(main).not.toContainText(a.handle);
      }
    }
    await p.reload(); await expect(p.getByRole('heading', { name: 'The brothers said yes' })).toBeVisible();
    await expect(main).toContainText("We can't make one for you yet."); await clean(p);
    for (const m of [a, b, c]) await expect(main).not.toContainText(m.handle);
    const bell = await (await him.c.request.get('/api/notifications')).json();
    expect(JSON.stringify(bell)).toContain('The brothers said yes to a new avatar');
    await p.getByRole('link', { name: 'Open the gallery' }).click(); await expect(p).toHaveURL(/\/avatar\/gallery/);
    await expect(await card((await man(browser, baseURL!)).page, him.handle)).toHaveCount(0); // closed: nobody else is asked
  } finally { await Promise.all([him, a, b, c].map((m) => m.c.close())); }
});

test('he takes it back; dark mode reads well; signed out says so', async ({ browser, baseURL, request, page }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const him = await man(browser, baseURL!);
  try {
    await him.page.emulateMedia({ colorScheme: 'dark' });
    await him.page.goto('/avatar/ask'); await him.page.getByRole('button', { name: 'Ask the brothers' }).click(); await expect(him.page.locator('main')).toHaveAttribute('data-state', 'open'); await clean(him.page);
    await him.page.getByRole('button', { name: 'Take it back' }).click(); await him.page.getByRole('alertdialog').getByRole('button', { name: 'Take it back' }).click();
    await expect(him.page.getByRole('status')).toContainText('Taken back.'); await expect(him.page.getByRole('button', { name: 'Ask the brothers' })).toBeVisible();
    await him.page.goto('/avatar/votes'); await expect(him.page.locator('main[data-state="ok"]')).toBeVisible(); await clean(him.page);
  } finally { await him.c.close(); }
  await page.goto('/avatar/ask'); await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out');
});
