import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F186 — the plain pages follow the light or dark he chose, with contrast that passes; a care conversation stays as it is. */
const ADMIN = ['/admin/grootmen/places', '/staff/status', '/staff/rota', '/admin/rota', '/admin/power-cuts', '/admin/maintenance', '/admin/demo', '/admin/lessons', '/admin/lessons/partner', '/admin/partners', '/admin/studies', '/admin/releases', '/admin/content', '/admin/research', '/admin/studies/consent', '/admin/sponsors/report', '/admin/thanks', '/admin/sessions/check-in', '/admin/talks', '/admin/rights', '/admin/incidents', '/staff/choices', '/staff/comfort', '/admin/pilot', '/admin/health', '/admin/transparency', '/admin/clinical', '/moderate/edits?why=synthetic', '/staff/look-again', '/admin/invites', '/staff/join/synthetic-link', '/admin/grootmen/settings', '/moderate/bans', '/moderate/held?why=look', '/moderate/burst?why=look', '/admin/access', '/admin/roles', '/admin/settings', '/admin/man-power', '/admin/approvals', '/admin/supervision', '/admin/break-glass', '/admin/log?why=look', '/admin/events', '/admin/grootmen/support', '/staff/shift', '/staff/notice', '/staff/watch', '/staff/record', '/staff/guide', '/staff/practice', '/staff/ended', '/staff/goodbye', '/profile/aims'];
const EXPERT = ['/expert/tool-use', '/expert/journal', '/expert/tasks', '/expert/notes', '/expert/pay', '/expert/profile/name', '/expert/registration', '/expert/supervision', '/expert/supervision/lead', '/expert/bookings', '/expert/handover', '/expert/lessons', '/expert/lessons/from-paper', '/expert/thanks', '/expert/check-in', '/expert/talks', '/expert/rallies', '/expert/welcome', '/expert/notice', '/expert/check', '/expert/pause', '/expert/breaks', '/expert/reports', '/expert/edits', '/expert/referrals', '/expert/hours', '/expert/profile', '/expert/questions'];
const page$ = (p: Page) => p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
async function sweep(p: Page, urls: string[]) {
  await p.goto('/help'); const wrong: string[] = [];
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => localStorage.setItem('mcsa.theme.v1', t), theme);
    for (const u of urls) {
      expect((await p.goto(u))?.status(), u).toBe(200); const [r] = (await page$(p)).match(/\d+/g)!.map(Number);
      if (theme === 'dark' ? r > 60 : r < 200) wrong.push(`${u} is not ${theme}`);
      for (const v of (await new AxeBuilder({ page: p }).withRules(['color-contrast']).analyze()).violations) wrong.push(`${theme} ${u}: ${v.nodes.map((n) => n.target).join(' ')}`);
    }
  }
  expect(wrong).toEqual([]);
}
test('an admin\'s pages and "What are you working towards?"', async ({ page }) => {
  test.setTimeout(150_000); test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await sweep(page, ADMIN);
});
test("a professional's pages; his care page keeps its own plain look", async ({ page }) => {
  test.setTimeout(150_000); test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await sweep(page, EXPERT); await page.goto('/care'); expect(Number((await page$(page)).match(/\d+/)![0])).toBeGreaterThan(200);
});
