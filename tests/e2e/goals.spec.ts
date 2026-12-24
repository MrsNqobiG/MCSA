import { test, expect, type Page } from '@playwright/test';
import { pressInView } from './targets';

/**
 * L431 — Better Man → My goals (N91/N92; Brotherhood Growth spec §3): set a goal with an if-then step, Done / Not today,
 * days you showed up, change the step, pause, delete; encrypted on the phone; nothing sent; wiped with the phone's
 * log-out marker like the journal.
 */
function writes(page: Page) {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || /phone-free|supper/i.test(decodeURIComponent(r.url()))) sent.push(`${r.method()} ${r.url()}`); });
  return sent;
}

async function setGoal(page: Page) {
  await pressInView(page.getByRole('button', { name: 'Set a goal' }));
  await page.getByLabel('Fatherhood & relationships').check();
  await pressInView(page.getByRole('button', { name: '15 minutes of phone-free time with my child' }));
  await expect(page.getByLabel('Your goal, in your own words')).toHaveValue('15 minutes of phone-free time with my child');
  await page.getByLabel('When (a time or a place)').fill('after supper');
  await page.getByLabel('I will (one tiny step)').fill('put my phone in the kitchen');
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await expect(page.getByRole('status')).toHaveText('Goal saved on this phone.');
}

test('help first; empty state; set a goal with an if-then step; it survives a reload; nothing sent', async ({ page }) => {
  const sent = writes(page);
  await page.goto('/goals');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await expect(page.getByText(/No goals yet/)).toBeVisible();
  await setGoal(page);
  await expect(page.getByText('When after supper, I will put my phone in the kitchen.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '15 minutes of phone-free time with my child' })).toBeVisible();
  expect(sent).toEqual([]);
});

test('a missing step is refused with a plain line, and nothing is saved', async ({ page }) => {
  await page.goto('/goals');
  await pressInView(page.getByRole('button', { name: 'Set a goal' }));
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk more');
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await expect(page.locator('#goal-error')).toHaveText(/Say when/);
  await expect(page.locator('#goal-error')).toBeFocused();
  await page.reload();
  await expect(page.getByText(/No goals yet/)).toBeVisible();
});

test('Done today counts a day; Not today loses nothing; the answer can change the same day', async ({ page }) => {
  await page.goto('/goals');
  await setGoal(page);
  await pressInView(page.getByRole('button', { name: 'Done today' }));
  await expect(page.getByText('Today: done.')).toBeVisible();
  await expect(page.getByText(/1\s*day you showed up/)).toBeVisible();
  await pressInView(page.getByRole('button', { name: 'Not today' }));
  await expect(page.getByRole('status')).toHaveText(/nothing is lost/);
  await expect(page.getByText('Today: not today.')).toBeVisible();
  await expect(page.getByText(/0\s*days you showed up/)).toBeVisible();
  await expect(page.getByText(/fail|streak/i)).toHaveCount(0);
});

test('change the step keeps the goal; pause hides the day buttons; pick it up again; delete asks first', async ({ page }) => {
  await page.goto('/goals');
  await setGoal(page);
  await pressInView(page.getByRole('button', { name: 'Change the step' }));
  await expect(page.locator('input[id^="edit-when-"]')).toBeFocused();
  await page.locator('input[id^="edit-will-"]').fill('read with him');
  await pressInView(page.getByRole('button', { name: 'Save the new step' }));
  await expect(page.getByText('When after supper, I will read with him.')).toBeVisible();
  await pressInView(page.getByRole('button', { name: 'Pause this goal' }));
  await expect(page.getByRole('button', { name: 'Done today' })).toHaveCount(0);
  await expect(page.getByText(/paused/).first()).toBeVisible();
  await pressInView(page.getByRole('button', { name: 'Pick it up again' }));
  await expect(page.getByRole('button', { name: 'Done today' })).toBeVisible();
  await pressInView(page.getByRole('button', { name: /Delete the goal/ }));
  await expect(page.locator('#confirm-q')).toBeFocused();
  await pressInView(page.getByRole('button', { name: 'Yes, delete this goal' }));
  await expect(page.getByText(/No goals yet/)).toBeVisible();
});

test('stored encrypted; gone after the phone\'s log-out wipe', async ({ page }) => {
  await page.goto('/goals');
  await setGoal(page);
  const plain = await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open('mcsa-goals'); r.onupgradeneeded = () => r.transaction?.abort(); /* never make an empty store ourselves (F81) */ r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const rows: unknown[] = await new Promise((res) => { const q = db.transaction('entries').objectStore('entries').getAll(); q.onsuccess = () => res(q.result); });
    db.close();
    const asText = (v: unknown): string => v instanceof Uint8Array ? Array.from(v, (b) => String.fromCharCode(b)).join('') : typeof v === 'object' && v ? Object.values(v).map(asText).join('|') : String(v);
    return rows.map(asText).join('||');
  });
  expect(plain).not.toContain('phone-free');
  expect(plain).not.toContain('supper');
  await page.evaluate(() => localStorage.clear()); // what MockupApp's wipeDevice does at log-out
  await page.reload();
  await expect(page.getByText(/No goals yet/)).toBeVisible();
});

