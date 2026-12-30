import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { signInAsSyntheticAdmin } from './targets';

/** F173 (N12) — an admin posts an event, a man says he is coming, it is called off and he is told. Real screens; the made-up event is taken out after. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); // F354: a page that has only half arrived has nothing to measure
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('posted, "I\'m coming", a calendar file, called off, told', async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' as const }, tag = Math.random().toString(36).slice(2, 9), title = `Synthetic braai ${tag}`;
  const [ac, mc, oc] = await Promise.all([browser.newContext(VP), browser.newContext(VP), browser.newContext(VP)]);
  try {
    const a = await ac.newPage(), admin = await signInAsSyntheticAdmin(a);
    test.skip(!admin || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    expect((await mc.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: `ev_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    expect((await mc.request.get('/admin/events')).status()).toBe(403);

    await a.goto('/admin'); await a.getByRole('link', { name: /^Events/ }).click(); await clean(a);
    const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    await a.getByLabel('Type').selectOption('Braai'); await a.getByLabel('Name').fill(title); await a.getByLabel('What it is').fill('A synthetic braai for a test.'); await a.getByLabel('Who runs it').fill('MCSA test');
    await a.getByLabel('Province').selectOption('Gauteng'); await a.getByLabel('Where (not for online)').fill('A made-up park'); await a.getByLabel('Starts (South African time)').fill(`${day}T14:00`); await a.getByLabel('Ends', { exact: true }).fill(`${day}T13:00`);
    await a.getByRole('button', { name: 'Post it' }).click(); await expect(a.getByRole('alert')).toContainText('It must end after it starts. Nothing was posted.'); await expect(a.getByLabel('Name')).toHaveValue(title);
    await a.getByLabel('Ends', { exact: true }).fill(`${day}T17:00`); await a.getByRole('button', { name: 'Post it' }).click(); await expect(a.getByRole('status')).toContainText('Posted.');

    const m = await mc.newPage(); await m.goto('/events'); await expect(m.getByRole('heading', { level: 1 })).toHaveText('Events'); await clean(m);
    await m.getByLabel('Province').selectOption('Limpopo'); await m.getByRole('button', { name: 'Show' }).click(); await expect(m.getByRole('link', { name: 'Clear filters' })).toBeVisible(); await expect(m.getByRole('link', { name: title })).toHaveCount(0);
    await m.getByRole('link', { name: 'Clear filters' }).click(); await m.getByRole('link', { name: title }).click();
    await expect(m.locator('main')).toContainText('14:00'); await expect(m.locator('main')).toContainText('A made-up park, Gauteng'); await clean(m);
    await m.getByRole('button', { name: "I'm coming" }).click(); await expect(m.getByRole('status')).toHaveText("Saved. You're coming."); await clean(m);
    const ics = await mc.request.get(new URL(m.url()).pathname + '/calendar'); expect(ics.headers()['content-type']).toContain('text/calendar'); expect(await ics.text()).toContain(`SUMMARY:${title}`); expect(await ics.text()).toContain(`DTSTART:${day.replace(/-/g, '')}T120000Z`); // 14:00 here
    const [file] = await Promise.all([m.waitForEvent('download'), m.getByRole('link', { name: 'Add to my calendar' }).click()]); expect(await readFile(await file.path(), 'utf8')).toContain('BEGIN:VEVENT');

    // 20 minutes in, the host's code checks him in
    const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const set = (from: string, to: string) => db.query(`UPDATE operational.events SET starts_at = now() + $2::interval, ends_at = now() + $3::interval WHERE title = $1`, [title, from, to]);
    try {
      await set('-20 minutes', '2 hours'); await a.goto('/admin/events'); const code = (await a.locator(`[data-event="${title}"] [data-code]`).textContent()) as string;
      await m.goto(new URL(m.url()).pathname); await m.getByLabel('The code the host shows').fill('ZZZZZZZ'); await m.getByRole('button', { name: 'Check in' }).click(); await expect(m.getByRole('alert')).toContainText('That is not the code.'); await clean(m);
      await m.getByLabel('The code the host shows').fill(code.toLowerCase()); await m.getByRole('button', { name: 'Check in' }).click(); await expect(m.getByRole('status')).toContainText("You're checked in."); await expect(m.getByRole('button', { name: 'Check in' })).toHaveCount(0);
      await set('3 days', '4 days'); await m.goto(new URL(m.url()).pathname);
    } finally { await db.end(); }

    const o = await oc.newPage(); await o.goto(m.url()); await expect(o.getByRole('link', { name: 'Sign in' })).toBeVisible(); await expect(o.getByRole('button', { name: "I'm coming" })).toHaveCount(0);

    await a.goto('/admin/events'); const row = a.locator(`[data-event="${title}"]`); await expect(row).toContainText('1 man is coming. 1 checked in.'); await expect(a.locator('main')).not.toContainText(`ev_${tag}`);
    await row.getByText('Call it off', { exact: true }).click(); await row.getByLabel('Why (the men read this)').fill('The park is closed.'); await clean(a); await row.getByRole('button', { name: `Call off ${title}` }).click();
    await expect(a.getByRole('status')).toContainText('Called off.'); await expect(row).toContainText('The park is closed.');
    await m.reload(); await expect(m.locator('main')).toContainText('Called off. The park is closed.'); await expect(m.getByRole('button')).toHaveCount(0);
    await expect.poll(async () => JSON.stringify(await (await mc.request.get('/api/notifications')).json())).toContain(`${title} is called off`);
  } finally {
    await ac.close(); await mc.close(); await oc.close();
    if (process.env.PG_URL_OWNER) { const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { await db.query('DELETE FROM operational.events WHERE title = $1', [title]); } finally { await db.end(); } }
  }
});
