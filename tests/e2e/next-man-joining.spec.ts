import { test, expect, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { NUMBERS } from './lines';

/** F328: a page the browser kept whole (Back) while nobody was signed in. The next man must give his own consents, never pass on the first man's. */
test.use({ serviceWorkers: 'block' });
/** the browser's own "this page was kept whole", which none of the test browsers does by itself */
const keptWhole = (page: Page) => page.evaluate(() => { window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
const on = (page: Page) => page.locator('[role=checkbox], [role=switch]').evaluateAll((all) => all.map((b) => (b.getAttribute('aria-checked') === 'true' ? 1 : 0)).join(''));
const screen = (page: Page) => page.locator('.phone').getAttribute('data-screen');
async function tickAll(page: Page) {
  await page.goto('/?screen=popia'); const all = page.locator('[role=checkbox]'); await expect(all.first()).toBeEnabled(); for (const b of await all.all()) await b.click(); expect(await on(page)).toBe('111');
}
async function join(page: Page, handle: string) {
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  const sheet = page.locator('[data-host-screen="join"]'); await sheet.locator('input').first().fill(handle); await sheet.locator('input[type=password]').fill('correct horse battery'); return sheet;
}
const name = () => 'jn_' + randomBytes(5).toString('hex');

for (const signal of [true, false]) test(`the notice${signal ? '' : ', no signal'}: his three ticks are gone, and Continue does nothing until the next man ticks them`, async ({ page, context }) => {
  await tickAll(page); if (!signal) await context.setOffline(true); await keptWhole(page); await page.waitForTimeout(500);
  expect(await screen(page)).toBe('popia'); expect(await on(page)).toBe('000');
  await page.locator('[data-action="popiaContinue"]').click({ force: true }); await page.waitForTimeout(300); expect(await screen(page)).toBe('popia');
  await expect(page.locator('a[href^="/help"]').first()).toBeAttached();
});

test('the switches: back on the notice, and what the next man sends is his own', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  let sent: any = null; page.on('request', (r) => { if (r.url().endsWith('/api/auth/signup')) sent = r.postDataJSON(); });
  await tickAll(page); await page.locator('[data-action="popiaContinue"]').click(); const own = await on(page);
  await page.locator('[role=switch]').nth(0).click(); await page.locator('[role=switch]').nth(3).click(); expect(await on(page)).not.toBe(own);
  await keptWhole(page); await page.waitForTimeout(500); expect(await screen(page)).toBe('popia'); expect(await on(page)).toBe('000');
  for (const b of await page.locator('[role=checkbox]').all()) await b.click(); await page.locator('[data-action="popiaContinue"]').click(); expect(await on(page), 'the switches as the app sets them').toBe(own);
  await page.locator('[role=switch]').nth(1).click(); await page.locator('[data-action="goAvatar"]').click(); const sheet = page.locator('[data-host-screen="join"]');
  await sheet.locator('input').first().fill(name()); await sheet.locator('input[type=password]').fill('correct horse battery'); await sheet.locator('input[type=password]').press('Enter');
  await expect(page.locator('[data-host-screen="codes"]')).toBeVisible({ timeout: 15_000 });
  expect(sent.acks).toEqual([true, true, true]); expect(sent.consents.map(Number).join('')).toBe([...own].map((c, i) => (i === 1 ? 1 - +c : c)).join(''));
  if (!process.env.PG_URL_OWNER) return;
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const { rows } = await db.query(`SELECT DISTINCT ON (r.purpose) r.purpose, r.granted FROM operational.consent_records r JOIN operational.accounts a ON a.id = r.account_id WHERE a.handle = $1 ORDER BY r.purpose, r.id DESC`, [sent.handle]); await db.end();
  const kept = Object.fromEntries(rows.map((r) => [r.purpose, r.granted])); console.log(`KEPT ${JSON.stringify(kept)}`);
  // on record: his three acknowledgements, and of the four switches only the one he left on (the first); he turned the second off himself
  expect(Object.values(kept).filter(Boolean)).toHaveLength(3 + [...own].filter((c, i) => i !== 1 && c === '1').length); expect(rows).toHaveLength(7);
});

test('the join sheet: what the first man was joining with is gone, his handle and passphrase too', async ({ page }) => {
  await tickAll(page); const his = name(); await join(page, his); await keptWhole(page); await page.waitForTimeout(500);
  await expect(page.locator('[data-host-screen="join"]')).toHaveCount(0); expect(await screen(page)).toBe('popia'); expect(await on(page)).toBe('000');
  for (const b of await page.locator('[role=checkbox]').all()) await b.click(); await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  const sheet = page.locator('[data-host-screen="join"]'); expect(await sheet.locator('input').first().inputValue()).toBe(''); expect(await sheet.locator('input[type=password]').inputValue()).toBe('');
});

for (const signal of [true, false]) test(`a man who has just joined keeps his recovery codes when the page is brought back${signal ? '' : ', no signal'}`, async ({ page, context }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await tickAll(page); const sheet = await join(page, name()); await sheet.locator('input[type=password]').press('Enter'); const codes = page.locator('[data-host-screen="codes"]');
  await expect(codes).toBeVisible({ timeout: 15_000 }); const was = await codes.locator('li').allInnerTexts(); if (!signal) await context.setOffline(true); await keptWhole(page); await page.waitForTimeout(800);
  await expect(codes).toBeVisible(); expect(await codes.locator('li').allInnerTexts()).toEqual(was);
});

test('any other page of the app stays where it is', async ({ page }) => {
  await page.goto('/?screen=learn'); await page.waitForTimeout(800); const was = await screen(page); await keptWhole(page); await page.waitForTimeout(500); expect(await screen(page)).toBe(was);
});

test('HELP comes first: the numbers stay up, and joining is empty when he leaves HELP', async ({ page }) => {
  await tickAll(page); await page.locator('[data-action="popiaContinue"]').click(); expect(await screen(page)).toBe('consent');
  await page.getByRole('button', { name: 'Help — talk to someone now' }).click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); expect(await screen(page)).toBe('help');
  const at = await page.locator(NUMBERS).first().boundingBox(); await keptWhole(page); await page.waitForTimeout(500);
  expect(await screen(page)).toBe('help'); expect(await page.locator(NUMBERS).first().boundingBox()).toEqual(at);
  await page.locator('[data-action="back"]').first().click(); await page.waitForTimeout(500); expect(await screen(page)).toBe('popia'); expect(await on(page)).toBe('000');
});

test('a request that waits is not touched: the same one, once, and HELP stays', async ({ page, context }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await tickAll(page); const sheet = await join(page, name()); await sheet.locator('input[type=password]').press('Enter'); await expect(page.locator('[data-host-screen="codes"]')).toBeVisible({ timeout: 15_000 });
  await context.route('**/api/me', (r) => r.abort()); const refs: string[] = []; await context.route('**/api/crisis/tickets', (r) => { if (r.request().method() === 'POST') refs.push(r.request().postDataJSON().clientRef); return r.abort(); });
  const opened = await context.newPage(); await opened.goto('/?screen=crisis'); await opened.locator('[data-action="crisisNotSafe"]').click(); await opened.locator('[data-action="askNowYes"]').click(); await expect.poll(() => refs.length).toBeGreaterThan(0); await opened.waitForTimeout(1500);
  const said = () => opened.locator('.phone').innerText(), was = await said(); await keptWhole(opened); await opened.waitForTimeout(500); expect(await said(), 'not a word on HELP changes').toBe(was); await opened.waitForTimeout(6000);
  expect(await screen(opened)).toBe('help'); await expect(opened.locator(NUMBERS).first()).toBeVisible();
  expect(new Set(refs).size, 'one request, the same one').toBe(1);
});

for (const how of ['goes through', 'fails']) test(`an account that is being made when the page comes back: ${how}`, async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  let go = () => {}, posts = 0; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signup', async (r) => { posts++; await held; await (how === 'fails' ? r.abort() : r.continue()); });
  await tickAll(page); const sheet = await join(page, name()); await sheet.locator('input[type=password]').press('Enter'); await expect.poll(() => posts).toBe(1);
  await keptWhole(page); await page.waitForTimeout(500); await expect(sheet, 'nothing is taken from under it').toBeVisible(); go();
  if (how === 'fails') { await expect(sheet).toHaveCount(0); expect(await screen(page)).toBe('popia'); expect(await on(page)).toBe('000'); }
  else await expect(page.locator('[data-host-screen="codes"]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1000); expect(posts, 'one account').toBe(1);
});
