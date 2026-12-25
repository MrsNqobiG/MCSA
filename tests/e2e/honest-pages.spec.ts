import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * G70, the full review of 24 Dec 2026. A page never says something happened when it did not, never loses his words, and
 * a deleted Plan takes the copy his grootman has with it.
 */

/** lets a test make this phone's private storage fail: `failSave` = the n-th save from now, `failRead` = every read */
async function breakable(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    for (const m of ['add', 'put'] as const) {
      const real = IDBObjectStore.prototype[m];
      IDBObjectStore.prototype[m] = function (this: IDBObjectStore, ...a: any[]) {
        if (this.name === 'entries' && w.failSave && --w.failSave === 0) throw new Error('full');
        return (real as any).apply(this, a);
      } as any;
    }
    const all = IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll = function (this: IDBObjectStore, ...a: any[]) {
      if (w.failRead) throw new Error('no read');
      return (all as any).apply(this, a);
    } as any;
  });
}
const set = (page: Page, k: 'failSave' | 'failRead', v: number) => page.evaluate(([a, b]) => { (window as any)[a] = b; }, [k, v] as const);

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

test('a deleted Plan or goal takes the grootman\'s copy too; one that is left is said and can be deleted', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OPERATIONAL, 'needs the database');
  const origin = baseURL!, op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
  const grootCtx = await browser.newContext();
  try {
    const join = async (req: typeof page.request) => {
      const handle = 'H_' + randomBytes(4).toString('hex');
      const r = await req.post(origin + '/api/auth/signup', { headers: { origin }, data: { handle, passphrase: 'correct horse battery staple', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } });
      expect(r.ok()).toBeTruthy();
      return (await op.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [handle])).rows[0].id as string;
    };
    const me = await join(page.request), groot = await join(grootCtx.request);
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) VALUES ($1, $2, 'e2e')`, [me, groot]);
    const copies = async () => (await op.query(`SELECT count(*)::int AS n FROM operational.goal_shares WHERE member_id = $1`, [me])).rows[0].n as number;
    const share = async (title: string) => {
      const id = await startPlan(page, title);
      await page.goto(`/better-man/plans/cosign/choose?plan=${id}`);
      await page.locator('input[name="consented"]').check();
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page).toHaveURL(/cosign\/sent/);
      await page.goto(`/better-man/plans/${id}`);
    };
    const del = async () => {
      await page.getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(page.getByText('The copy your grootman has goes too.')).toBeVisible();
      await page.getByRole('button', { name: 'Yes, delete it' }).click();
    };

    await share('Call my father');
    expect(await copies()).toBe(1);
    await del();
    await expect(page).toHaveURL(/\/better-man\/plans$/);
    expect(await copies()).toBe(0);

    // the server can't be reached for the copy: said plainly, and he can finish it from My plans
    await share('Save R50');
    await page.route('**/api/cosign/*', (r) => r.fulfill({ status: 500, json: { ok: false } }));
    await del();
    await expect(page.getByText('your grootman may still have a copy', { exact: false })).toBeVisible();
    const again = page.getByRole('button', { name: 'Delete his copy of Save R50' });
    await again.click();
    await expect(page.getByText("That copy isn't deleted yet.", { exact: false })).toBeVisible();
    expect(await copies()).toBe(1);
    await page.unroute('**/api/cosign/*');
    await again.click();
    await expect(page.getByText('Your grootman no longer has that copy.')).toBeVisible();
    await expect(again).toHaveCount(0);
    expect(await copies()).toBe(0);

    // the same from Goals
    await share('Sunday lunch');
    await page.goto('/goals');
    await page.getByRole('button', { name: 'Delete the goal: Sunday lunch' }).click();
    await page.getByRole('button', { name: 'Yes, delete this goal', exact: true }).click();
    await expect(page.getByText('Goal deleted from this phone.')).toBeVisible();
    await expect.poll(copies).toBe(0);

    // another man can never take a copy back
    await share('Mine only');
    const sid = (await op.query(`SELECT id FROM operational.goal_shares WHERE member_id = $1`, [me])).rows[0].id;
    expect((await grootCtx.request.delete(`${origin}/api/cosign/${sid}`, { headers: { origin } })).status()).toBe(404);
    expect((await (await browser.newContext()).request.delete(`${origin}/api/cosign/${sid}`, { headers: { origin } })).status()).toBe(401);
    expect(await copies()).toBe(1);
  } finally { await grootCtx.close(); await op.end(); }
});

test('BM-30: no form for a Plan that is gone; every answer comes back; a saved entry is never called lost', async ({ page }) => {
  await breakable(page);
  await page.goto('/better-man/plans/999/journal');
  await expect(page.getByText("This Plan isn't on this phone.", { exact: false })).toBeVisible();
  await expect(page.locator('main form')).toBeHidden();

  const id = await startPlan(page, 'Walk every morning');
  await page.goto(`/better-man/plans/${id}/journal`);
  const words: Record<string, string> = { wish: 'w-1', outcome: 'o-2', obstacle: 'b-3', if: 'i-4', then: 't-5', did: 'd-6', happened: 'h-7', learned: 'l-8', next: 'n-9', gr: 'g-10' };
  for (const [k, v] of Object.entries(words)) await page.locator(`#gj-${k}`).fill(v);
  await set(page, 'failRead', 1);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved on this phone.')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.reload();
  for (const v of Object.values(words)) await expect(page.locator('.past')).toContainText(v);

  await page.locator('#gj-wish').fill('keep these words');
  await set(page, 'failSave', 1);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('alert')).toContainText('Your words are still in the boxes');
  await expect(page.locator('#gj-wish')).toHaveValue('keep these words');
});

