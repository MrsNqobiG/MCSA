import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';
import { asVerifiedPro } from './made-up-pro';

/**
 * F330 — joining as a professional never shows a step that didn't happen: no account, no papers, no "received", no "verified".
 * Real screens, a real server and database, made-up people. 320 px.
 */
test.use({ viewport: { width: 320, height: 640 } });
const E1 = '[data-screen-label="E1 Professional onboarding"]', E2 = '[data-screen-label="E2 Verify credentials"]';
const SAMPLE = /Attached|Today, 14:02|has your file|\bVERIFIED\b|Zakes|Sleep improving|Under review/i;
const tag = () => 'pj_' + Math.random().toString(36).slice(2, 10);
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
/** the way a professional comes: role, the notice with its three boxes, the form */
async function toForm(page: Page) {
  await page.goto('/?screen=role');
  await page.locator('[data-action="goPopiaPro"]').click();
  for (const box of await page.locator('[data-action="pc.toggle"]').all()) await box.click();
  await page.getByRole('button', { name: /verify me/ }).click();
  await expect(page.locator(E1)).toBeVisible();
}
const next = (page: Page) => page.locator('[data-action="goPro2"]');
async function fill(page: Page) { await page.getByRole('button', { name: 'Counsellor' }).click(); await page.getByRole('button', { name: '3–5' }).click(); }
async function makeAccount(page: Page, handle: string) {
  await page.locator('input[name="handle"]').fill(handle); await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await page.getByRole('button', { name: 'Create my handle' }).click();
}
async function keepCodes(page: Page) { await page.locator('input[type="checkbox"]').check(); await page.getByRole('button', { name: /Sharp\. Let's set you up/ }).click(); }
const account = async (page: Page, baseURL: string, role: 'member' | 'expert') => {
  const r = await page.request.post('/api/auth/signup', { headers: { origin: baseURL }, data: { handle: tag(), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [role === 'member', false, false, false] } });
  expect(r.ok()).toBe(true);
};
const noDatabase = async (page: Page) => !(await (await page.request.get('/api/health')).json()).accounts;

test('Continue with something missing stays on the form and says which, by the field', async ({ page }) => {
  await toForm(page);
  const who = page.getByRole('group', { name: 'Profession' }), years = page.getByRole('group', { name: 'Years of experience' });
  await next(page).click();
  await expect(page.locator(E1)).toBeVisible(); await expect(page.locator(E2)).toHaveCount(0); await expect(page.locator('[data-host-screen="join"]')).toHaveCount(0);
  await expect(who).toHaveAccessibleDescription('Pick your profession.'); await expect(years).toHaveAccessibleDescription('Pick your years of experience.');
  await expect(page.getByRole('alert').filter({ hasText: 'Pick your profession.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Psychologist' })).toBeFocused(); await clean(page);
  await page.getByRole('button', { name: 'Counsellor' }).click(); await expect(who).toHaveAccessibleDescription('');
  await next(page).click(); await expect(page.locator(E1)).toBeVisible();
  await expect(years).toHaveAccessibleDescription('Pick your years of experience.'); await expect(page.getByRole('button', { name: '0–2' })).toBeFocused();
  await page.getByRole('button', { name: '3–5' }).click(); await next(page).click();
  await expect(page.locator('[data-host-screen="join"]')).toBeVisible(); await expect(page.locator(E2)).toHaveCount(0);
});

for (const s of ['pro2', 'pro3', 'expert', 'session'])
  test(`?screen=${s} with no account: nothing made up, one line, and the way back to joining`, async ({ page }) => {
    await page.goto('/?screen=' + s);
    const main = page.locator('main.phone'); await expect(main).toContainText("You haven't finished joining as a professional");
    await expect(main).not.toContainText(SAMPLE); await expect(page.locator('[data-action="d.toggle"], [data-action="goPro3"], [data-action="toggleOnCall"]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Get help now' })).toHaveAttribute('href', '/help'); await clean(page);
    await page.getByRole('button', { name: 'Go back to joining' }).click(); await expect(page.locator('[data-action="popiaContinue"]')).toContainText('verify me');
  });

test('no answer about who he is: it says so, and never guesses', async ({ page }) => {
  await page.route('**/api/me', (r) => r.abort());
  await page.goto('/?screen=pro3'); const main = page.locator('main.phone');
  await expect(main).toContainText("We couldn't check how far you are"); await expect(main).not.toContainText(SAMPLE); await expect(main).not.toContainText("You haven't finished");
  await page.unroute('**/api/me'); await page.getByRole('button', { name: 'Try again' }).click(); await expect(main).toContainText("You haven't finished joining as a professional");
});

test('with an account, only what the server says: nothing sent yet, not verified, and not his page', async ({ page, browser, baseURL }) => {
  test.skip(await noDatabase(page), 'NO DATABASE — this test DID NOT RUN');
  await account(page, baseURL!, 'expert'); const main = page.locator('main.phone');
  await page.goto('/?screen=pro2'); await expect(page.locator(E2)).toContainText('Professional certificate'); await expect(main).not.toContainText('Attached'); await clean(page);
  await page.goto('/?screen=pro3'); await expect(main).toContainText('0 of 3 attached. Not sent yet.'); await expect(main).not.toContainText(/Today, 14:02|has your file/); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not sent yet'); await clean(page);
  const said = await (await page.request.get('/api/expert/notice')).json(); expect((await page.request.post('/api/expert/notice', { headers: { origin: baseURL! }, data: { wording: said.wording } })).ok()).toBe(true); // F232: he reads it first
  for (const kind of ['certificate', 'id_document', 'proof_of_practice']) expect((await page.request.post('/api/expert/credentials', { headers: { origin: baseURL! }, multipart: { kind, file: { name: 'made-up.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 made up') } } })).ok(), kind).toBe(true);
  await page.goto('/?screen=pro2'); await page.locator('[data-action="goPro3"]').click(); // his details never saved: sent back to them, not "received"
  await expect(page.locator(E1)).toContainText('Fill in your details here first.'); await fill(page); await next(page).click();
  await page.locator(E2).locator('[data-action="goPro3"]').click(); await page.waitForURL('**/expert/agreement');
  await page.goto('/?screen=pro3'); await expect(main).toContainText('3 of 3 attached. Not sent yet.'); // F233: not "received" until he has signed and sent it
  await page.goto('/expert/agreement'); await page.getByRole('button', { name: 'Sign', exact: true }).click(); await page.getByRole('button', { name: 'Send my file' }).click(); await page.waitForURL('**/expert/check');
  await page.goto('/?screen=pro3'); await expect(main).toContainText('Documents received'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Under review'); await clean(page);
  for (const s of ['expert', 'session']) { await page.goto('/?screen=' + s); await expect(main).toContainText("A person hasn't verified you yet"); await expect(main).not.toContainText(/VERIFIED|Zakes/); }
  await page.getByRole('button', { name: 'See how far you are' }).click(); await expect(main).toContainText('Documents received');
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true }), man = await c.newPage(); await account(man, baseURL!, 'member');
  await man.goto('/?screen=pro2'); await expect(man.locator('main.phone')).toContainText("This page is for professionals, and this account isn't one."); await expect(man.locator('main.phone')).not.toContainText(SAMPLE); await c.close();
});

