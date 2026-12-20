import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * Screens corrector B (gemini/screens-fix-tests, 20 Dec 2026). The screens tester left one gap open
 * (review/findings-screens.md, "What was NOT run"): three routes need state before they render, so
 * screens-claims.spec.ts could not visit them, and no test checked them at 320 px with his "Biggest (double)" text:
 *   /better-man/plans/[id] and /better-man/plans/[id]/journal (a Plan on this phone), and
 *   /grootman/[id]/cosign/[shareId] (a signed-in grootman with a mentorship and a shared Plan; needs the database).
 * Same checks as screens-claims.spec.ts: help is the first Tab stop, no sideways scroll at 320 px, and with
 * mcsa.access.v1 textScale 2 the h1 really grows (×1.5 or more), nothing scrolls sideways, and help stays inside 320 px.
 * The set-up copies tests/e2e/plans-batch-12-part2.spec.ts. Synthetic handles only.
 */

const KEY = 'mcsa.access.v1';
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL);

const overflows = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

async function startPlan(page: Page, title: string) {
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill(title);
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+\?started=1$/);
  return Number(/plans\/(\d+)/.exec(page.url())![1]);
}

/** Help first, 320 px at normal text, then his Biggest setting: grows, fits, help inside the width. */
async function claimChecks(page: Page, url: string, screenCode: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate(([k]) => localStorage.removeItem(k), [KEY]);
  await page.goto(url);
  await expect(page.locator(`main[data-screen-code="${screenCode}"]`), `${url} renders ${screenCode}`).toBeVisible();
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.locator('body').focus().catch(() => {});
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href')), `${url}: help is the first Tab stop`).toBe('/help');
  expect(await overflows(page), `${url}: horizontal overflow at 320 px`).toBe(false);

  const h1 = page.locator('h1').first();
  await expect(h1, `${url} has a visible h1`).toBeVisible();
  const before = await h1.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  await page.evaluate(([k]) => localStorage.setItem(k, JSON.stringify({ textScale: 2 })), [KEY]);
  await page.reload();
  await expect(page.locator(`main[data-screen-code="${screenCode}"]`)).toBeVisible();
  await page.waitForLoadState('networkidle').catch(() => {});
  await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
  const ratio = await page.evaluate((b) => {
    const el = document.querySelector('h1');
    const zoom = parseFloat(getComputedStyle(document.body).zoom || '1');
    return el && b ? (parseFloat(getComputedStyle(el).fontSize) * zoom) / b : 0;
  }, before);
  expect(ratio, `${url}: the h1 grows with his setting`).toBeGreaterThanOrEqual(1.5);
  expect(await overflows(page), `${url}: horizontal overflow at 320 px with large text`).toBe(false);
  const help = page.locator('a[href="/help"]').first();
  await help.focus();
  const box = await help.boundingBox();
  expect(box, `${url}: help route has a box`).not.toBeNull();
  expect(box!.x >= -1 && box!.x + box!.width <= 321, `${url}: help route inside the 320 px width when focused`).toBe(true);
  await page.evaluate(([k]) => localStorage.removeItem(k), [KEY]);
}

test('/better-man/plans/[id] and its journal: help first, 320 px, large font', async ({ page }) => {
  const id = await startPlan(page, 'Walk every morning before the taxi');
  await claimChecks(page, `/better-man/plans/${id}`, 'BM-09');
  await claimChecks(page, `/better-man/plans/${id}/journal`, 'BM-30');
});

async function signUp(ctx: BrowserContext, origin: string): Promise<string> {
  const handle = 'P_' + randomBytes(4).toString('hex');
  const r = await ctx.request.post(origin + '/api/auth/signup', {
    data: { handle, passphrase: 'correct horse battery staple', role: 'member', acks: [true, true, true], consents: [true, false, false, false] },
    headers: { origin }
  });
  expect(r.ok(), 'signup').toBeTruthy();
  return handle;
}

test('/grootman/[id]/cosign/[shareId]: help first, 320 px, large font', async ({ browser, baseURL }) => {
  test.skip(!HAVE_DB, 'NO DATABASE — this test DID NOT RUN');
  const origin = baseURL!;
  const op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  try {
    const manCtx = await browser.newContext();
    const grootCtx = await browser.newContext();
    const manHandle = await signUp(manCtx, origin);
    const grootHandle = await signUp(grootCtx, origin);
    const idOf = async (h: string) => (await op.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [h])).rows[0].id;
    const mentorship = (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e') RETURNING id`,
      [await idOf(manHandle), await idOf(grootHandle)])).rows[0].id as string;

    const man = await manCtx.newPage();
    const id = await startPlan(man, 'Call my father on Sunday');
    await man.goto(`${origin}/better-man/plans/cosign/choose?plan=${id}`);
    await man.locator('input[name="consented"]').check();
    await man.getByRole('button', { name: 'Send' }).click();
    await expect(man).toHaveURL(new RegExp(`/better-man/plans/cosign/sent\\?plan=${id}$`));

    const shareId = (await op.query(`SELECT id FROM operational.goal_shares WHERE mentorship_id = $1`, [mentorship])).rows[0].id;
    const groot = await grootCtx.newPage();
    await groot.goto(`${origin}/grootman/${mentorship}`);
    await claimChecks(groot, `/grootman/${mentorship}/cosign/${shareId}`, 'N117');
  } finally {
    await op.end();
  }
});
