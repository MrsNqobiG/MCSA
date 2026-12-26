import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** F14 — what he finished in a course is really kept on this phone, encrypted, sent nowhere, and he can undo it. */
test.use({ viewport: { width: 320, height: 640 } });
const COURSE = '/better-man/courses/fatherhood-steady';

test('finish lessons: ticked, kept after a reload, undone, shown again later, nothing sent, unreadable in storage', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`); });
  const clean = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id}`)).toEqual([]);
  };
  // opened too early, "finished" never says done
  await page.goto(`${COURSE}/finished`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not finished yet');
  // opening the end-of-lesson page ticks nothing by itself (Back after "Mark as not finished" must not undo it)
  await page.goto(`${COURSE}/complete?lesson=l1`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not finished yet');
  await page.goto(COURSE);
  await expect(page.getByText('✓ Finished')).toHaveCount(0);

  await page.goto(`${COURSE}/lesson/l1`);
  await page.getByRole('link', { name: 'Done with this lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Done. Sharp.' })).toBeVisible();
  // two quick taps: neither undoes the other
  await expect(page.getByRole('button', { name: 'A bit' })).toBeEnabled();
  await page.evaluate(() => { for (const b of document.querySelectorAll('button')) if (/^(A bit|Show me this again in a few days)$/.test(b.textContent!.trim())) b.click(); });
  await expect(page.getByRole('status')).toHaveText('It will be at the top of Courses in 3 days.');
  await clean();
  await page.reload();
  await expect(page.getByRole('button', { name: 'A bit' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Show me this again in a few days' })).toHaveAttribute('aria-pressed', 'true');

  await page.goto(COURSE);
  await expect(page.locator('main')).toContainText('You finished 1 of 2 lessons. Only this phone knows.');
  await clean();
  await page.getByRole('link', { name: 'Carry on: One small weekly ritual with your kids' }).click();
  await page.getByRole('link', { name: 'Done with this lesson' }).click();
  await expect(page.getByRole('button', { name: 'Yes', exact: true })).toBeEnabled();
  await page.getByRole('link', { name: 'Finish the course' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Course done.');

  await page.goto('/better-man/courses');
  await expect(page.locator('main')).toContainText('You finished this course.');
  await expect(page.getByText('You wanted to see these again')).toHaveCount(0); // not yet
  await clean();
  await page.clock.install({ time: Date.now() + 4 * 86_400_000 });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'You wanted to see these again' })).toBeVisible();
  await page.getByRole('link', { name: 'Listen before fixing', exact: true }).click();
  await page.getByRole('link', { name: 'Done with this lesson' }).click();
  await expect(page.getByRole('button', { name: 'Show me this again in a few days' })).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/better-man/courses');
  await expect(page.locator('main')).toContainText('You finished this course.');
  await expect(page.getByText('You wanted to see these again')).toHaveCount(0);

  await page.goto(COURSE);
  await page.getByRole('button', { name: 'Mark as not finished: Listen before fixing' }).click();
  await expect(page.getByRole('link', { name: 'Open lesson: Listen before fixing' })).toBeFocused();
  await page.reload();
  await expect(page.locator('main')).toContainText('You finished 1 of 2 lessons.');

  const raw = await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, no) => { const r = indexedDB.open('mcsa-courses'); r.onupgradeneeded = () => r.transaction?.abort(); /* never make an empty store ourselves (F81) */ r.onerror = () => no(new Error('the app has not made this store')); r.onsuccess = () => ok(r.result); });
    const rows: { ct: Uint8Array }[] = await new Promise((ok) => { const r = db.transaction('entries').objectStore('entries').getAll(); r.onsuccess = () => ok(r.result); });
    db.close();
    return { n: rows.length, text: rows.map((r) => new TextDecoder().decode(r.ct)).join() + JSON.stringify(localStorage) };
  });
  expect(raw.n).toBe(1);
  expect(raw.text).not.toContain('fatherhood');
  expect(sent).toEqual([]);
});

test('a browser that keeps nothing: the course still opens and says why nothing is ticked', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', { get: () => undefined }));
  await page.goto(COURSE);
  await expect(page.locator('main')).toContainText("finished lessons can't be marked");
  await page.goto(`${COURSE}/finished`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('That was the last lesson');
  await page.goto(`${COURSE}/lesson/l1`);
  await page.getByRole('link', { name: 'Done with this lesson' }).click();
  await expect(page.getByRole('alert')).toContainText("this lesson can't be ticked");
  await expect(page.getByRole('link', { name: /Next lesson/ })).toBeVisible();
});
