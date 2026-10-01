import type { Page } from '@playwright/test';
import { generate } from 'otplib';

/**
 * The one list of everything the accessibility audits visit (a11y sweep, scan steps): the 37
 * mock-up screens by deep link, the overlay/variant states, every native page — and the two
 * staff pages signed in (accessibility addendum v3.4, H1). Both specs import this so they can
 * never drift apart.
 */
export const MOCKUP_SCREENS = [
  'landing', 'role', 'popia', 'consent', 'avatar', 'home', 'composer', 'crisis', 'help', 'room', 'rooms',
  'rally', 'map', 'profile', 'member', 'search', 'saved', 'roomSettings', 'dms', 'dm', 'experts',
  'expertProfile', 'book', 'bigbro', 'notifs', 'learn', 'lesson', 'settings', 'privacy', 'pro1', 'pro2',
  'pro3', 'expert', 'session', 'health', 'mod', 'escalation'
];
export type Target = { name: string; url: string; group: 'mock-up' | 'native' | 'staff' };

export const TARGETS: Target[] = [
  ...MOCKUP_SCREENS.map((s): Target => ({ name: s, url: `/?screen=${s}`, group: 'mock-up' })),
  { name: 'checkin overlay', url: '/?screen=home&overlay=checkin', group: 'mock-up' },
  { name: 'sticker overlay', url: '/?screen=room&overlay=sticker', group: 'mock-up' },
  { name: 'dm locked', url: '/?screen=dm&dm=locked', group: 'mock-up' },
  { name: '/help', url: '/help', group: 'native' },
  { name: '/signin', url: '/signin', group: 'native' },
  { name: '/recover', url: '/recover', group: 'native' },
  { name: '/directory', url: '/directory', group: 'native' },
  { name: '/expert (signed out → 403 page)', url: '/expert', group: 'native' },
  { name: '/review (signed out → 403 page)', url: '/review', group: 'native' }
];
/** Visited only once a synthetic expert session exists (needs the database). */
export const STAFF_TARGETS: Target[] = [
  { name: '/expert (claim view, signed in)', url: '/expert', group: 'staff' },
  { name: '/review (asks why, signed in)', url: '/review', group: 'staff' },
  { name: '/review (queue, signed in)', url: '/review?why=accessibility%20audit', group: 'staff' },
  { name: '/mfa/enrol (enrolled; add a passkey)', url: '/mfa/enrol', group: 'staff' } // L74
];

/** The enforcement queue (M6) and the verification queue (M3) — visited signed in as the seeded demo moderator (SEED_MOD_PASSPHRASE, CI only). */
export const MODERATOR_TARGETS: Target[] = [
  { name: '/moderate (asks why, signed in)', url: '/moderate', group: 'staff' },
  { name: '/moderate (queue, signed in)', url: '/moderate?why=accessibility%20audit', group: 'staff' },
  { name: '/verify (asks why, signed in)', url: '/verify', group: 'staff' },
  { name: '/verify (queue, signed in)', url: '/verify?why=accessibility%20audit', group: 'staff' }
];
/** M3.4: if sign-in stopped at /mfa, type the current code for `secret` (the seeded demo staff use SEED_MFA_SECRET). */
export async function completeMfaIfAsked(page: Page, secret: string | undefined): Promise<void> {
  if (!page.url().includes('/mfa') || !secret) return;
  // the server refuses a code from a step it already accepted (replay protection) — so a second staff
  // sign-in within the same 30 s waits for the next code and tries again
  for (let attempt = 0; attempt < 3 && /\/mfa(\?|$)/.test(new URL(page.url()).pathname + new URL(page.url()).search); attempt++) {
    if (attempt > 0) await page.waitForTimeout(30_000 - (Date.now() % 30_000) + 1_000);
    await page.locator('input[name="code"]').fill(await generate({ secret }));
    await page.locator('form button').first().click();
    await page.waitForLoadState('load').catch(() => {});
  }
}

/** M3.4: if a staff surface sent the account to /mfa/enrol, enrol with the key the page shows and return the secret. */
export async function enrolMfaIfAsked(page: Page): Promise<string | undefined> {
  if (!page.url().includes('/mfa/enrol')) return undefined;
  const secret = ((await page.locator('[data-mfa-secret]').textContent()) ?? '').replace(/\s+/g, '');
  await page.locator('input[name="code"]').fill(await generate({ secret }));
  await page.locator('form button').first().click();
  await page.waitForLoadState('load').catch(() => {});
  return secret;
}

export async function signInAsDemoModerator(page: Page): Promise<boolean> {
  const pass = process.env.SEED_MOD_PASSPHRASE;
  if (!pass) return false;
  const health = await (await page.request.get('/api/health')).json();
  if (!health.accounts) return false;
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill('Mod_demo');
  await page.locator('input[name="passphrase"]').fill(pass);
  await page.locator('form button').first().click();
  await page.waitForLoadState('load').catch(() => {});
  await completeMfaIfAsked(page, process.env.SEED_MFA_SECRET);
  await enrolMfaIfAsked(page);
  return (await (await page.request.get('/api/me')).json()).signedIn === true;
}

/** Signs up a fresh synthetic expert and has the seeded demo moderator VERIFY it through /verify
 *  (M3.0: a pending expert reaches no staff page), then signs the expert in again (verification
 *  rotates its sessions). Returns false without a database or SEED_MOD_PASSPHRASE. */
export async function signInAsSyntheticExpert(page: Page, opts: { enrolCode?: boolean } = {}): Promise<string | false> {
  const health = await (await page.request.get('/api/health')).json();
  const pass = process.env.SEED_MOD_PASSPHRASE;
  if (!health.accounts || !pass) return false;
  const handle = 'a11y_expert_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => {
    const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }) });
    if (r.status !== 200) return r.status;
    const p = await fetch('/api/expert/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profession: 'Counsellor', years: '3–5', registration: 'SYNTHETIC 0000', languages: ['English'] }) });
    if (p.status !== 200) return p.status;
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 1, 1, 1, 1, 1, 1, 1]);
    for (const kind of ['certificate', 'id_document', 'proof_of_practice']) {
      const fd = new FormData(); fd.append('kind', kind); fd.append('file', new File([png], kind + '.png', { type: 'image/png' }));
      const u = await fetch('/api/expert/credentials', { method: 'POST', body: fd });
      if (u.status !== 200) return u.status;
    }
    const s = await fetch('/api/expert/status', { method: 'POST' });
    return s.status;
  }, handle);
  if (status !== 200) return false;
  // the moderator verifies him in a separate context, then he signs in again
  const modCtx = await page.context().browser()!.newContext();
  const mod = await modCtx.newPage();
  try {
    if (!(await signInAsDemoModerator(mod))) return false;
    await mod.goto('/verify?why=accessibility%20audit%20setup');
    const item = mod.locator('li.item', { hasText: handle });
    await item.locator('input[name="note"]').fill('a11y audit setup (synthetic)');
    await item.getByRole('button', { name: /^Verify / }).click();
    await mod.getByRole('status').waitFor();
  } finally {
    await modCtx.close();
  }
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await page.locator('form button').first().click();
  await page.waitForLoadState('load').catch(() => {});
  // a freshly verified expert has no second factor: the claim view sends him to enrol first (M3.4)
  await page.goto('/expert');
  if (opts.enrolCode === false) return page.url().includes('/mfa/enrol') ? handle : false; // L74: stop at enrolment (a passkey-only test)
  await enrolMfaIfAsked(page);
  return (await (await page.request.get('/api/me')).json()).signedIn === true ? handle : false;
}
