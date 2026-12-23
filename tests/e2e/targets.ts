import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { Locator, Page } from '@playwright/test';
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
  { name: '/help/numbers', url: '/help/numbers', group: 'native' }, // GC1: HP-01 (Gemini batch 01, rewritten)
  { name: '/help/someone-else', url: '/help/someone-else', group: 'native' }, // GC1: N22
  { name: '/signin', url: '/signin', group: 'native' },
  { name: '/recover', url: '/recover', group: 'native' },
  { name: '/directory', url: '/directory', group: 'native' },
  { name: '/access', url: '/access', group: 'native' }, // L403: the accessibility settings (N31)
  { name: '/tools', url: '/tools', group: 'native' }, // L406: Better Man tools
  { name: '/tools/box', url: '/tools/box', group: 'native' },
  { name: '/journal', url: '/journal', group: 'native' }, // L430: Better Man journal (N119)
  { name: '/goals', url: '/goals', group: 'native' }, // L431: Better Man goals (N91/N92)
  { name: '/care (signed out)', url: '/care', group: 'native' }, // M21
  { name: '/privacy/access (signed out)', url: '/privacy/access', group: 'native' }, // L350 N33
  { name: '/privacy/receipts (signed out)', url: '/privacy/receipts', group: 'native' }, // GH1 N34
  { name: '/expert (signed out → 403 page)', url: '/expert', group: 'native' },
  { name: '/review (signed out → 403 page)', url: '/review', group: 'native' }
];
/** Visited only once a synthetic expert session exists (needs the database). */
export const STAFF_TARGETS: Target[] = [
  { name: '/expert (claim view, signed in)', url: '/expert', group: 'staff' },
  { name: '/expert/alerts (signed in)', url: '/expert/alerts', group: 'staff' }, // SG4
  { name: '/review (asks why, signed in)', url: '/review', group: 'staff' },
  { name: '/review (queue, signed in)', url: '/review?why=accessibility%20audit', group: 'staff' },
  { name: '/mfa/enrol (enrolled; add a passkey)', url: '/mfa/enrol', group: 'staff' } // L74
];

/** The enforcement queue (M6) and the verification queue (M3) — visited signed in as the seeded demo moderator (SEED_MOD_PASSPHRASE, CI only). */
export const MODERATOR_TARGETS: Target[] = [
  { name: '/moderate (asks why, signed in)', url: '/moderate', group: 'staff' },
  { name: '/moderate (queue, signed in)', url: '/moderate?why=accessibility%20audit', group: 'staff' },
  { name: '/moderate/decisions (asks why, signed in)', url: '/moderate/decisions', group: 'staff' }, // GH2
  { name: '/moderate/decisions (log, signed in)', url: '/moderate/decisions?why=accessibility%20audit', group: 'staff' }, // GH2
  { name: '/verify (asks why, signed in)', url: '/verify', group: 'staff' },
  { name: '/verify (queue, signed in)', url: '/verify?why=accessibility%20audit', group: 'staff' }
];
/** L351/L352: the admin pages — visited signed in as a synthetic admin (signInAsSyntheticAdmin; needs the database). */
export const ADMIN_TARGETS: Target[] = [
  { name: '/admin/chain (signed in)', url: '/admin/chain', group: 'staff' },
  { name: '/admin/decrypt (signed in)', url: '/admin/decrypt', group: 'staff' },
  { name: '/admin/security (signed in)', url: '/admin/security', group: 'staff' },
  { name: '/admin/security/verify (signed in)', url: '/admin/security/verify', group: 'staff' }, // L370
  { name: '/expert/alerts (admin, signed in)', url: '/expert/alerts', group: 'staff' }, // SG4
  { name: '/admin (signed in)', url: '/admin', group: 'staff' } // L432: admin home
];
/**
 * L77: submit a plain (non-enhanced) form and wait for the NEW page it leads to. Two earlier waits raced:
 * `waitForLoadState('load')` resolves at once on the page that is already loaded (WebKit moved on before
 * the POST landed), and 'framenavigated' also fires for SvelteKit's same-document history update during
 * hydration (seen on /signin and /mfa), so it could resolve before the form had even been sent. The page's
 * 'load' event fires only for a new document — the POST's response page, or wherever it redirects.
 */
