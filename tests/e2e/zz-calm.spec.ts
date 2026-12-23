import { test, type Page } from '@playwright/test';
const look = (page: Page) => page.evaluate(() => {
  const h = document.documentElement, el = document.querySelector('.phone .lk')!, c = getComputedStyle(el);
  const rule = 'html:not([data-mode="saver"]):not([data-access-calm]) .phone .lk:not(:has([data-plain]))';
  return `mode=${h.getAttribute('data-mode')} calm=${h.hasAttribute('data-access-calm')} matches=${el.matches(rule)} prop=${c.transitionProperty} dur=${c.transitionDuration}`;
});
const later = (page: Page) => page.waitForTimeout(700);
const calm = (on: boolean) => (on ? document.documentElement.setAttribute('data-access-calm', '') : document.documentElement.removeAttribute('data-access-calm'));
const say = (n: string, t: string) => console.log(`PROBE ${n}: ${t}`);
for (let i = 0; i < 3; i++) test(`calm ${i}`, async ({ page }) => {
  await page.goto('/?screen=rooms');
  say('0 start', await look(page));
  await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'saver'));
  say('1 saver', await look(page));
  await page.evaluate(() => { document.documentElement.removeAttribute('data-mode'); document.documentElement.setAttribute('data-access-calm', ''); });
  say('2 calm at once (as the test)', await look(page)); await later(page); say('2 calm +700ms', await look(page));
  await page.reload(); await later(page);
  await page.evaluate(calm, true); say('3 calm only, from default', await look(page)); await later(page); say('3 +700ms', await look(page));
  await page.reload(); await later(page);
  await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'saver')); await look(page); await later(page);
  await page.evaluate(() => { document.documentElement.setAttribute('data-access-calm', ''); document.documentElement.removeAttribute('data-mode'); });
  say('4 calm set first, then saver off', await look(page));
});
test('through the real setting', async ({ page }) => {
  await page.goto('/access'); await later(page);
  await page.getByText('Calm screen', { exact: false }).first().click(); await later(page);
  say('5 /access html', await page.evaluate(() => document.documentElement.outerHTML.slice(0, 200).replace(/\n/g, ' ')));
  await page.goto('/?screen=rooms'); say('5 rooms after the real setting', await look(page)); await later(page); say('5 +700ms', await look(page));
});
