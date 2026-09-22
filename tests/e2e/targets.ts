import type { Page } from '@playwright/test';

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
  { name: '/review (queue, signed in)', url: '/review?why=accessibility%20audit', group: 'staff' }
];

/** The enforcement queue (M6) — visited signed in as the seeded demo moderator (SEED_MOD_PASSPHRASE, CI only). */
export const MODERATOR_TARGETS: Target[] = [
  { name: '/moderate (asks why, signed in)', url: '/moderate', group: 'staff' },
  { name: '/moderate (queue, signed in)', url: '/moderate?why=accessibility%20audit', group: 'staff' }
];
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
  return (await (await page.request.get('/api/me')).json()).signedIn === true;
}

/** Signs up a fresh synthetic expert (role only — the pages check role, not verification) so the
 *  staff pages render for real. Returns false when there is no database (CI-less local runs). */
export async function signInAsSyntheticExpert(page: Page): Promise<boolean> {
  const health = await (await page.request.get('/api/health')).json();
  if (!health.accounts) return false;
  await page.goto('/');
  const status = await page.evaluate(async () => {
    const handle = 'a11y_expert_' + Math.random().toString(36).slice(2, 10);
    const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }) });
    return r.status;
  });
  return status === 200;
}
