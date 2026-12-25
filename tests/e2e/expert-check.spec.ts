import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F195 (PR-03, PR-04) — more is asked for, then a no; he reads each one, asks for a second look, and the one who said no can't answer it. */
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 7)]);
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('he reads what is missing and why it is a no, and somebody else answers his second look', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 });
  const headers = { origin: baseURL! }, handle = 'chk_' + Math.random().toString(36).slice(2, 10), passphrase = 'correct horse battery', ctx = () => browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }), [c1, c2] = [await ctx(), await ctx()], [m, a] = [await c1.newPage(), await c2.newPage()];
  try {
    test.skip(!(await signInAsDemoModerator(m, { fresh: true })), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); expect(await signInAsSyntheticAdmin(a)).toBeTruthy();
    expect((await page.request.post('/api/auth/signup', { headers, data: { handle, passphrase, role: 'expert', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    await page.goto('/expert/check'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your check'); await expect(page.locator('main')).toContainText('You have not sent your file yet. These papers are still missing'); await clean(page);
    expect((await page.request.post('/api/expert/notice', { headers, data: { wording: (await (await page.request.get('/api/expert/notice')).json()).wording } })).ok()).toBeTruthy(); // PR-01
    expect((await page.request.post('/api/expert/profile', { headers, data: { profession: 'Psychologist', years: '3–5', registration: 'SYNTHETIC', languages: ['English'] } })).ok()).toBeTruthy();
    for (const kind of ['certificate', 'id_document', 'proof_of_practice']) { const r = await page.request.post('/api/expert/credentials', { headers, multipart: { kind, file: { name: `${kind}.png`, mimeType: 'image/png', buffer: PNG } } }); expect(r.ok(), await r.text()).toBeTruthy(); }
    const agreed = /name="wording" value="([0-9a-f]{64})"/.exec(await (await page.request.get('/expert/agreement')).text())![1]; expect((await page.request.post('/expert/agreement?/sign', { headers, form: { wording: agreed } })).ok()).toBeTruthy(); // N42
    const send = async () => expect((await page.request.post('/api/expert/status', { headers })).ok()).toBeTruthy();  await send();
    // X-38, X-39 (F235): what he waits for, a tour of made-up posts, and still no man's words
    await page.goto('/expert/check'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('We are glad you want to join'); await expect(page.locator('main')).toContainText('They phone your council'); await clean(page);
    await page.getByRole('link', { name: /^Take a tour/ }).click(); for (let n = 1; n <= 5; n++) { await expect(page.locator('main')).toContainText(`Stop ${n} of 5`); await clean(page); if (n === 1) await expect(page.locator('main')).toContainText('DEMO DATA'); if (n < 5) await page.getByRole('link', { name: 'Next', exact: true }).click(); }
    await page.getByRole('link', { name: 'End tour' }).click(); await expect(page).toHaveURL(/\/expert\/check$/); expect((await page.request.get('/api/feed')).status(), 'the wall stays shut').toBe(403);
    const item = (p: Page) => p.locator('li.item', { hasText: handle }), answer = async (p: Page, button: RegExp, him: string) => { await p.goto('/verify?why=e2e'); await item(p).getByLabel(/^Your note/).fill('synthetic staff note'); if (him) await item(p).getByLabel(/^What he reads/).fill(him); await item(p).getByRole('button', { name: button }).click(); };

    await answer(m, /^Ask .* for more/, ''); await expect(m.getByRole('alert')).toContainText('Write him what is missing'); await answer(m, /^Ask .* for more/, 'Send this year\'s certificate.'); await expect(m.getByRole('status')).toContainText('Asked.');
    await page.goto('/expert/check'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('We need something more'); await expect(page.locator('[data-to-him]')).toHaveText('Send this year\'s certificate.'); await expect(page.locator('main')).not.toContainText('synthetic staff note'); await clean(page);
    await m.goto('/verify?why=e2e'); await expect(item(m)).toHaveCount(0); await send();
    await answer(m, /^Decline/, 'The council could not find your number.'); await expect(m.getByRole('status')).toContainText('Recorded: declined');

    // a no signs him out: he signs in again and reads why
    await page.goto('/signin'); await page.locator('input[name="handle"]').fill(handle); await page.locator('input[name="passphrase"]').fill(passphrase); await page.locator('form button').first().click(); await page.waitForURL((u) => u.pathname !== '/signin');
    await page.goto('/expert/check'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('You are not verified'); await expect(page.locator('[data-to-him]')).toHaveText('The council could not find your number.'); await clean(page);
    await page.getByLabel('What should they know?').fill('I changed my name.'); await page.getByRole('button', { name: 'Ask for a second look' }).click(); await expect(page.getByRole('status')).toContainText('Sent.'); await clean(page);
    await m.goto('/verify?why=e2e'); await expect(item(m)).toContainText('You said no the first time, so somebody else answers this.'); await expect(item(m).getByRole('button', { name: /^Verify/ })).toHaveCount(0);
    await a.goto('/verify?why=e2e'); await expect(item(a)).toContainText('He says: I changed my name.'); await expect(item(a)).toContainText('He was told: The council could not find your number.'); await clean(a);
    await item(a).getByLabel(/^Your note/).fill('found under the old name'); await item(a).getByRole('button', { name: /^Verify/ }).click(); await expect(a.getByRole('status')).toContainText('Recorded: verified');
  } finally { await Promise.all([c1.close(), c2.close()]); }
});
