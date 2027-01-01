import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { BASE } from './base';
import { letters } from './made-up';

/**
 * F520 — the phone is slow to keep his words, and he changes them meanwhile. When the older write lands, his newest words must still be
 * kept, and the page may not say they are before they are. The older write is held here until he has changed them.
 */
const hold = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { holdNext: boolean; held: boolean; letGo: () => void }, real = crypto.subtle.encrypt.bind(crypto.subtle);
  w.holdNext = w.held = false;
  crypto.subtle.encrypt = async (...a: Parameters<typeof real>) => { if (w.holdNext) { w.holdNext = false; w.held = true; await new Promise<void>((ok) => { w.letGo = ok; }); } return real(...a); };
});
const say = (page: Page, sel: string, words: string) => page.evaluate(([s, t]) => { const b = document.querySelector(s) as HTMLTextAreaElement; b.value = t; b.dispatchEvent(new InputEvent('input', { bubbles: true })); }, [sel, words]);
/** the older words are on their way to the phone and held; he writes newer ones; the older land; then the page says it is all kept */
async function late(page: Page, box: string, kept: string) {
  await page.evaluate(() => { (window as unknown as { holdNext: boolean }).holdNext = true; });
  await say(page, box, 'Older words.'); await page.waitForFunction(() => (window as unknown as { held: boolean }).held);
  await say(page, box, 'My newest words.'); await page.evaluate(() => (window as unknown as { letGo: () => void }).letGo());
  await page.waitForTimeout(100); // the older write has landed, his newest has not been sent to the phone yet
  await expect(page.locator(kept)).toHaveCount(1); await page.reload();
}

test('the journal: his newest words are the ones that come back', async ({ page }) => {
  await hold(page); await page.goto('/journal'); await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeEnabled();
  await late(page, '#entry', 'main[data-draft="kept"]');
  await expect(page.locator('#journal-status')).toHaveText('Your unsaved words are still here.'); await expect(page.locator('#entry')).toHaveValue('My newest words.');
});

test('a long form: his newest words are the ones that come back', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), h = 'ld_' + letters(), name = 'Zz late ' + letters();
  try {
    expect((await page.request.post(BASE + '/api/auth/signup', { data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).ok()).toBe(true);
    await db.query(`INSERT INTO operational.partners (name, kind, offer, cost, province, languages, status, account_id, agreed_at, trained_at) SELECT $1, 'fitness', 'We walk.', 'Free', 'Gauteng', '{English}', 'draft', id, now(), now() FROM operational.accounts WHERE handle = $2`, [name, h]);
    await hold(page); await page.goto('/partner/listing'); await expect(page.locator('main [data-kept="kept"]')).toHaveCount(1);
    await late(page, 'main [name="offer"]', 'main [data-kept="kept"]');
    await expect(page.locator('main')).toContainText('Your unfinished words were still on this phone.'); await expect(page.locator('main [name="offer"]')).toHaveValue('My newest words.');
  } finally { await db.query('DELETE FROM operational.partners WHERE name = $1', [name]); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [h]); await db.end(); }
});