export async function submitForm(page: Page, button: Locator): Promise<void> {
  const loaded = page.waitForEvent('load', { timeout: 30_000 });
  await button.click();
  await loaded;
}

/**
 * GC14 (CI, WebKit + mobile Safari): the evidence export never gave a download event, and an unlimited wait hid why until the
 * whole test timed out. Bounded, and a failure says what the browser saw: the server's answer, the page, the form.
 */
export async function exportEvidenceFile(page: Page): Promise<string> {
  const seen: string[] = [];
  page.on('response', (r) => { if (r.url().includes('/evidence')) seen.push(`${r.status()} ${r.headers()['content-disposition'] ?? 'no content-disposition'}`); });
  page.on('requestfailed', (r) => { if (r.url().includes('/evidence')) seen.push(`request failed: ${r.failure()?.errorText}`); });
  const valid = await page.locator('form[action="/admin/security/evidence"]').evaluate((f) => (f as HTMLFormElement).checkValidity());
  const dl = page.waitForEvent('download', { timeout: 30_000 }).catch(() => null);
  await page.getByRole('button', { name: 'Export the evidence file' }).click();
  const got = await dl;
  if (!got) throw new Error(`no download in 30 s. form valid: ${valid}; server: ${seen.join(' | ') || 'no answer seen'}; page: ${page.url()}`);
  return (await got.path())!;
}

/**
 * GC15 (CI, WebKit: /access shows the defaults on its second load, cause unknown, no WebKit here): run a check and, if it
 * fails, say what the page itself reported. Changes nothing about what must hold.
 */
