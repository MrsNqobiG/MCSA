import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Better Man pages reviewed from Gemini batches 12–14 (19 Dec 2026). Each: help link first in focus, the page shell, no
 * overflow at 320 px, axe (with target-size) clean. Then behaviour: a lesson becomes a real Plan in the encrypted goals
 * store and shows on N114 with a working Done tick; the look-back lands in the encrypted journal; a solo challenge counts a
 * day once; and no page here writes to the server.
 */
const ROUTES = [
  ['/better-man', 'N114'],
  ['/better-man/welcome', 'BM-01'],
  ['/better-man/courses', 'L1'],
  ['/better-man/courses/fatherhood-steady', 'BM-02'],
  ['/better-man/courses/fatherhood-steady/lesson/l1', 'L2'],
  ['/better-man/courses/fatherhood-steady/complete?lesson=l1', 'BM-03'],
  ['/better-man/courses/fatherhood-steady/finished', 'BM-04'],
  ['/better-man/courses/extra', 'BM-05'],
  ['/better-man/plans/from-lesson?course=fatherhood-steady&lesson=l1', 'N115'],
  ['/better-man/plans/done', 'BM-10'],
  ['/better-man/tasks/confirm', 'BM-32'],
  ['/better-man/tools', 'BM-35'],
  ['/better-man/tools/grounding', 'BM-36'],
  ['/better-man/tools/grounding/evidence', 'BM-37'],
  ['/better-man/tools/grounding/after', 'BM-38'],
  ['/better-man/tools/is-this-normal', 'BM-39'],
  ['/better-man/tools/patterns', 'BM-41'],
  ['/better-man/lookback', 'N93'],
  ['/better-man/challenges', 'N94'],
  ['/better-man/challenges/ch-walk', 'N95'],
  ['/better-man/journal/privacy', 'BM-13'],
  ['/better-man/pros', 'BM-40'],
  ['/better-man/brothers-fund', 'BM-45'],
  ['/better-man/man-power/terms', 'BM-24']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} ${url}: help first, page shell, 320 px, axe`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
    const r = await page.evaluate(() => {
      const shell = document.querySelector('.lk-page');
      const help = document.querySelector('a[href="/help"]');
      return { shell: Boolean(shell), helpInside: Boolean(help && shell?.contains(help)), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    });
    expect(r.shell).toBe(true);
    expect(r.helpInside).toBe(false);
    expect(r.overflow, `${code} overflows at 320 px`).toBe(false);
    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('the breathing tools open the existing calm shell', async ({ page }) => {
  await page.goto('/better-man/tools/box-breathing');
  await expect(page).toHaveURL(/\/tools\/box$/);
});

test('a lesson becomes a real Plan (encrypted goals) that N114 ticks, with no server write', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`); });
  await page.goto('/better-man/plans/from-lesson?course=fatherhood-steady&lesson=l1');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByRole('button', { name: /15 minutes of phone-free time/ }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Your Plan has started.')).toBeVisible();
  const href = await page.getByRole('link', { name: 'Open my Plan' }).getAttribute('href');
  expect(href).toMatch(/^\/better-man\/plans\/\d+$/);

  await page.goto('/better-man');
  await expect(page.getByText('15 minutes of phone-free time with my child')).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Done today' })).toBeVisible();
  await expect(page.getByText(/^1 day/)).toBeVisible();
  expect(writes).toEqual([]);
});

test('the weekly look-back is kept in the encrypted journal, not plain storage', async ({ page }) => {
  await page.goto('/better-man/lookback');
  await expect(page.getByRole('button', { name: 'Save on this phone' })).toBeEnabled();
  await page.getByLabel('What did you do this week?').fill('Walked twice with my brother');
  await page.getByRole('button', { name: 'Save on this phone' }).click();
  await expect(page.getByText('Saved on this phone, in your journal.')).toBeVisible();
  const plain = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  expect(plain).not.toContain('Walked twice');
  await page.goto('/journal');
  await expect(page.getByText('Walked twice with my brother')).toBeVisible();
});

test('N93: the week at a glance from what is on the phone; done once this week, Sunday does not ask again', async ({ page }) => {
  await page.goto('/better-man/challenges/ch-walk');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Counted for today.');
  await page.goto('/better-man/lookback');
  await expect(page.getByRole('region', { name: 'Your week' })).toContainText('1 day on a solo challenge');
  await page.getByLabel('What happened?').fill('We talked');
  await page.getByRole('button', { name: 'Save on this phone' }).click();
  await expect(page.getByText('Saved on this phone, in your journal.')).toBeVisible();
  await page.reload();
  await expect(page.getByText("You've already looked back this week.")).toBeVisible();
});

test('N94, N95: a solo challenge from Start to the end of its weeks; kept encrypted, nothing sent', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-01T09:00:00') });
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' && !r.url().includes('/api/telemetry/')) sent.push(r.url()); });
  await page.goto('/better-man/challenges/ch-walk');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText("You're in. Only this phone knows.");
  await expect(page.getByText('Runs until 21 December.')).toBeVisible();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('.big')).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Done today' })).toBeDisabled();
  await page.reload();
  await expect(page.locator('.big')).toHaveText('1');
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage)))).not.toContain('ch-walk');
  await page.goto('/better-man/challenges');
  await expect(page.getByText("You're in this one")).toBeVisible();
  await page.getByRole('link', { name: 'Carry on with Walk & talk' }).click();
  await page.getByRole('button', { name: 'Leave the challenge' }).click();
  await expect(page.getByRole('status')).toHaveText('You left quietly. Nobody is told.');
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.getByRole('status')).toHaveText('Back in.');
  await expect(page.locator('.big')).toHaveText('1');
  await page.clock.setSystemTime(new Date('2026-12-22T09:00:00'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'You did it.' })).toBeVisible();
  await expect(page.getByText('1 day you showed up.')).toBeVisible();
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'Make it a Plan' }).click();
  await expect(page).toHaveURL(/plans\/new$/);
  await expect(page.locator('input').filter({ visible: true }).first()).toBeVisible();
  expect(await page.locator('input').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).toContain('Walk & talk');
});

