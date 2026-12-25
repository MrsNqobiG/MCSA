import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * Batch 12 part 2 — Better Man Plans, built by the Screens builder (19 Dec 2026): N92 Start a Plan → BM-09 Plan detail
 * (Done / Change the step / Pause / Delete) → BM-30 guided journal → N91 My plans; BM-31 task offer (real build: empty);
 * and, with the database, the co-sign loop on the existing L433 server: N116 Send → BM-07 waiting → N117 the grootman
 * suggests a tweak and co-signs → BM-08 "Use it" changes his step; then BM-07 Cancel deletes the share.
 */

function writes(page: Page) {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`); });
  return sent;
}

async function helpFirst(page: Page) {
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
}

async function startPlan(page: Page, title = 'Walk every morning') {
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill(title);
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+\?started=1$/);
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  return Number(/plans\/(\d+)/.exec(page.url())![1]);
}

test('N92 → BM-09 → BM-30 → N91: help first, saved on this phone, nothing sent', async ({ page }) => {
  const sent = writes(page);
  await page.goto('/better-man/plans');
  await helpFirst(page);
  await expect(page.locator('main[data-screen-code="N91"]')).toBeVisible();
  await expect(page.getByText('No Plans yet. Want a small one?')).toBeVisible();

  await page.goto('/better-man/plans/new');
  await helpFirst(page);
  const id = await startPlan(page);
  await expect(page.locator('main[data-screen-code="BM-09"]')).toBeVisible();
  await expect(page.getByText('Your Plan has started.')).toBeVisible();
  await expect(page.getByText('When before work, I will walk to the taxi rank.')).toBeVisible();

  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByText('Done today. Respect.')).toBeVisible();
  await page.getByRole('button', { name: 'Change the step' }).click();
  await page.getByLabel('I will…').fill('walk to the station');
  await page.getByRole('button', { name: 'Save the step' }).click();
  await expect(page.getByText('When before work, I will walk to the station.')).toBeVisible();
  await expect(page.getByText(/Sign in to ask someone/)).toBeVisible();

  await page.getByRole('link', { name: 'Open the guided journal' }).click();
  await expect(page.locator('main[data-screen-code="BM-30"]')).toBeVisible();
  await helpFirst(page);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toHaveText(/Answer at least one prompt/);
  await page.getByLabel(/^Wish:/).fill('feel fitter');
  await page.getByLabel('What did you learn?').fill('mornings are easier');
  // F119: every answer he gives is shown back to him, not five of the ten
  const rest = { 'gj-outcome': 'more wind for soccer', 'gj-obstacle': 'the snooze button', 'gj-if': 'it rains', 'gj-then': 'do the stairs', 'gj-did': 'walked four days', 'gj-happened': 'slept better', 'gj-next': 'add Saturday', 'gj-gr': 'a dry week' };
  for (const [box, words] of Object.entries(rest)) await page.locator('#' + box).fill(words);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved on this phone.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('mornings are easier')).toBeVisible();
  const past = page.locator('ul.past li').first();
  for (const words of ['feel fitter', ...Object.values(rest)]) await expect(past).toContainText(words);

  // F119: a Plan that is not on this phone has no boxes and no Save, so he cannot write an entry he will never see
  await page.goto('/better-man/plans/99999999/journal');
  await expect(page.getByText("This Plan isn't on this phone.")).toBeVisible();
  await expect(page.locator('form')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(0);

  await page.goto('/better-man/plans');
  await expect(page.getByRole('link', { name: /Walk every morning/ })).toBeVisible();
  await expect(page.getByText('Not co-signed')).toBeVisible();
  await expect(page.getByText('Days you showed up: 1')).toBeVisible();
  await page.goto(`/better-man/plans/${id}`);
  await expect(page.getByText('1 entry, private on this phone.')).toBeVisible();
  expect(sent).toEqual([]);
});

test('BM-09 pause and delete; a missing Plan says so', async ({ page }) => {
  const id = await startPlan(page, 'Bed by ten');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByText('Paused. Nothing breaks.').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pick it up again' }).click();
  await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans$/);
  await expect(page.getByText('No Plans yet. Want a small one?')).toBeVisible();
  await page.goto(`/better-man/plans/${id}`);
  await expect(page.getByRole('heading', { name: 'Plan not found' })).toBeVisible();
});

test('F68: the list page\'s code is slow to come: he is told the Plan is deleted at once, and the list opens when it is here', async ({ page, browserName }) => {
  // Safari in CI (PRs 43 and 47): 5 s on the deleted Plan with no word, because the move waited for one script file
  await startPlan(page, 'Slow signal');
  await page.waitForLoadState('networkidle');
  // held until he has been checked on, not for a fixed time: on a busy machine 3 s ran out before the last check (Firefox, 25 Dec)
  const asked: number[] = []; let arrive = () => {}; const here = new Promise<void>((f) => { arrive = f; });
  await page.route('**/_app/immutable/nodes/*.js', async (r) => { asked.push(Date.now()); await here; await r.continue(); });
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect.poll(() => asked.length).toBeGreaterThan(0); // fetched while he reads the question, not after his answer
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  // Chromium already holds the list's code by now (measured: it moves at once), so there the wait cannot be made to happen this way.
  // Wherever the move does wait, he must have been told; Safari's engine, where CI saw the fault, must be one of those.
  // F181: all of it in one look. Firefox sometimes holds the code too, and then the words are gone again between two checks (25 Dec).
  const told = () => {
    const h = [...document.querySelectorAll('h1, h2')].map((x) => x.textContent?.trim());
    return document.activeElement?.textContent?.trim() === 'Plan deleted' && !h.includes('Slow signal') && !!document.body.textContent?.includes('It is off this phone.')
      && [...document.querySelectorAll('a')].some((l) => l.textContent?.trim() === 'Go to my Plans' && l.getAttribute('href') === '/better-man/plans');
  };
  const first = await Promise.race([page.waitForFunction(told, undefined, { timeout: 1500 }).then(() => 'told', () => 'neither'), page.waitForURL(/\/better-man\/plans$/, { timeout: 1500 }).then(() => 'moved', () => 'neither')]);
  expect(first).not.toBe('neither');
  if (browserName === 'webkit') expect(first).toBe('told');
  arrive();
  await expect(page).toHaveURL(/\/better-man\/plans$/, { timeout: 8000 });
  await expect(page.getByText('No Plans yet. Want a small one?')).toBeVisible();
});

test('co-sign pages signed out ask for a sign-in and never send; BM-31 real build shows the empty state', async ({ page }) => {
  const sent = writes(page);
  const id = await startPlan(page, 'One honest conversation');
  for (const [path, code] of [['choose', 'N116'], ['sent', 'BM-07'], ['answer', 'BM-08']] as const) {
    await page.goto(`/better-man/plans/cosign/${path}?plan=${id}`);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await helpFirst(page);
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  }
  await page.goto('/better-man/tasks/offer');
  await helpFirst(page);
  await expect(page.locator('main[data-screen-code="BM-31"]')).toBeVisible();
  await expect(page.getByText(/it shows here once you're signed in/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Accept' })).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('axe and 320 px: every new Plans screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const id = await startPlan(page, 'Track one week of spending');
  for (const url of ['/better-man/plans', '/better-man/plans/new', `/better-man/plans/${id}`, `/better-man/plans/${id}/journal`,
    `/better-man/plans/cosign/choose?plan=${id}`, `/better-man/plans/cosign/sent?plan=${id}`, `/better-man/plans/cosign/answer?plan=${id}`, '/better-man/tasks/offer']) {
    await page.goto(url);
    await expect(page.locator('main[data-screen-code]')).toBeVisible();
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.map((v) => `${url}: ${v.id}`)).toEqual([]);
  }
});

// ---- the co-sign loop, with the database (same set-up as tests/e2e/grootman.spec.ts) ----
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL);

async function signUp(ctx: BrowserContext, origin: string): Promise<string> {
  const handle = 'P_' + randomBytes(4).toString('hex');
  const r = await ctx.request.post(origin + '/api/auth/signup', {
    data: { handle, passphrase: 'correct horse battery staple', role: 'member', acks: [true, true, true], consents: [true, false, false, false] },
    headers: { origin }
  });
  expect(r.ok(), 'signup').toBeTruthy();
  return handle;
}

test('N116 send → BM-07 waiting → N117 tweak + co-sign → BM-08 Use it; then BM-07 cancel deletes the share', async ({ browser, baseURL }) => {
  test.skip(!HAVE_DB, 'the co-sign loop needs the database');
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
    const id = await startPlan(man, 'Call my father');
    await man.getByRole('link', { name: 'Add a co-signer' }).click();
    await expect(man.locator('main[data-screen-code="N116"]')).toBeVisible();
    await expect(man.getByRole('radio', { name: `Your grootman, ${grootHandle}` })).toBeChecked();
    await man.locator('input[name="consented"]').check();
    await man.getByRole('button', { name: 'Send' }).click();
    await expect(man).toHaveURL(new RegExp(`/better-man/plans/cosign/sent\\?plan=${id}$`));
    await expect(man.getByText('Status: waiting')).toBeVisible();

    const groot = await grootCtx.newPage();
    await groot.goto(`${origin}/grootman/${mentorship}`);
    await groot.getByRole('link', { name: 'Call my father' }).click();
    await expect(groot.locator('main[data-screen-code="N117"]')).toBeVisible();
    await expect(groot.getByRole('heading', { name: `${manHandle} asked you to co-sign a goal` })).toBeVisible();
    await expect(groot.getByText("You can't change or stop his goal.", { exact: false })).toBeVisible();
    await groot.getByLabel('Suggest a tweak (one line)').fill('call him on Sunday afternoon');
    await groot.getByRole('button', { name: 'Send the suggestion' }).click();
    await expect(groot.getByText('Sent. He decides whether to use it.')).toBeVisible();

    await man.goto(`${origin}/better-man/plans/cosign/answer?plan=${id}`);
    await expect(man.getByText('call him on Sunday afternoon')).toBeVisible();
    await man.getByRole('button', { name: 'Use it' }).click();
    await expect(man).toHaveURL(new RegExp(`/better-man/plans/${id}$`));
    await expect(man.getByText('When before work, I will call him on Sunday afternoon.')).toBeVisible();

    await groot.reload();
    await groot.getByRole('button', { name: 'Co-sign', exact: true }).click();
    await expect(groot.getByText('Co-signed. He will see it.')).toBeVisible();
    await man.goto(`${origin}/better-man/plans/cosign/answer?plan=${id}`);
    await expect(man.getByText(`Co-signed by ${grootHandle}. Respect.`)).toBeVisible();

    // a second Plan: send, then cancel → the share is deleted on the server
    const id2 = await startPlan(man, 'Volunteer once');
    await man.goto(`${origin}/better-man/plans/cosign/choose?plan=${id2}`);
    await man.locator('input[name="consented"]').check();
    await man.getByRole('button', { name: 'Send' }).click();
    await man.getByRole('button', { name: 'Cancel request' }).click();
    await expect(man).toHaveURL(new RegExp(`/better-man/plans/${id2}$`));
    await expect(man.getByRole('link', { name: 'Add a co-signer' })).toBeVisible();
    const left = await op.query(`SELECT count(*)::int AS n FROM operational.goal_shares s JOIN operational.accounts a ON a.id = s.member_id WHERE a.handle = $1`, [manHandle]);
    expect(left.rows[0].n).toBe(1);

    // N117 is authorised by the mentorship: another member gets a 404, never the Plan
    const otherCtx = await browser.newContext();
    await signUp(otherCtx, origin);
    const shareId = (await op.query(`SELECT s.id FROM operational.goal_shares s WHERE s.mentorship_id = $1`, [mentorship])).rows[0].id;
    const res = await (await otherCtx.newPage()).goto(`${origin}/grootman/${mentorship}/cosign/${shareId}`);
    expect(res?.status()).toBe(404);
  } finally {
    await op.end();
  }
});
