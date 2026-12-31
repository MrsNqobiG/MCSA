import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters } from './made-up';
import { settled, signInAsSyntheticExpert } from './targets';

/** F503 (PR-36, N120, CP-04, N123): what he fills in on a long form is on his phone until MCSA has it, comes back when he opens it again, and is forgotten once it is saved. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const NEEDS = 'NO DATABASE — this test DID NOT RUN';
const kept = (page: Page) => expect(page.locator('main [data-kept="kept"]')).toHaveCount(1);
const box = (page: Page, name: string) => page.locator(`main [name="${name}"]`).first();
const noPost = (page: Page) => page.route((u) => u.origin === BASE, (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
const clean = async (page: Page) => {
  await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
};
const back = 'Your unfinished words were still on this phone.', other = 'There are other words of yours on this phone';

test('PR-36, N120: a lesson he is writing outlives a lost signal and a closed page; older words are offered, never put back by themselves', async ({ page }) => {
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), h = await signInAsSyntheticExpert(page); test.skip(!h, NEEDS); const main = page.locator('main'), name = 'Zz lesson ' + letters();
  const row = async () => (await db.query('SELECT l.body, l.version FROM operational.pro_lessons l JOIN operational.accounts a ON a.id = l.author_id WHERE a.handle = $1', [h])).rows;
  try {
    await page.goto('/expert/lessons'); await kept(page); await noPost(page); await box(page, 'title').fill(name); await main.getByRole('button', { name: 'Start a lesson' }).click();
    await expect(main.getByRole('alert')).toContainText("didn't answer"); await expect(box(page, 'title')).toHaveValue(name); await kept(page); await clean(page); expect(await row()).toEqual([]);
    await page.unrouteAll(); await page.goto('/expert/lessons'); await expect(main).toContainText(back); await expect(box(page, 'title')).toHaveValue(name); await main.getByRole('button', { name: 'Start a lesson' }).click(); await page.waitForURL(/\/expert\/lessons\/[0-9a-f-]{36}$/); const lesson = page.url();
    await page.goto('/expert/lessons'); await kept(page); await expect(box(page, 'title')).toHaveValue(''); await expect(main).not.toContainText(back);

    await page.goto(lesson); await kept(page); await noPost(page); await box(page, 'body').fill('Line one.\n\nLine two.'); await main.locator('[name="goal"]').nth(1).fill('Walk twice'); await main.getByRole('checkbox', { name: /^Sensitive/ }).check(); await main.getByRole('checkbox', { name: /^I wrote this/ }).check(); await kept(page);
    await main.getByRole('button', { name: 'Save the draft' }).click(); await expect(main.getByRole('alert')).toContainText("didn't answer"); await expect(box(page, 'body')).toHaveValue('Line one.\n\nLine two.');
    await page.goto('/expert/lessons'); await page.goto(lesson); await expect(main).toContainText(back); await expect(box(page, 'body')).toHaveValue('Line one.\n\nLine two.'); await expect(main.locator('[name="goal"]').nth(1)).toHaveValue('Walk twice'); await expect(main.getByRole('checkbox', { name: /^Sensitive/ })).toBeChecked();
    await expect(main.getByRole('checkbox', { name: /^I wrote this/ })).not.toBeChecked(); await clean(page); expect((await row())[0].body).toBe(''); // he signs with his own hand each time
    await page.unrouteAll(); await main.getByRole('button', { name: 'Save the draft' }).click(); await expect(main).toContainText('Saved. Only you see it.'); expect((await row())[0].body).toContain('Line two.');
    await page.goto(lesson); await kept(page); await expect(main).not.toContainText(back); await expect(main).not.toContainText(other);

    // changed on his other phone meanwhile: the words here are offered, and what is at MCSA is what he sees
    await noPost(page); await box(page, 'body').fill('Typed on the taxi.'); await kept(page); await db.query(`UPDATE operational.pro_lessons SET body = 'From his other phone.', version = version + 1 WHERE title = $1`, [name]);
    await page.goto('/expert/lessons'); await page.goto(lesson); await expect(main).toContainText(other); await expect(box(page, 'body')).toHaveValue('From his other phone.'); await clean(page);
    await main.getByRole('button', { name: 'Put them in the form' }).click(); await expect(box(page, 'body')).toHaveValue('Typed on the taxi.'); await kept(page);
    // saved, but the answer was lost: the next visit finds nothing left to put back
    await page.unrouteAll(); await page.route((u) => u.origin === BASE && u.pathname.startsWith('/expert/lessons/'), async (r) => { if (r.request().method() !== 'POST') return r.continue(); await r.fetch({ maxRedirects: 0 }); await r.abort(); });
    await main.getByRole('button', { name: 'Save the draft' }).click(); await expect(main.getByRole('alert')).toContainText("didn't answer"); expect((await row())[0].body).toBe('Typed on the taxi.');
    await page.unrouteAll(); await page.goto(lesson); await kept(page); await expect(box(page, 'body')).toHaveValue('Typed on the taxi.'); await expect(main).not.toContainText(back); await expect(main).not.toContainText(other);
    // deleted for good: nothing of it stays here
    await box(page, 'body').fill('Never mind.'); await kept(page); await main.getByRole('checkbox', { name: /^Yes, delete/ }).check(); await main.getByRole('button', { name: 'Delete this lesson' }).click(); await expect(main).toContainText('The lesson is deleted.');
    expect(await page.evaluate(async () => { let n = 0; for (const { name } of await indexedDB.databases()) if (name?.startsWith('mcsa-drafts')) { const d = await new Promise<IDBDatabase>((ok) => { const q = indexedDB.open(name); q.onsuccess = () => ok(q.result); }); if (d.objectStoreNames.contains('entries')) n += await new Promise<number>((ok) => { const q = d.transaction('entries').objectStore('entries').count(); q.onsuccess = () => ok(q.result); }); d.close(); } return n; })).toBe(0);
  } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [h]); await db.end(); }
});

test('N123, CP-04: a partner\'s listing and lesson come back the same way', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), h = 'kf_' + letters(), name = 'Zz walkers ' + letters(), main = page.locator('main');
  try {
    expect((await page.request.post(BASE + '/api/auth/signup', { data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).ok()).toBeTruthy();
    await db.query(`INSERT INTO operational.partners (name, kind, offer, cost, province, languages, status, account_id, agreed_at, trained_at) SELECT $1, 'fitness', 'We walk.', 'Free', 'Gauteng', '{English}', 'draft', id, now(), now() FROM operational.accounts WHERE handle = $2`, [name, h]);
    await page.goto('/partner/listing'); await kept(page); await noPost(page); await main.getByLabel('What you offer').fill('We walk on Saturdays.'); await main.getByLabel('Province').selectOption('Limpopo'); await main.getByLabel('English').uncheck(); await main.getByLabel('isiZulu').check(); await kept(page);
    await main.getByRole('button', { name: 'Save' }).click(); await expect(main.getByRole('alert')).toContainText("didn't answer"); await clean(page);
    await page.goto('/partner'); await page.goto('/partner/listing'); await expect(main).toContainText(back); await expect(main.getByLabel('What you offer')).toHaveValue('We walk on Saturdays.'); await expect(main.getByLabel('Province')).toHaveValue('Limpopo'); await expect(main.getByLabel('English')).not.toBeChecked(); await expect(main.getByLabel('isiZulu')).toBeChecked();
    await page.unrouteAll(); await main.getByRole('button', { name: 'Save' }).click(); await page.waitForURL(/\/partner\?did=saved$/); expect((await db.query('SELECT offer, province, languages FROM operational.partners WHERE name = $1', [name])).rows[0]).toEqual({ offer: 'We walk on Saturdays.', province: 'Limpopo', languages: ['isiZulu'] });
    await page.goto('/partner/listing'); await kept(page); await expect(main).not.toContainText(back);
    // a slow line: he types before the page's own code is here, and none of it goes; words kept from before are offered, not put over them
    for (const [typed, left] of [['Typed at once.', false], ['Typed at once again.', true]] as const) {
      let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/_app/**/*.js', async (r) => { await held; await r.continue(); });
      await page.goto('/partner/listing', { waitUntil: 'commit' }); await expect(main.getByLabel('What you offer')).not.toHaveValue(''); /* the page is still coming in: Safari can put the saved words in while the test picks them out */ await main.getByLabel('What you offer').fill(typed); await main.getByLabel('Province').selectOption('Free State'); await main.getByLabel('Sesotho').check(); go();
      await kept(page); await expect(main.getByLabel('What you offer')).toHaveValue(typed); await expect(main.getByLabel('Province')).toHaveValue('Free State'); await expect(main.getByLabel('Sesotho')).toBeChecked();
      if (left) { await expect(main).toContainText(other); await main.getByRole('button', { name: 'Delete them' }).click(); } await expect(page.locator('main [data-kept="kept"]')).toHaveCount(1);
      await page.unrouteAll({ behavior: 'wait' }); await page.goto('/partner'); await page.goto('/partner/listing'); await expect(main).toContainText(back); await expect(main.getByLabel('What you offer')).toHaveValue(typed); await expect(main.getByLabel('Sesotho')).toBeChecked();
    }
  } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); await db.query('DELETE FROM operational.partners WHERE name = $1', [name]); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [h]); await db.end(); }
});
