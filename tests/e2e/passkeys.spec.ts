import { test, expect, type Page } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';

/**
 * L74 — staff passkeys, end to end, with a VIRTUAL authenticator that performs a real WebAuthn ceremony with
 * real keys, so the server's verification is exercised for real. L77: Playwright's own
 * `browserContext.credentials` (all engines) replaced Chromium's CDP WebAuthn domain, so this runs on every
 * browser project.
 * Staff only (operator, 1 Oct). Needs the database and the seeded moderator (the expert must be verified
 * by a person first) — skips loudly otherwise.
 */
async function virtualAuthenticator(page: Page) {
  await page.context().credentials.install(); // before the WebAuthn page is loaded (Playwright docs)
  // L77 — a TOOL gap, not an app one: on WebKit, Playwright 1.63's virtual authenticator exposes
  // `PublicKeyCredential` as a plain object (its three static methods only), not a constructor, so
  // @simplewebauthn/browser's support check (`typeof PublicKeyCredential === 'function'`) refuses before
  // any ceremony. Where — and only where — the stand-in is an object, wrap it in a function carrying the
  // same statics. The ceremony, our client and the server's verification are then the real ones. Real
  // Safari has the constructor; this adapter switches itself off if a later Playwright does too.
  await page.context().addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const stand = w.PublicKeyCredential as Record<string, unknown> | undefined;
    if (!stand || typeof stand === 'function') return;
    const ctor = function PublicKeyCredential() { throw new TypeError('Illegal constructor'); } as unknown as Record<string, unknown>;
    for (const k of Object.getOwnPropertyNames(stand)) {
      const v = stand[k];
      ctor[k] = typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(stand) : v;
    }
    w.PublicKeyCredential = ctor;
  });
}

const post = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const r = await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b ?? {}) });
    return { status: r.status, json: await r.json().catch(() => null) };
  }, [path, body] as const);

/** F283: the answer that signs him in (or renews his session) says in the same breath whose phone this is */
const namedIn = (page: Page, path: string) => page.waitForResponse((r) => r.url().endsWith(path)).then(async (r) => (await r.headersArray()).filter((h) => h.name.toLowerCase() === 'set-cookie').map((h) => h.value).join('\n').match(/mcsa_(here|named|session)(?==[^;\s])/g)?.sort());

async function passphraseStep(page: Page, handle: string) {
  await page.goto('/signin');
  // the staff page he was on may still be on its way to /signin itself: that one can replace the page between the two boxes
  await expect(async () => { await page.locator('input[name="handle"]').fill(handle); await page.locator('input[name="passphrase"]').fill('correct horse battery'); await page.waitForTimeout(200); await expect(page.locator('input[name="handle"]')).toHaveValue(handle, { timeout: 500 }); await expect(page.locator('input[name="passphrase"]')).not.toHaveValue('', { timeout: 500 }); }).toPass({ timeout: 20_000 });
  await page.locator('form button').first().click();
  await page.waitForURL(/\/mfa(\?|$)/);
}

test('a verified expert adds a passkey, then signs in with it; an old sign-in answer is refused (replay)', async ({ page }) => {
  test.setTimeout(240_000);
  const handle = await signInAsSyntheticExpert(page); // enrols the 6-digit code on the way
  test.skip(!handle, 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await virtualAuthenticator(page);

  // add a passkey beside the code
  await page.goto('/mfa/enrol');
  const added = namedIn(page, '/api/passkeys/register/verify'); await page.locator('[data-passkey-enrol]').click();
  expect(await added).toEqual(['mcsa_here', 'mcsa_named', 'mcsa_session']);
  await page.waitForURL(/\/signin\/next|\/expert|\/\?screen=/);

  // sign out, then the second step offers the passkey first — and keeps the code
  await post(page, '/api/auth/signout');
  await passphraseStep(page, handle as string);
  await expect(page.locator('[data-passkey-signin]')).toBeVisible();
  await expect(page.locator('input[name="code"]')).toBeVisible(); // the fallback stays
  let captured = null as string | null; // set in the request listener below
  page.on('request', (r) => { if (r.url().endsWith('/api/passkeys/signin/verify')) captured = r.postData(); });
  const signedIn = namedIn(page, '/api/passkeys/signin/verify'); await page.locator('[data-passkey-signin]').click();
  expect(await signedIn).toEqual(['mcsa_here', 'mcsa_named', 'mcsa_session']);
  await page.waitForURL(/\/signin\/next|\/expert|\/\?screen=/);
  expect((await (await page.request.get('/api/me')).json()).signedIn).toBe(true);
  expect((await page.goto('/expert'))?.status()).toBe(200); // the staff page opens

  // replay: a fresh sign-in, a fresh challenge — the OLD signed answer must not work
  expect(captured).not.toBeNull();
  await post(page, '/api/auth/signout');
  await passphraseStep(page, handle as string);
  expect((await post(page, '/api/passkeys/signin/options')).status).toBe(200);
  const replay = await page.evaluate(async (b) => (await fetch('/api/passkeys/signin/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: b as string })).status, captured);
  expect(replay).toBe(400);
});

test('a passkey ALONE is a second factor: set up instead of a code, and sign-in offers only the passkey', async ({ page }) => {
  test.setTimeout(240_000);
  const handle = await signInAsSyntheticExpert(page, { enrolCode: false }); // verified, sent to /mfa/enrol, nothing enrolled
  test.skip(!handle, 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await virtualAuthenticator(page);
  expect((await page.goto('/expert'))?.url()).toContain('/mfa/enrol'); // no second factor yet → no staff page
  await page.locator('[data-passkey-enrol]').click();
  await page.waitForURL(/\/signin\/next|\/expert|\/\?screen=/);
  expect((await page.goto('/expert'))?.status()).toBe(200); // the passkey satisfies the staff requirement
  await post(page, '/api/auth/signout');
  await passphraseStep(page, handle as string);
  await expect(page.locator('[data-passkey-signin]')).toBeVisible();
  await expect(page.locator('input[name="code"]')).toHaveCount(0); // no code was set up, so none is offered
  await page.locator('[data-passkey-signin]').click();
  await page.waitForURL(/\/signin\/next|\/expert|\/\?screen=/);
  expect((await page.goto('/expert'))?.status()).toBe(200);
});

test('a browser without passkeys is told so plainly — never "cancelled" (L77)', async ({ page }) => {
  const handle = await signInAsSyntheticExpert(page);
  test.skip(!handle, 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.context().addInitScript(() => { delete (window as unknown as Record<string, unknown>).PublicKeyCredential; });
  await page.goto('/mfa/enrol');
  await page.locator('[data-passkey-enrol]').click();
  await expect(page.getByText('This browser cannot use passkeys. Use the 6-digit code instead.')).toBeVisible();
});

test('a member cannot enrol a passkey (staff only, operator 1 Oct)', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'pk_' + Math.random().toString(36).slice(2, 10);
  const su = await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
  expect(su.status).toBe(200);
  expect((await post(page, '/api/passkeys/register/options')).status).toBe(403);
  expect((await post(page, '/api/passkeys/register/verify', { id: 'x' })).status).toBe(403);
  // and without a pending sign-in, the sign-in endpoints answer nothing useful
  expect((await post(page, '/api/passkeys/signin/options')).status).toBe(401);
});