export function watchPage(page: Page): (check: () => Promise<void>) => Promise<void> {
  const seen: string[] = [];
  page.on('pageerror', (e) => seen.push(`page error: ${e.message} ${(e.stack ?? '').split('\n')[0]}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') seen.push(`console ${m.type()}: ${m.text()}`); });
  page.on('requestfailed', (r) => seen.push(`request failed: ${r.url()} ${r.failure()?.errorText}`));
  return async (check) => {
    try { await check(); } catch (e) {
      const state = await page.evaluate(() => ({ kept: Object.keys(localStorage).filter((k) => k.startsWith('mcsa.')).map((k) => `${k}=${localStorage.getItem(k)}`), html: document.documentElement.cloneNode(false) instanceof HTMLElement ? (document.documentElement.cloneNode(false) as HTMLElement).outerHTML : '', scripts: performance.getEntriesByType('resource').filter((r) => r.name.includes('/_app/')).length })).catch((x) => String(x));
      throw new Error(`${(e as Error).message}\nTHE PAGE: ${JSON.stringify(state)}\nSEEN: ${seen.slice(-15).join('\n') || 'nothing logged'}`);
    }
  };
}

/**
 * L77: the 30-second step each TOTP secret last spent, in this worker. The server refuses a code from a step
 * it already accepted (replay protection) and COUNTS the refusal toward the account's lockout (6 in 5 min) —
 * so typing a known-spent code is not a harmless retry: in a run that signs the demo moderator in many times
 * it locked him out and turned staff tests into skips. Wait for a fresh step instead of spending a failure.
 */
const spentStep = new Map<string, number>();
/**
 * J5: `spentStep` is per worker, but the seeded demo staff share ONE secret across every worker. Two workers typing a
 * code from the same 30-second step made one sign-in fail, and each failure counts toward the account's lockout, so a
 * busy run locked the demo moderator out (seen 29 Nov: a retry was not enough). Steps are now RESERVED across workers in
 * a small file under the OS temp folder, guarded by an atomic mkdir: each caller gets a step nobody else has, and waits
 * for it to start. Keyed by the run id, so one run never reads another's reservations.
 */
const STEP_DIR = path.join(os.tmpdir(), `mcsa-totp-${process.env.E2E_RUN_ID ?? process.ppid}`);
async function reserveStep(secret: string): Promise<number> {
  fs.mkdirSync(STEP_DIR, { recursive: true });
  const file = path.join(STEP_DIR, createHash('sha256').update(secret).digest('hex').slice(0, 16));
  const lock = file + '.lock';
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(lock); break; } catch {
      // a holder that crashed: move the lock aside, then look again at what was MOVED. The age check and the rename are
      // two steps, so the lock moved may already be a new, live one another worker just took: if it is fresh, it is put
      // back (or, if a third lock already stands, left for its owner's own stale check after 10 s). Crash-only path.
      try {
        if (Date.now() - fs.statSync(lock).mtimeMs > 10_000) {
          const aside = `${lock}.${process.pid}.${Date.now()}`;
          fs.renameSync(lock, aside);
          if (Date.now() - fs.statSync(aside).mtimeMs > 10_000) fs.rmdirSync(aside);
          else { try { fs.renameSync(aside, lock); } catch { fs.rmdirSync(aside); } }
        }
      } catch { /* another worker released or cleared it */ }
      if (i > 400) throw new Error('could not reserve a one-time-code step');
      await new Promise((r) => setTimeout(r, 25));
    }
  }
  try {
    const last = Number(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : -1);
    const step = Math.max(Math.floor(Date.now() / 30_000), last + 1, (spentStep.get(secret) ?? -1) + 1);
    // review (J6): never queue silently past a test's time limit. More than three steps ahead means too many sign-ins of
    // one shared account at once: fail by name, so it is not read as an app fault or a mystery timeout.
    if (step - Math.floor(Date.now() / 30_000) > 3) throw new Error('one-time-code queue for the shared demo staff is over 90 s long: too many sign-ins of one account at once (tests/e2e/targets.ts reserveStep)');
    fs.writeFileSync(file, String(step));
    return step;
  } finally { fs.rmdirSync(lock); }
}
async function freshCode(page: Page, secret: string): Promise<string> {
  const step = await reserveStep(secret);
  const wait = step * 30_000 - Date.now();
  if (wait > 0) await page.waitForTimeout(wait + 1_000);
  spentStep.set(secret, step);
  return generate({ secret });
}

/** M3.4: if sign-in stopped at /mfa, type the current code for `secret` (the seeded demo staff use SEED_MFA_SECRET). */
export async function completeMfaIfAsked(page: Page, secret: string | undefined): Promise<void> {
  if (!page.url().includes('/mfa') || !secret) return;
  // a code from another worker or an earlier run can still collide with a step the server saw — so one
  // further try with the next step remains, but no longer as the normal path
  for (let attempt = 0; attempt < 2 && /\/mfa(\?|$)/.test(new URL(page.url()).pathname + new URL(page.url()).search); attempt++) {
    if (attempt > 0) spentStep.set(secret, Math.floor(Date.now() / 30_000));
    await page.locator('input[name="code"]').fill(await freshCode(page, secret));
    await submitForm(page, page.locator('form button').first());
  }
}

/** M3.4: if a staff surface sent the account to /mfa/enrol, enrol with the key the page shows and return the secret. */
export async function enrolMfaIfAsked(page: Page): Promise<string | undefined> {
  if (!page.url().includes('/mfa/enrol')) return undefined;
  const secret = ((await page.locator('[data-mfa-secret]').textContent()) ?? '').replace(/\s+/g, '');
  await page.locator('input[name="code"]').fill(await freshCode(page, secret));
  await submitForm(page, page.locator('form button').first());
  return secret;
}

/**
 * J1: the seeded moderator's second factor is shared by every worker, and the server refuses a code from a 30-second step
 * it has already accepted (spentStep above is per worker). Two workers signing him in inside one step made one sign-in
 * fail, in whichever spec lost the race (a11y, expert-onboarding, journeys: seen 29 Nov once journeys.spec.ts added more
 * staff sign-ins). One more try after the step has passed; a second failure is a real failure.
 */
/** J6: the demo moderator's session, kept per worker, so most tests need no new one-time code at all */
let modCookies: { name: string }[] | null = null;
/** @param opts.fresh J7: always through the real form and the second factor (a test that times or shows that step) */
export async function signInAsDemoModerator(page: Page, opts: { fresh?: boolean } = {}): Promise<boolean> {
  if (modCookies && !opts.fresh) {
    await page.context().addCookies(modCookies as never);
    const me = await (await page.request.get('/api/me')).json().catch(() => null);
    if (me?.signedIn === true && me.role === 'moderator') return true;
    modCookies = null; // signed out or rotated by another test: sign in afresh
    await page.context().clearCookies();
  }
  const ok = await demoModeratorSignInOnce(page);
  if (ok) modCookies = (await page.context().cookies()).filter((c) => c.name === 'mcsa_session');
  return ok;
}
async function demoModeratorSignInOnce(page: Page): Promise<boolean> {
  if (await demoModeratorSignIn(page)) return true;
  if (!process.env.SEED_MOD_PASSPHRASE) return false;
  await page.waitForTimeout(31_000);
  await page.context().clearCookies();
  return demoModeratorSignIn(page);
}
async function demoModeratorSignIn(page: Page): Promise<boolean> {
  const pass = process.env.SEED_MOD_PASSPHRASE;
  if (!pass) return false;
  const health = await (await page.request.get('/api/health')).json();
  if (!health.accounts) return false;
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill('Mod_demo');
  await page.locator('input[name="passphrase"]').fill(pass);
  await submitForm(page, page.locator('form button').first());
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
    // L77: every wait here is bounded, so a hang names its step instead of eating the whole test timeout
    await item.locator('input[name="note"]').fill('a11y audit setup (synthetic)', { timeout: 30_000 });
    await submitForm(mod, item.getByRole('button', { name: /^Verify / }));
    await mod.getByRole('status').waitFor({ timeout: 30_000 });
  } finally {
    await modCtx.close();
  }
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await submitForm(page, page.locator('form button').first());
  // a freshly verified expert has no second factor: the claim view sends him to enrol first (M3.4)
  await page.goto('/expert');
  if (opts.enrolCode === false) return page.url().includes('/mfa/enrol') ? handle : false; // L74: stop at enrolment (a passkey-only test)
  await enrolMfaIfAsked(page);
  return (await (await page.request.get('/api/me')).json()).signedIn === true ? handle : false;
}

/**
 * L351: an admin, for the admin pages' tests. There is no admin in the demo seed, so a fresh synthetic account is made
 * and given the role directly in the operational store (the test database only; PG_URL_OPERATIONAL from env.sh), then
 * signs in through the real form. A privileged role must enrol a second factor first (M3.4): that is done here too.
 * Returns false without a database.
 */
export async function signInAsSyntheticAdmin(page: Page): Promise<string | false> {
  const url = process.env.PG_URL_OPERATIONAL;
  const health = await (await page.request.get('/api/health')).json();
  if (!health.accounts || !url) return false;
  const handle = 'admin_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  if (status !== 200) return false;
  const { default: pg } = await import('pg');
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query(`UPDATE operational.accounts SET role = 'admin' WHERE handle = $1`, [handle]);
    await c.query(`DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [handle]); // a role change rotates sessions (§2)
  } finally {
    await c.end();
  }
  await page.context().clearCookies();
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await submitForm(page, page.locator('form button').first());
  await page.goto('/admin/chain');
  await enrolMfaIfAsked(page);
  // signed in, second factor done, and the admin role really reaches an admin page (never a redirect to enrolment)
  const res = await page.goto('/admin/chain');
  return res?.status() === 200 && new URL(page.url()).pathname === '/admin/chain' ? handle : false;
}

