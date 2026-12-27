import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F163 (N46, PR-22, PR-23) — the professional answers a request, puts it in his calendar, calls it off, and the man reads that. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); // F354: a page that has only half arrived has nothing to measure
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};

test('a request is confirmed, saved to his calendar and called off, and the man is told', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin };
  const ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e);
    test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'eb_' + Math.random().toString(36).slice(2, 10);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const soon = new Date(Date.now() + 3 * 86_400_000), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][soon.getUTCDay()];
    expect((await mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: expert, mode: 'Text', day, time: '12:00' } })).ok()).toBeTruthy();
    expect((await mc.request.get('/expert/bookings')).status()).toBe(403); // not a member's page

    await e.goto('/expert'); await e.getByRole('link', { name: 'All your sessions' }).click();
    await expect(e.getByRole('heading', { name: 'Your sessions' })).toBeVisible(); await clean(e);
    await e.getByRole('link', { name: 'Video' }).click(); await expect(e.locator('main')).toContainText('No man is waiting for an answer for Video.'); await e.getByRole('link', { name: 'All', exact: true }).click();
    await e.getByRole('button', { name: `Confirm ${man}` }).click(); await expect(e.getByRole('status')).toContainText('Confirmed. He is told.');

    const [file] = await Promise.all([e.waitForEvent('download'), e.getByRole('link', { name: `Add to my calendar: ${man}` }).click()]);
    const text = await (await import('node:fs/promises')).readFile(await file.path(), 'utf8');
    expect(text).toContain('SUMMARY:MCSA appointment'); expect(text).toMatch(/DTSTART:\d{8}T100000Z/); expect(text).not.toContain(man); // 12:00 in South Africa

    await e.getByText("Can't make it any more?").click(); await clean(e);
    await e.getByRole('button', { name: `Call it off: ${man}` }).click(); await expect(e.getByRole('status')).toContainText('he can pick another');
    await expect(e.locator('main')).toContainText('Nothing coming up.'); await expect(e.locator('li', { hasText: man })).toContainText('You could not make it.'); await clean(e);

    const m = await mc.newPage(); await m.goto('/bookings'); await expect(m.locator('main')).toContainText("couldn't make that time");
    await m.goto('/?screen=notifs'); await expect(m.locator('main')).toContainText('It is not about you. You can pick another time.');
  } finally { await ec.close(); await mc.close(); }
});

test('L841 (PR-22): he offers another time, and it is booked only when the man says yes', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin };
  const ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e);
    test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'eo_' + Math.random().toString(36).slice(2, 10);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const soon = new Date(Date.now() + 3 * 86_400_000), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][soon.getUTCDay()];
    expect((await mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: expert, mode: 'Text', day, time: '13:15' } })).ok()).toBeTruthy();

    await e.goto('/expert/bookings'); const row = e.locator('li[data-booking]', { hasText: man });
    await row.getByText('Offer another time').click(); await clean(e);
    const pick = row.getByLabel('Your open times'), to = await pick.locator('option').nth(3).textContent(); await pick.selectOption({ label: to! });
    await row.getByRole('button', { name: `Offer this time to ${man}` }).click(); await expect(e.getByRole('status')).toContainText('It is not booked until he says yes.');
    await expect(row).toContainText('You offered him this time.'); await expect(row.getByRole('button', { name: /^Confirm/ })).toHaveCount(0); await clean(e);

    const m = await mc.newPage(); await m.goto('/bookings'); await expect(m.locator('main')).toContainText("They can't make the time you asked for, but they can do this one."); await clean(m);
    await m.getByRole('link', { name: new RegExp(`^Answer ?: ${expert}`) }).click(); await expect(m.getByRole('link', { name: 'Pick another time, or cancel' })).toBeVisible(); await clean(m);
    await m.getByRole('button', { name: 'Yes, book this time' }).click(); await expect(m.locator('.said')).toHaveText('Booked. The professional is told.');
    await expect(m.locator('main')).toHaveAttribute('data-booking-status', 'confirmed'); await expect(m.locator('main')).toContainText('Confirmed by the professional.'); await clean(m);
    await e.goto('/expert/bookings'); await expect(row.getByRole('link', { name: `Add to my calendar: ${man}` })).toBeVisible();
  } finally { await ec.close(); await mc.close(); }
});

test('F166: he pauses and men no longer find him; he comes back', async ({ browser, baseURL }) => {
  const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL };
  const ec = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e);
    test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const open = async () => (await e.request.get(`/api/experts/${expert}/availability`)).status();
    expect(await open()).toBe(200);
    await e.goto('/expert'); await e.getByRole('link', { name: 'Pause for a while, or come back' }).click(); await clean(e);
    await e.getByRole('button', { name: 'Pause now' }).click(); await expect(e.getByRole('heading', { name: 'You are paused' })).toBeVisible(); await clean(e);
    expect(await open()).toBe(404);
    await e.getByRole('button', { name: "I'm back" }).click(); await expect(e.getByRole('heading', { name: 'Pause for a while' })).toBeVisible(); expect(await open()).toBe(200);
  } finally { await ec.close(); }
});

test('F167: he writes what men read about him, and a man sees it with only the ways he holds sessions', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin };
  const ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e);
    test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await e.goto('/expert'); await e.getByRole('link', { name: 'What men read about you' }).click(); await clean(e);
    await e.getByLabel('About you').fill('Find me on WhatsApp'); await e.getByLabel('How you work').fill('We take it slowly.');
    await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('alert')).toContainText('Nothing was saved'); await clean(e);
    await expect(e.getByLabel('How you work')).toHaveValue('We take it slowly.'); // what he typed is still there
    await e.getByLabel('About you').fill('I work with men on grief.'); await e.getByLabel('Call', { exact: true }).uncheck(); await e.getByLabel('Video', { exact: true }).uncheck();
    await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('status')).toContainText('Saved.');
    await expect(e.locator('[data-preview]')).toContainText('I work with men on grief.'); await expect(e.locator('[data-preview]')).toContainText('Sessions by text.'); await clean(e);

    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: 'ew_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const m = await mc.newPage(); await m.goto('/?screen=experts'); await m.getByText(expert as string).first().click();
    const about = m.locator('[data-screen-label="A23 Expert profile"]'); await expect(about).toContainText('I work with men on grief.'); await expect(about).toContainText('We take it slowly.');
    await about.getByRole('button', { name: 'Book a session' }).click();
    await expect(m.locator('[data-action="bm.pick"]')).toHaveText(['Text']); await expect(m.locator('[data-action="bm.pick"]')).toHaveAttribute('aria-pressed', 'true');
  } finally { await ec.close(); await mc.close(); }
});
