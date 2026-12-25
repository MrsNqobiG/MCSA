import { test, expect, type Page } from '@playwright/test';
import { signInAsDemoModerator, enrolMfaIfAsked, completeMfaIfAsked } from './targets';

/**
 * M3.2–M3.3 through the real screens: a professional goes E1 → (sign-up) → E2 (three files) → E3
 * wall; a moderator verifies on /verify; the expert signs in again and reaches the claim view.
 * Needs the database and SEED_MOD_PASSPHRASE (CI). Synthetic account, synthetic files.
 */
const MOD_PASS = process.env.SEED_MOD_PASSPHRASE ?? '';
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 7)]);

async function signedIn(page: Page) { return (await (await page.request.get('/api/me')).json()).signedIn === true; }

test('professional onboarding: E1 details → E2 documents → E3 wall → human verification → claim view', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !MOD_PASS, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const handle = 'pro_' + Math.random().toString(36).slice(2, 10);

  // E1 — the design's professional path: role → notice → E1 (the notice screen is unchanged)
  await page.goto('/?screen=role');
  await page.locator('[data-action="goPopiaPro"]').click();
  await expect(page.locator('[data-action="popiaContinue"]')).toContainText('verify me');
  for (const box of await page.locator('[data-action="pc.toggle"]').all()) await box.click();
  await page.getByRole('button', { name: /verify me/ }).click();
  await expect(page.locator('[data-screen-label="E1 Professional onboarding"]')).toBeVisible();
  await page.getByRole('button', { name: 'Psychologist' }).click();
  await page.getByRole('button', { name: '3–5' }).click();
  await page.getByPlaceholder('e.g. HPCSA PS 0123456').fill('HPCSA PS 0000000 SYNTHETIC');
  await page.getByRole('button', { name: 'Continue' }).click();

  // the host asks for a handle + passphrase (sign-up as an expert), then continues to E2
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await page.getByRole('button', { name: 'Create my handle' }).click();
  await page.locator('input[type="checkbox"]').check();
  await page.getByRole('button', { name: /Sharp\. Let's set you up/ }).click();
  await expect(page.locator('[data-screen-label="E2 Verify credentials"]')).toBeVisible({ timeout: 10000 });
  expect(await signedIn(page)).toBe(true);
  // PR-01 (F232): the server takes nothing of his until he has read what is written down about him. He puts it off, picks a paper, and it asks again
  const words = page.locator('[data-host-screen="pro-notice"]'), hasDetails = async () => (await (await page.request.get('/api/expert/status')).json()).hasProfile;
  await expect(words.getByRole('heading', { level: 1 })).toBeFocused(); await expect(words.getByRole('link', { name: 'I need help now' })).toBeInViewport(); await expect(words).toContainText('Your three papers'); expect(await hasDetails()).toBe(false);
  await words.getByRole('button', { name: 'Not now' }).click(); await expect(words).toHaveCount(0); expect(await hasDetails()).toBe(false);
  const early = page.waitForEvent('filechooser'); await page.getByRole('button', { name: /Professional certificate/ }).click(); await (await early).setFiles({ name: 'early.png', mimeType: 'image/png', buffer: PNG });
  await expect(words).toBeVisible(); expect(((await (await page.request.get('/api/expert/status')).json()).attached ?? [])).toEqual([]);
  await words.getByRole('button', { name: 'I have read this' }).click(); await expect(words).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Professional certificate/ })).toContainText('Attached', { timeout: 10000 }); expect(await hasDetails()).toBe(true); // what he typed before the notice went too
  // SC5: the copy no longer promises deletion
  await expect(page.locator('[data-screen-label="E2 Verify credentials"]')).not.toContainText('then deleted');
  await expect(page.locator('[data-screen-label="E2 Verify credentials"]')).toContainText('kept for accountability');

  // F232: a file it can't take is said on this screen, in plain words, and the next good one clears it
  const wrong = page.waitForEvent('filechooser'); await page.getByRole('button', { name: /ID document/ }).click(); await (await wrong).setFiles({ name: 'id.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
  await expect(page.locator('[data-pro-line]')).toHaveText('Use a PDF, JPG or PNG.'); await expect(page.locator('[data-pro-line]')).toBeInViewport();
  // E2 — three documents through the real picker
  for (const kind of ['Professional certificate', 'ID document', 'Proof of practice']) {
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: new RegExp(kind) }).click();
    await (await chooser).setFiles({ name: `${kind.toLowerCase().replace(/ /g, '-')}.png`, mimeType: 'image/png', buffer: PNG });
    await expect(page.getByRole('button', { name: new RegExp(kind) })).toContainText('Attached', { timeout: 10000 });
  }
  await expect(page.locator('[data-pro-line]')).toHaveText('');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  // N42 (F233): he signs how professionals work here before a person gets his file, and sends it himself
  await page.waitForURL('**/expert/agreement'); await expect(page.locator('main')).toContainText('You are never paid for sending a man to somebody.'); await expect(page.getByRole('button', { name: 'Send my file' })).toHaveCount(0);
  expect((await (await page.request.get('/api/expert/status')).json()).submittedAt).toBeNull();
  await page.getByRole('button', { name: 'Sign', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'You signed this on' })).toBeVisible();
  await page.getByRole('button', { name: 'Send my file' }).click(); await page.waitForURL('**/expert/check'); await expect(page.locator('main')).toContainText('You sent your file on');
  const status = await (await page.request.get('/api/expert/status')).json();
  expect(status).toMatchObject({ ok: true, status: 'pending', hasProfile: true });
  expect(status.attached.sort()).toEqual(['certificate', 'id_document', 'proof_of_practice']);
  // he is pending: the claim view is a wall, not tickets
  await page.goto('/expert');
  expect(page.url()).toContain('screen=pro3');

  // a moderator verifies him (real form + second factor, M3.4)
  const modCtx = await browser.newContext();
  const mod = await modCtx.newPage();
  expect(await signInAsDemoModerator(mod)).toBe(true);
  await mod.goto('/verify?why=e2e%20verification');
  const item = mod.locator('li.item', { hasText: handle });
  await expect(item).toBeVisible();
  // L362: the number is not in the queue until the verifier asks for it, one expert at a time (logged)
  await expect(item).not.toContainText('HPCSA PS 0000000 SYNTHETIC');
  const revealed = mod.waitForEvent('load');
  await item.getByRole('button', { name: `Show registration number for ${handle}` }).click();
  await revealed;
  await expect(mod.locator('li.item', { hasText: handle })).toContainText('HPCSA PS 0000000 SYNTHETIC'); // the verifier sees it; members never do
  await expect(item.locator('a[href^="/api/verify/credentials/"]')).toHaveCount(3);
  const doc = await mod.request.get(await item.locator('a[href^="/api/verify/credentials/"]').first().getAttribute('href') as string);
  expect(doc.status()).toBe(200);
  expect(doc.headers()['content-type']).toContain('image/png');
  await item.locator('input[name="note"]').fill('Council confirmed by phone (synthetic e2e).');
  await item.getByRole('button', { name: /^Verify / }).click();
  await expect(mod.getByRole('status')).toContainText('verified');
  await modCtx.close();

  // his session was rotated by the privilege change; he signs in again and reaches the claim view
  expect(await signedIn(page)).toBe(false);
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await page.locator('form button').first().click();
  // M3.4: a verified expert must enrol a second factor before the claim view opens; then it opens
  await page.waitForURL(/\/mfa\/enrol/);
  await expect(page.locator('input[name="code"]')).toHaveAttribute('autocomplete', 'one-time-code');
  const secret = await enrolMfaIfAsked(page);
  expect(secret).toBeTruthy();
  await page.waitForURL(/\/expert/);
  await expect(page.getByRole('heading', { name: /claim|tickets|expert/i }).first()).toBeVisible();
  // next sign-in asks for the code: passphrase alone opens nothing
  await page.request.post('/api/auth/signout', { headers: { origin: new URL(page.url()).origin } });
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await page.locator('form button').first().click();
  await page.waitForURL(/\/mfa$/);
  expect(await signedIn(page)).toBe(false);
  await completeMfaIfAsked(page, secret);
  await page.waitForURL(/\/expert/);
  expect(await signedIn(page)).toBe(true);
  // a member-visible surface never carries the registration number
  const experts = await (await page.request.get('/api/experts')).json();
  expect(JSON.stringify(experts)).not.toContain('0000000');
  expect(experts.experts.some((e: { handle: string }) => e.handle === handle)).toBe(true);
});
