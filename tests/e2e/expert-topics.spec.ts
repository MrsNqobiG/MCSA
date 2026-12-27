import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F344 (N49): a professional ticks what he can help with; a man finds him by it, and what the man picks never leaves his phone. */
const EXPERTS = '[data-screen-label="A22 Find an expert"]';
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test.use({ viewport: { width: 320, height: 640 }, contextOptions: { reducedMotion: 'reduce' } });

test('he ticks six and keeps them on the screen, saves five, and a man sees them on his card and page', async ({ browser, baseURL }) => {
  test.setTimeout(120_000); const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const, baseURL: baseURL! }, ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), handle = await signInAsSyntheticExpert(e); test.skip(!handle, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await e.goto('/expert/profile'); const tick = (t: string) => e.getByRole('checkbox', { name: t, exact: true }), six = ['Stress and worry', 'Anger', 'Sleep', 'Grief and loss', 'Trauma', "Men's health and sex"];
    for (const t of six) { await expect(tick(t)).not.toBeChecked(); await tick(t).check(); }
    await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('alert')).toContainText('Tick at most 5'); for (const t of six) await expect(tick(t)).toBeChecked();
    await tick('Trauma').uncheck(); await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('status')).toContainText('Saved.'); await expect(e.locator('[data-topics]')).toContainText('Stress and worry, Anger, Sleep, Grief and loss'); await clean(e);
    const m = await mc.newPage(); await m.goto('/?screen=experts'); const card = m.locator(EXPERTS + ' [data-action="ex.open"]').filter({ hasText: String(handle) });
    await expect(card).toContainText('Can help with: Stress and worry, Anger, Sleep'); await m.locator('[data-host="topic"]').selectOption('Trauma'); await expect(card).toHaveCount(0); await m.locator('[data-host="topic"]').selectOption('Anger'); await card.click();
    await expect(m.locator('[data-screen-label="A23 Expert profile"] [data-host="topics"]')).toContainText('Grief and loss'); await clean(m);
    await m.locator('[data-action="back"]').first().click(); await expect(m.locator('[data-host="topic"]')).toHaveValue('Anger');
  } finally { await ec.close(); await mc.close(); }
});

const made = [['pro_a', ['English'], ['Sleep']], ['pro_b', ['isiZulu'], ['Sleep', 'Anger']], ['pro_c', ['English'], []]].map(([handle, languages, topics]) => ({ handle, profession: 'Counsellor', languages, topics, verified: true }));
test('what he picks is in no request, no address, and nowhere on the phone', async ({ page }) => {
  await page.route('**/api/experts', (r) => r.fulfill({ json: { ok: true, experts: made } }));
  await page.goto('/?screen=experts'); const pick = page.locator('[data-host="topic"]'), cards = page.locator(EXPERTS + ' [data-action="ex.open"]'); await expect(cards).toHaveCount(3); await page.waitForLoadState('networkidle');
  const sent: string[] = [], at = page.url(); page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''} ${JSON.stringify(r.headers())}`));
  await pick.selectOption('Sleep'); await expect(cards).toHaveCount(2); await cards.first().click(); await page.locator('[data-action="back"]').first().click(); await expect(pick).toHaveValue('Sleep');
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); }); await page.waitForTimeout(1500); // anything that waits until he leaves
  for (const s of sent) expect(decodeURIComponent(s.replace(/%(?![0-9a-f]{2})/gi, '%25'))).not.toContain('Sleep'); expect(page.url().replace(/[?#].*/, '')).toBe(at.replace(/[?#].*/, '')); expect(page.url()).not.toContain('Sleep');
  const kept = await page.evaluate(async () => {
    const out = [JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage }), document.cookie, JSON.stringify(history.state)];
    for (const d of (await indexedDB.databases?.()) ?? []) { const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(d.name!); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      for (const n of db.objectStoreNames) out.push(JSON.stringify(await new Promise((ok) => { const r = db.transaction(n).objectStore(n).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok('unread'); }))); db.close(); }
    return out.join('\n');
  });
  expect(kept).not.toContain('Sleep'); await page.reload(); await expect(pick).toHaveValue('');
});
test('nobody fits: it says so and offers everyone, and help stays on the page', async ({ page }) => {
  await page.route('**/api/experts', (r) => r.fulfill({ json: { ok: true, experts: made } })); await page.goto('/?screen=experts');
  const cards = page.locator(EXPERTS + ' [data-action="ex.open"]'), nobody = page.locator('[data-host="nobody"]'); await page.locator('[data-host="topic"]').selectOption('Trauma');
  await expect(nobody).toContainText('Nobody here ticked that yet.'); await expect(cards).toHaveCount(0); await clean(page); await expect(page.locator('[data-host="topic-note"] a[href="/help"]')).toBeVisible();
  await nobody.getByRole('button', { name: 'Show everyone' }).click(); await expect(cards).toHaveCount(3); await expect(page.locator('[data-host="topic"]')).toHaveValue('');
});
