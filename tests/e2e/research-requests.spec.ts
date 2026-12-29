import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsSyntheticAdmin, submitForm } from './targets';
import { letters } from './made-up';
import { LETTER } from '../helpers/made-up-letter';

/** F271 (N76) — a researcher sends code through his link; one admin checks the table, another releases it; he reads only the checked table. 320 px. */
const clean = async (page: Page) => {
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), page.url()).toEqual([]);
};
test('code goes in through a link, and only a table two admins agreed on comes back', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); await page.setViewportSize({ width: 320, height: 640 });
  const VP = { ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL, viewport: { width: 320, height: 640 } }, bc = await browser.newContext(VP), rc = await browser.newContext(VP), title = `Synthetic request study ${letters()}`;
  try {
    const a = await signInAsSyntheticAdmin(page); test.skip(!a, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); const other = await bc.newPage(); expect(await signInAsSyntheticAdmin(other)).toBeTruthy();
    await page.goto('/admin/studies'); await page.getByLabel('Name men will see').fill(title); await page.getByRole('radio', { name: 'Questions over some time' }).check(); await page.getByRole('button', { name: 'Start the draft' }).click();
    for (const [l, t] of [['The study in plain words', 'We ask men how they sleep.'], ['What would be collected', 'Three questions.'], ['The ethics committee that approved it', 'Synthetic ethics committee'], ['Its reference', 'SYNTHETIC-1']]) await page.getByLabel(l).fill(t); await page.getByRole('button', { name: 'Save the draft' }).click(); await expect(page.getByRole('status')).toContainText('Saved.');
    const at = page.url().split('?')[0]; await page.getByLabel(/^PDF, JPG or PNG/).setInputFiles({ name: 'letter.pdf', mimeType: 'application/pdf', buffer: LETTER }); await submitForm(page, page.getByRole('button', { name: 'Save the letter' })); await expect(page.getByRole('status')).toContainText('The letter is saved.'); await other.goto(at); await Promise.all([other.waitForEvent('download'), other.getByRole('link', { name: 'Open the ethics letter' }).click()]); await other.getByLabel('How did you check the ethics approval?').fill('I read the letter.'); await other.getByRole('button', { name: 'Open it to men' }).click(); await expect(other.getByRole('status')).toContainText('It is open.');
    await page.goto(at); await page.getByLabel('Which team is it for?').fill('Synthetic university'); await page.getByRole('button', { name: 'Make a link' }).click(); const link = (await page.locator('[data-link]').innerText()).trim(); await clean(page);

    const he = await rc.newPage(); await he.goto('/studies/request/not-a-link'); await expect(he.locator('main')).toContainText('We do not know this link.'); await clean(he);
    await he.goto(new URL(link).pathname); await clean(he); await he.getByLabel('What do you want to find out?').fill('Do groups sleep differently?'); await he.getByLabel('Your code').fill('<b>count</b> by province'); await he.getByRole('button', { name: 'Send the code' }).click(); await expect(he.getByRole('status')).toContainText('Your code is in.'); await clean(he);

    // F376 (RS-01): his question is in the log of every question, and leads to it
    await page.goto('/admin/research'); const q = page.locator('li[data-request]', { hasText: title }); await expect(q).toContainText('Do groups sleep differently?'); await expect(q).toContainText('Submitted.'); await clean(page);
    await q.getByRole('link', { name: 'Synthetic university' }).click(); await page.locator('summary').click(); await expect(page.locator('pre')).toHaveText('<b>count</b> by province'); await clean(page); await page.getByRole('button', { name: 'Mark it as running' }).click();
    await page.getByLabel('How the numbers were made').fill('Counted made-up men.'); await page.getByLabel(/^The table/).fill('Total, 108'); await page.getByRole('button', { name: 'Check the table' }).click(); await expect(page.getByRole('alert')).toContainText('Leave out totals.'); await expect(page.getByLabel('How the numbers were made')).toHaveValue('Counted made-up men.');
    await page.getByLabel(/^The table/).fill('Yes, 1200\nNo, 12'); await page.getByRole('button', { name: 'Check the table' }).click(); await expect(page.getByRole('alert')).toContainText('Nearly all the men are in one group'); // F449
    await page.getByLabel(/^The table/).fill('North, 7\nSouth, 1043\nEast, 1058'); await clean(page);
    // no signal: nothing goes, and what was typed stays. The form has a field called "method", which hid the form's own from plain-forms.js
    await page.context().route('**/api/health', (r) => r.abort()); await page.getByRole('button', { name: 'Check the table' }).click(); await expect(page.locator('[data-no-answer]')).toContainText('Nothing was sent.'); await expect(page.getByLabel(/^The table/)).toHaveValue(/East, 1058/); await page.context().unroute('**/api/health');
    await page.getByRole('button', { name: 'Check the table' }).click(); await expect(page.locator('main')).toContainText('so a different admin must release it'); await expect(page.getByRole('button', { name: 'Release it', exact: true })).toHaveCount(0); await clean(page); expect(await page.content()).not.toContain('1043');
    await he.reload(); await expect(he.locator('main')).toContainText('Two admins must agree before you see the result.'); await expect(he.locator('table')).toHaveCount(0);
    await other.goto(page.url().split('?')[0]); await other.getByRole('button', { name: 'Release it', exact: true }).click(); await expect(other.getByRole('status')).toContainText('It is released.');
    await he.goto(new URL(link).pathname); await expect(he.getByRole('row', { name: 'East' })).toContainText('About 1060'); for (const g of ['North', 'South']) await expect(he.getByRole('row', { name: g })).toContainText('Hidden, small group'); await expect(he.locator('main')).toContainText('2 of 3 groups are hidden.'); await clean(he);
  } finally { await Promise.all([bc.close(), rc.close()]); }
});
