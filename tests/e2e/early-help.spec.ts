import { test, expect, type Page } from '@playwright/test';
import { MOCKUP_SCREENS } from './targets';
import { NUMBERS } from './lines';
import lexicon from '../../docs/extracted/lexicon.json' with { type: 'json' };

const HEAVY = `today ${(lexicon as string[])[0]}`;

/**
 * F61: on a slow phone the page can be read before the app's code arrives. A tap on a help button in that time used to
 * do nothing, then or later. Here the code never arrives at all: every button that opens the numbers must still open them.
 */
test.use({ serviceWorkers: 'block' });

/** found by what each says as well as by its action, so a new help button without the plain route is caught */
const BY_ACTION = '[data-action="goHelp"], [data-action="crisisNotSafe"], [data-action="goCrisis"]';
const BY_WORDS = /\bhelp\b|human now|not safe|in danger|instead of calling|talk to someone|heavy/i;
// they mention help but do not open the numbers: the expert's work list, a consent switch, account deletion, a moderator's step
const OPENS_SOMETHING_ELSE = /open the help queue|^Crisis features|^Delete your data|^Outside help/i;

async function helpButtons(page: Page) {
  const all = page.locator('button:visible');
  const out: { i: number; words: string }[] = [];
  for (let i = 0; i < (await all.count()); i++) {
    const b = all.nth(i);
    const words = `${(await b.getAttribute('aria-label')) ?? ''} ${(await b.innerText()).replace(/\s+/g, ' ')}`.trim();
    const action = await b.evaluate((el, sel) => el.matches(sel), BY_ACTION);
    if (!(action || BY_WORDS.test(words)) || (!action && OPENS_SOMETHING_ELSE.test(words))) continue;
    // behind an open sheet he cannot reach it (the check-in covers the tab bar); its own button must work instead
    const reachable = await b.evaluate((el) => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!top && (el === top || el.contains(top)); });
    if (reachable) out.push({ i, words });
  }
  return out;
}
const noCode = (page: Page) => page.route('**/_app/**/*.js', (r) => r.abort());

const PAGES = [...MOCKUP_SCREENS.map((s) => `/?screen=${s}`), '/?screen=home&overlay=checkin'];
for (const url of PAGES) {
  test(`no app code: every help button on ${url} opens the numbers`, async ({ page }) => {
    await noCode(page);
    await page.goto(url);
    const found = await helpButtons(page);
    test.info().annotations.push({ type: 'help buttons', description: found.map((f) => f.words).join(' | ') || 'none' });
    const dead: string[] = [];
    for (const { i, words } of found) {
      if (new URL(page.url()).pathname !== '/') await page.goto(url);
      await page.locator('button:visible').nth(i).click();
      try { await page.waitForURL((u) => u.pathname === '/help', { timeout: 3000 }); await expect(page.locator(NUMBERS).first()).toBeVisible(); } catch { dead.push(words); }
    }
    expect(dead, 'help buttons that did nothing').toEqual([]);
  });
}

test('the crisis screen: all four are covered, and an early "I\'m not safe" never says anything was sent', async ({ page }) => {
  await noCode(page);
  await page.goto('/?screen=crisis');
  const words = (await helpButtons(page)).map((f) => f.words).join(' | ');
  for (const w of ['Talk to a human now', 'Text instead of calling', "I'm not safe right now", 'Someone else is in danger']) expect(words).toContain(w);
  await page.getByRole('button', { name: "I'm not safe right now" }).click();
  await page.waitForURL((u) => u.pathname === '/help');
  expect(new URL(page.url()).search.replace('?', ''), 'the address never says which button he pressed').toBe('');
  await expect(page.locator('main')).not.toContainText(/\bsent\b|on-call|on its way/i);
});

test('no screen lost its help button: the ones a man meets first each show at least one', async ({ page }) => {
  await noCode(page);
  for (const s of ['landing', 'role', 'popia', 'consent', 'avatar', 'home', 'crisis', 'health', 'settings']) {
    await page.goto(`/?screen=${s}`);
    expect((await helpButtons(page)).length, s).toBeGreaterThan(0);
  }
  await page.goto('/?screen=home&overlay=checkin');
  expect((await helpButtons(page)).length, 'the heaviest face on the check-in').toBe(1);
});

test('with the app running, the same buttons open HELP inside the app, with no page load', async ({ page }) => {
  await page.goto('/?screen=crisis');
  await page.waitForTimeout(500);
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  await page.getByRole('button', { name: 'Talk to a human now' }).click();
  await expect(page.locator('[data-screen-label="A8 Help"]')).toBeVisible();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
  expect(new URL(page.url()).pathname).toBe('/');
});

test('with the app running, "Talk to someone" opens the crisis screen inside the app, not the plain page', async ({ page }) => {
  await page.goto('/?screen=composer');
  const b = page.locator('[data-action="goCrisis"]').first();
  // the routing card shows only for words on the list; type again until the app has read them (as gbv.spec.ts does)
  await expect(async () => { const box = page.locator('textarea').first(); await box.fill(''); await box.fill(HEAVY); await expect(b).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 10_000 });
  await b.evaluate((el) => (el as HTMLButtonElement).click()); // as a screen reader's activation may do it: the harder case
  await expect(page.locator('[data-screen-label="A7 Crisis routing"]')).toBeVisible();
  await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname).toBe('/');
});

test('if the app is running but its help screen did not open, the browser still goes to the numbers', async ({ page }) => {
  await page.goto('/?screen=home');
  await page.waitForTimeout(500);
  await page.evaluate(() => (document.getElementById('help-now') as HTMLFormElement).requestSubmit());
  await page.waitForURL((u) => u.pathname === '/help');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});
