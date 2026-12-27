import { test, expect, type Page } from '@playwright/test';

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

// F122: on this branch a deleted Plan or goal takes back every copy he shared (F12, F13: his grootman's and his crew backers'),
// and one that is left is finished from /cosign. Those words and that page are this branch's own, proved in
// tests/e2e/cosign-brother.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts and tests/tier1/grootman.test.ts.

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
// F122: three G70 tests are not here, because the pages they press are real on this branch, not samples:
//  - crew awards (F-series crew huddles): sharing and the words said are in tests/e2e/crew-huddles.spec.ts; a comment goes to the
//    crew chat, so there is no list on the page that two equal comments could break;
//  - milestones (F3): only the ones he reached, each with its card, in tests/e2e/progress.spec.ts and tests/unit/honest-pages.test.ts;
//  - the post link: the page says "Link copied" only after the copy worked, and what to do when the phone refuses
//    (src/routes/posts/[id]/+page.svelte copyLink). NOT covered by a browser test on this branch yet.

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
  const status = page.locator('main .said'); // F122: this branch's page says it in the line every booking page shares
  await cancel('cancelled'); // it did reach the server; only the answer was lost
  await expect(status).toHaveText('Session cancelled. No penalty.');
  await cancel('confirmed');
  await expect(status).toContainText('it was still booked. Try again.');
  await cancel(null);
  await expect(status).toContainText("we can't say if that was saved"); // this branch's words for "no answer at all"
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
  // L1105: shown now (operator's order, 27 Dec: build it, marked, until the clinician signs), and it says itself that it is a draft
  await expect(page.getByRole('heading', { name: 'How to talk to him' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Draft advice. A clinician has not checked it yet.');
  await expect(page.locator('main a[href="/help"]').first()).toBeVisible();
});
