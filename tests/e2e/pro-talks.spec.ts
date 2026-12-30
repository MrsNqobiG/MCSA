import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F246 (PR-39) — a professional offers a talk, an admin gives it a time and a link, a man finds it from Courses, and the professional calls it off. 320 px. */
test('a live talk: offered, planned, found by a man, called off', async ({ page: pro, browser, baseURL }) => {
  test.setTimeout(150_000); const fresh = async () => (await browser.newContext({ ignoreHTTPSErrors: true, baseURL })).newPage(), [boss, man] = [await fresh(), await fresh()]; for (const p of [pro, boss, man]) { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); }
  const me = await signInAsSyntheticExpert(pro); test.skip(!me || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => { await p.waitForLoadState(); // F354: a page that has only half arrived has nothing to measure
  expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  const name = 'Talk ' + Math.random().toString(36).slice(2, 9).replace(/\d/g, (d) => 'ghijklmnop'[Number(d)]), day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10), told = (p: Page) => p.getByRole('status');

  await pro.goto('/expert/profile'); await pro.getByRole('link', { name: 'Live talks' }).click(); await clean(pro); await pro.locator('[name="title"]').fill(name); await pro.locator('[name="about"]').fill('Find me on WhatsApp for more.'); await pro.locator('[name="from"]').fill(`${day}T18:00`);
  await pro.getByRole('radio', { name: /Voice only/ }).check(); await pro.locator('[name="wordsPlan"]').fill('A written copy the same day'); await pro.getByRole('group', { name: 'May men ask questions?' }).getByRole('radio', { name: /^Yes/ }).check(); await pro.getByRole('group', { name: 'May it be recorded?' }).getByRole('radio', { name: /^Yes, me only/ }).check();
  const send = () => pro.getByRole('button', { name: 'Send it to an admin' }).click(); await send(); await expect(pro.getByRole('alert')).toContainText('Leave out phone numbers'); await expect(pro.locator('[name="title"]')).toHaveValue(name); await expect(pro.getByRole('radio', { name: /Voice only/ })).toBeChecked();
  await pro.locator('[name="about"]').fill('How to listen when a brother is low.'); await send(); await expect(told(pro)).toContainText('Sent. An admin gives it a time.'); const row = pro.locator(`[data-talk="${name}"]`); await expect(row).toContainText('Waiting for an admin'); await clean(pro);

  await boss.goto('/admin'); await boss.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^Live talks to plan/ }).click(); const plan = boss.locator(`[data-talk="${name}"]`); await expect(plan).toContainText('A written copy the same day'); await expect(plan.locator('[name="from"]')).toHaveValue(`${day}T18:00`); await clean(boss);
  await plan.locator('[name="from"]').fill(`${day}T19:00`); await plan.locator('[name="join"]').fill('https://example.org/talk'); await plan.getByRole('button', { name: `Show ${name} to men` }).click(); await expect(told(boss)).toContainText('Men can see it under Events now');

  await man.goto('/better-man/courses'); await man.getByRole('link', { name: 'Live talks' }).click(); await man.getByRole('link', { name }).click(); await expect(man.locator('main')).toContainText('19:00'); await expect(man.locator('main')).toContainText(me as string); await expect(man.getByRole('link', { name: /Where to join/ })).toHaveAttribute('href', 'https://example.org/talk'); await clean(man);
  const join = man.locator('.join'); for (const t of ['another website, not MCSA', 'your real name', 'camera and microphone off', 'This talk may be recorded. Only the professional may be recorded, never the men.', 'A moderator reads each one first', "If you can't hear it: A written copy the same day"]) await expect(join).toContainText(t); // F264
 
  await pro.goto('/expert/talks'); await expect(row).toContainText('It has a time'); await expect(row).toContainText('19:00'); await row.getByText('Call it off', { exact: true }).click(); await row.locator('[name="why"]').fill('I am ill that day.'); await clean(pro); await row.getByRole('button', { name: `Call off ${name}` }).click();
  await expect(told(pro)).toContainText('Called off.'); await expect(row).toContainText('I am ill that day.'); await man.reload(); await expect(man.locator('main')).toContainText('Called off. I am ill that day.'); await expect(man.getByRole('link', { name: /Where to join/ })).toHaveCount(0);
  await boss.context().close(); await man.context().close();
});
