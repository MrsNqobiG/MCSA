import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F172 (N98) — he picks what he works towards, says who sees it, starts a Plan from it, and another man reads it. Real screens. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('private at first, then shown to any man, and each pick leads to a Plan and a crew', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const headers = { origin: baseURL! }, tag = Math.random().toString(36).slice(2, 9), VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' as const };
  const [a, b] = await Promise.all([browser.newContext(VP), browser.newContext(VP)]);
  try {
    const p = await a.newPage(); await p.goto('/profile/aims'); await expect(p.getByRole('main').getByRole('link', { name: 'Sign in' })).toBeVisible();
    test.skip(!(await (await a.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
    for (const [c, h] of [[a, `aa_${tag}`], [b, `ab_${tag}`]] as const) expect((await c.request.post('/api/auth/signup', { headers, data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const read = async () => (await (await b.request.get(`/api/members/aa_${tag}`)).json()).aims;

    await p.goto('/profile/edit'); await p.getByRole('link', { name: 'What are you working towards?' }).click();
    await expect(p.getByLabel('Nobody. Just me')).toBeChecked(); await clean(p);
    for (const x of ['A life with no debt', 'Steady work', 'My own business', 'A father who is there']) await p.getByLabel(x).check();
    await p.getByRole('button', { name: 'Done' }).click(); await expect(p.getByRole('alert')).toContainText('Pick at most 3'); await expect(p.getByLabel('Steady work')).toBeChecked(); // his picks are still there
    await p.getByLabel('Steady work').uncheck(); await p.getByRole('button', { name: 'Done' }).click(); await expect(p.getByRole('status')).toHaveText('Saved.'); await clean(p); expect(await read()).toEqual([]);
    await p.getByLabel('Any man on MCSA').check(); await p.getByRole('button', { name: 'Done' }).click(); await expect(p.getByRole('status')).toHaveText('Saved.');
    expect(await read()).toEqual(['My own business', 'A life with no debt', 'A father who is there']);
    await p.getByRole('link', { name: 'See how others see you' }).click(); await expect(p.locator('[data-part="aims"]')).toContainText('A life with no debt');

    await p.goto('/profile/aims'); await p.getByRole('link', { name: /^Start a Plan: Track one week/ }).click();
    await expect(p.getByLabel('Your goal, in your own words')).toHaveValue(/Track one week/); await expect(p.getByLabel('Money & hustle')).toBeChecked();
    // F447: asked at his first goal, by the page where a Plan starts; gone once he has one
    const asks = p.getByRole('link', { name: 'Pick what you are working towards' });
    await expect(asks).toHaveCount(0); // he came from there
    await p.goto('/better-man/plans/new'); await expect(asks).toBeVisible(); await clean(p); await asks.click(); await p.waitForURL('**/profile/aims');
    await p.goto('/better-man/plans/new?start=money.0'); await p.getByLabel('When…').fill('after supper'); await p.getByLabel('I will…').fill('write it down'); await p.getByRole('button', { name: 'Start', exact: true }).click(); await p.waitForURL(/plans\/.+started=1/);
    await p.goto('/better-man/plans/new'); await expect(p.getByRole('button', { name: 'Start', exact: true })).toBeEnabled(); await p.waitForLoadState('networkidle'); await expect(asks).toHaveCount(0);
    await p.goto('/profile/aims'); await p.getByRole('link', { name: 'Look for a crew: Fatherhood & relationships' }).click(); await expect(p.getByRole('button', { name: 'Fatherhood & relationships' })).toHaveAttribute('aria-pressed', 'true');
  } finally { await a.close(); await b.close(); }
});