test('BM-09: a step that did not save keeps his words in the form', async ({ page }) => {
  await breakable(page);
  await startPlan(page, 'Bed by ten');
  await page.getByRole('button', { name: 'Change the step' }).click();
  await page.getByLabel('I will…').fill('put the phone in the kitchen');
  await set(page, 'failSave', 1);
  await page.getByRole('button', { name: 'Save the step' }).click();
  await expect(page.getByText('That did not save. Your words are still here. Try again.')).toBeVisible();
  await expect(page.getByLabel('I will…')).toHaveValue('put the phone in the kitchen');
  await page.getByRole('button', { name: 'Save the step' }).click();
  await expect(page.getByText('I will put the phone in the kitchen.', { exact: false })).toBeVisible();
});

test('weekly look-back: half saved is said, and trying again never writes the first answer twice', async ({ page }) => {
  await breakable(page);
  await page.goto('/better-man/lookback');
  await expect(page.locator('main button[type="submit"]')).toBeEnabled();
  await page.locator('#lb-did').fill('fixed the gate');
  await page.locator('#lb-happened').fill('it closes now');
  await set(page, 'failSave', 2);
  await page.locator('main button[type="submit"]').click();
  await expect(page.getByText('Your first answer is in your journal. The second is not saved yet. Try again.')).toBeVisible();
  await expect(page.locator('#lb-happened')).toHaveValue('it closes now');
  await page.locator('main button[type="submit"]').click();
  await expect(page.locator('#lb-happened')).toHaveCount(0); // the form closes once both are kept
  const kept = await page.evaluate(() => new Promise<number>((ok, no) => {
    const o = indexedDB.open('mcsa-journal');
    o.onerror = () => no(o.error);
    o.onsuccess = () => { const q = o.result.transaction('entries').objectStore('entries').count(); q.onsuccess = () => ok(q.result); };
  }));
  expect(kept).toBe(2);
});

/** the phone's share sheet and clipboard, both refusing until told otherwise */
async function noShare(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.share = 'cancel'; w.copy = false;
    Object.defineProperty(navigator, 'share', { configurable: true, get: () => (w.share === 'none' ? undefined : async () => { if (w.share === 'cancel') throw new Error('closed'); }) });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText: async () => { if (!w.copy) throw new Error('refused'); } }) });
  });
}