test('no signal while joining: he stays, he is told, and the papers come only once it is saved', async ({ page }) => {
  test.skip(await noDatabase(page), 'NO DATABASE — this test DID NOT RUN');
  await toForm(page); await fill(page); await next(page).click();
  await page.route('**/api/auth/signup', (r) => r.abort()); await makeAccount(page, tag());
  await expect(page.locator('[data-host-screen="join"] [role="alert"]')).toContainText('Could not reach us'); await expect(page.locator(E2)).toHaveCount(0);
  await page.unroute('**/api/auth/signup'); await page.route('**/api/expert/profile', (r) => r.abort());
  await page.getByRole('button', { name: 'Create my handle' }).click(); await keepCodes(page);
  await expect(page.locator(E1)).toContainText("Your details didn't save. Check your signal and press Continue again."); await expect(page.locator(E2)).toHaveCount(0); await clean(page);
  expect((await (await page.request.get('/api/expert/status')).json()).hasProfile).toBe(false);
  await page.unroute('**/api/expert/profile'); await next(page).click();
  await expect(page.locator(E2)).toContainText('Professional certificate'); await expect(page.locator(E2)).not.toContainText('Attached');
  const status = async () => (await page.request.get('/api/expert/status')).json(), words = page.locator('[data-host-screen="pro-notice"]');
  await expect(words).toContainText('Your three papers'); expect((await status()).hasProfile).toBe(false); // F232: nothing of his is taken until he has read this
  await words.getByRole('button', { name: 'I have read this' }).click(); await expect(words).toHaveCount(0);
  await expect.poll(status).toMatchObject({ hasProfile: true, submittedAt: null, attached: [] }); await expect(page.locator('[data-pro-line]')).toHaveText('');
});

test('a verified professional still gets both screens, with nothing for axe to find', async ({ page }) => {
  await asVerifiedPro(page);
  for (const s of ['E4 Expert dashboard', 'E5 Session thread']) {
    await page.goto('/?screen=' + (s[1] === '4' ? 'expert' : 'session')); await expect(page.locator(`[data-screen-label="${s}"] .lk-scroll, [data-screen-label="${s}"] textarea, [data-screen-label="${s}"] input`).first()).toBeVisible();
    await expect(page.locator('[data-pro-stop]')).toHaveCount(0); await clean(page);
  }
});

for (const [status, head] of [['declined', 'Not approved'], ['verified', 'Verified']])
  test(`${status}: the steps never say the council was phoned, because no record of it exists`, async ({ page }) => {
    await asVerifiedPro(page); await page.route('**/api/expert/status', (r) => r.fulfill({ json: { ok: true, status, hasProfile: true, submittedAt: '2026-12-01T08:00:00.000Z', attached: ['certificate', 'id_document', 'proof_of_practice'] } }));
    await page.goto('/?screen=pro3'); await expect(page.getByRole('heading', { level: 1 })).toHaveText(head);
    const main = page.locator('main.phone'); await expect(main).toContainText('Documents received'); await expect(main).toContainText('Decision'); await expect(main).not.toContainText('Registration check'); await clean(page);
  });