test('N95: leaving is not finishing; words are said only when true; one challenge never shows under another', async ({ page, context }) => {
  await page.clock.install({ time: new Date('2026-12-01T09:00:00') });
  await page.goto('/better-man/challenges/ch-walk');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  const other = await context.newPage();
  await other.clock.install({ time: new Date('2026-12-01T09:00:00') });
  await other.goto('/better-man/challenges/ch-walk');
  await other.getByRole('button', { name: 'Done', exact: true }).click();
  await other.getByRole('button', { name: 'Leave the challenge' }).click();
  await expect(other.getByRole('status')).toHaveText('You left quietly. Nobody is told.');
  await other.close();
  await page.getByRole('button', { name: 'Not today' }).waitFor();
  await page.getByRole('button', { name: 'Done', exact: true }).click(); // he had left in the other tab
  await expect(page.getByRole('status')).toHaveText('This challenge had already changed. This is where it stands now.');
  await expect(page.getByText('You left this challenge.')).toBeVisible();
  await page.getByRole('link', { name: 'All challenges' }).click();
  await page.getByRole('link', { name: 'Have a look at Dad dates' }).click();
  await expect(page.getByRole('heading', { name: 'Dad dates', level: 1 })).toBeVisible();
  await page.evaluate(() => history.go(-2));
  await expect(page.getByRole('heading', { name: 'Walk & talk', level: 1 })).toBeVisible();
  await expect(page.locator('.big')).toHaveText('1');
  await page.clock.setSystemTime(new Date('2026-12-22T09:00:00'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'The time is up.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Post a win' })).toHaveCount(0);
});

test('N93: saved just after midnight on Sunday, it still belongs to the week on the screen; focus goes to the answer', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-06T23:55:00') });
  await page.goto('/better-man/lookback');
  // the page has read Sunday's clock before the test moves it (mobile Safari on CI: it had not, and started on Monday)
  await expect(page.getByRole('button', { name: 'Save on this phone' })).toBeEnabled();
  await page.getByLabel('What happened?').fill('We talked');
  await page.clock.setSystemTime(new Date('2026-12-07T00:03:00'));
  await page.getByRole('button', { name: 'Save on this phone' }).click();
  await expect(page.locator('#lb-said')).toBeFocused();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Save on this phone' })).toBeEnabled();
  await expect(page.getByText("You've already looked back this week.")).toHaveCount(0);
});

test('no storage on this phone: the pages say so instead of taking his words', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('refused'); } }); });
  for (const path of ['/better-man/lookback', '/better-man/challenges', '/better-man/challenges/ch-walk', '/better-man/tools/patterns']) {
    await page.goto(path);
    await expect(page.getByText(/won't let the app keep anything on the phone/), path).toBeVisible();
  }
});

test('box breathing opened from the heavy-day card keeps nothing', async ({ page }) => {
  await page.clock.install();
  await page.goto('/better-man/tools/box-breathing?from=heavy');
  await expect(page).toHaveURL(/tools\/box\?from=heavy$/);
  await page.getByRole('button', { name: '1 minute' }).click();
  await expect(page.locator('#stop')).toBeFocused();
  await page.clock.runFor(65_000);
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page.getByText('Nothing you answered is kept.')).toBeVisible();
  await expect(page.locator('#told')).toBeFocused();
  await page.goto('/better-man/tools/patterns');
  await expect(page.getByRole('button', { name: 'Show my patterns' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset' })).toHaveCount(0);
});

test('BM-38, BM-41: the answer is kept on the phone and becomes a pattern; reset forgets it; the heavy-day way keeps nothing', async ({ page }) => {
  await page.clock.install();
  const after = async (q = '') => {
    await page.goto('/better-man/tools/worry-time/after' + q);
    await expect(async () => { // the page's code may still be loading
      if (await page.getByRole('heading', { name: 'Did that help?' }).isVisible()) await page.getByRole('button', { name: 'Yes', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'How do you feel now?' })).toBeVisible({ timeout: 500 });
    }).toPass();
    await page.getByRole('button', { name: '4', exact: true }).click();
    await page.getByRole('button', { name: 'Skip' }).click();
  };
  await after('?from=heavy');
  await expect(page.getByText('Nothing you answer here is kept.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open the help numbers' })).toBeVisible();
  await page.goto('/better-man/tools/patterns');
  await page.getByRole('button', { name: 'Show my patterns' }).click();
  await expect(page.getByText('Not enough answers yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reset' })).toHaveCount(0); // nothing was kept
  await after();
  await after(); // within the minute: the same finish, not a second one
  for (let i = 1; i < 3; i++) { await page.clock.setSystemTime(new Date(Date.now() + i * 120_000)); await after(); }
  await page.getByRole('link', { name: 'See my patterns' }).click();
  await expect(page.locator('main li').filter({ hasText: 'Worry time mostly helps you.' })).toContainText('Because you answered 3 times: 3 yes, 0 a bit, 0 not really.');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('#reset-q')).toBeFocused();
  await page.getByRole('button', { name: 'Yes, forget them' }).click();
  await expect(page.getByRole('status')).toHaveText('Forgotten.');
  await expect(page.getByText('Not enough answers yet.')).toBeVisible();
});