test('after a log-out wipe, opening the journal first does not hide the old goals from the wipe (one marker, two stores)', async ({ page }) => {
  await page.goto('/goals');
  await setGoal(page);
  await page.evaluate(() => localStorage.clear()); // log-out
  await page.goto('/journal'); // the journal makes the new marker first
  await expect(page.getByText(/Nothing written yet/)).toBeVisible();
  await page.goto('/goals');
  await expect(page.getByText(/No goals yet/)).toBeVisible();
});

test('a change made in another tab is kept: a stale page adds to the goal as stored, never overwrites it', async ({ context }) => {
  const a = await context.newPage();
  await a.goto('/goals');
  await setGoal(a);
  const b = await context.newPage();
  await b.goto('/goals');
  await pressInView(b.getByRole('button', { name: 'Change the step' }));
  await b.locator('input[id^="edit-will-"]').fill('read with him');
  await pressInView(b.getByRole('button', { name: 'Save the new step' }));
  await expect(b.getByText('When after supper, I will read with him.')).toBeVisible();
  await pressInView(a.getByRole('button', { name: 'Done today' })); // tab A still shows the old step
  await expect(a.getByText('When after supper, I will read with him.')).toBeVisible();
  await expect(a.getByText('Today: done.')).toBeVisible();
});

test('a browser that never answers when the store is opened: asked once more, then the page says so instead of waiting for ever', async ({ page }) => { // F18: goals, better-man on WebKit and Firefox in CI
  // F116: a look no longer opens a store the browser says is not there, so the never-answering open is only met where a store
  // exists, as on the phones this was seen on (he had goals). An empty one is put there first, before the stand-in below.
  await page.goto('/help');
  await page.evaluate(() => new Promise<void>((done, fail) => { const r = indexedDB.open('mcsa-goals', 1); r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); }; r.onsuccess = () => { r.result.close(); done(); }; r.onerror = () => fail(r.error); }));
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open; // on the prototype: WebKit can make a new indexedDB object, and a stand-in on the old one is lost
    let silent = 1;
    const never = () => (window as unknown as { neverAnswers?: boolean }).neverAnswers;
    IDBFactory.prototype.open = function (...a: Parameters<typeof open>) { return a[0] === 'mcsa-goals' && (never() || silent-- > 0) ? ({} as IDBOpenDBRequest) : open.apply(this, a); };
  });
  await page.goto('/goals');
  await expect(page.getByText(/No goals yet/)).toBeVisible({ timeout: 10_000 });
  await page.addInitScript(() => { (window as unknown as { neverAnswers?: boolean }).neverAnswers = true; }); // not through storage: Safari may lose it on a quick reload
  await page.reload();
  await expect(page.getByText(/won't let the app keep anything on the phone/)).toBeVisible({ timeout: 10_000 });
});