test('a crew award and a post link: "shared" and "copied" only when it happened', async ({ page }) => {
  await noShare(page);
  await page.goto('/crews/crew-dads-gp/awards');
  const mine = page.getByRole('button', { name: /Share mine/ }).first();
  await expect(async () => { await mine.click(); await expect(page.getByText('Nothing was shared.').first()).toBeVisible({ timeout: 700 }); }).toPass({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: /Share card ready/ })).toHaveCount(0);
  await page.evaluate(() => { (window as any).share = 'none'; (window as any).copy = true; });
  await mine.click();
  await expect(page.getByText('Text copied. MCSA posted nothing.').first()).toBeVisible();

  await page.goto('/posts/demo-1');
  await expect(async () => {
    await page.locator('[data-action="n8.more"]').click({ timeout: 700 });
    await expect(page.locator('[data-screen-code="MJ-10"]')).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 10_000 });
  await page.locator('[data-screen-code="MJ-10"]').getByText('Copy link').click();
  await expect(page.getByText("Your phone didn't allow copying.", { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Link copied.')).toHaveCount(0);
});

test('two comments with the same words do not break the awards page', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/crews/crew-dads-gp/awards');
  const post = page.getByRole('button', { name: /^Post/ }).first();
  const box = page.locator('main input[type="text"], main input:not([type]), main textarea').first();
  await expect(box).toBeVisible();
  for (let i = 1; i <= 2; i++) {
    await expect(async () => { await box.fill('Respect bra'); await expect(post).toBeEnabled({ timeout: 300 }); }).toPass();
    await post.click();
    await expect(page.locator('main').getByText('Respect bra')).toHaveCount(i);
  }
  expect(errors).toEqual([]);
});

test('milestones: every one in the list opens, and says it is a sample', async ({ page }) => {
  await page.goto('/profile/milestones');
  const links = await page.locator('main a[href^="/milestones/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')!));
  expect(links.length).toBeGreaterThan(0);
  for (const href of links) {
    expect((await page.goto(href))?.status(), href).toBe(200);
    await expect(page.locator('main .demo-chip')).toBeVisible();
  }
});

test('HP-20: the first question he writes gets the honest "not connected", not "you already have one"', async ({ page }) => {
  await page.goto('/ask-expert');
  const send = page.getByRole('button', { name: 'Send question' });
  await expect(send).toBeEnabled();
  await page.getByLabel('Your question').fill('Is this normal at my age?');
  await send.click();
  await expect(page.getByText('Ask an expert is not connected yet. Nothing was sent', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Your question')).toHaveValue('Is this normal at my age?');
});

test('HP-28: no answer to a cancel is never called "nothing changed"; the list is asked again', async ({ page }) => {
  const id = '11111111-1111-4111-8111-111111111111';
  let now: string | null = 'confirmed';
  await page.route('**/api/bookings', (r) => {
    if (r.request().method() === 'POST') return r.abort();
    return now === null ? r.abort() : r.fulfill({ json: { ok: true, bookings: [{ id, expertHandle: 'Demo_Pro', mode: 'Text', day: 'Mon', time: '10:00', startsAt: null, status: now }] } });
  });
  const cancel = async (after: string | null) => {
    now = 'confirmed';
    await page.goto(`/bookings/change?id=${id}`);
    await page.getByRole('button', { name: 'Cancel session' }).first().click();
    await expect(page.getByRole('dialog').or(page.getByRole('alertdialog'))).toBeVisible();
    now = after;
    await page.getByRole('dialog').or(page.getByRole('alertdialog')).getByRole('button', { name: 'Cancel session' }).click();
  };
  const status = page.locator('main .status');
  await cancel('cancelled'); // it did reach the server; only the answer was lost
  await expect(status).toHaveText('Session cancelled. No penalty.');
  await cancel('confirmed');
  await expect(status).toContainText('it was still booked. Try again.');
  await cancel(null);
  await expect(status).toContainText("we don't know if it was cancelled");
});

test('what is planned, sample or unsigned says so', async ({ page }) => {
  for (const [url, words] of [
    ['/better-man/brothers-fund', "The fund doesn't exist yet."],
    ['/better-man/plans/done', "Reaching a goal isn't recorded yet."],
    ['/better-man/tools', 'No clinician has signed off the steps']
  ] as const) {
    await page.goto(url);
    await expect(page.locator('main').getByText(words, { exact: false }), url).toBeVisible();
  }
  await page.goto('/welcome/someone-else');
  await expect(page.getByRole('heading', { name: /How to talk to him/ })).toHaveCount(0);
  await expect(page.locator('main a[href="/help"]').first()).toBeVisible();
});
