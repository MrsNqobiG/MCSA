import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsSyntheticExpert } from './targets';

/** MS-23 (L1137): a man writes to the professional he booked, about that session. Real server; synthetic accounts only. */
const post = (p: Page, url: string, data: unknown) => p.request.post(url, { data, headers: { origin: new URL(p.url()).origin } });
test('from his booking to a conversation that says which session it is about; cancelled, he can read but not write', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN'); test.slow();
  const ctx = await browser.newContext(), pro = await ctx.newPage(), expert = await signInAsSyntheticExpert(pro) as string;
  await page.setViewportSize({ width: 320, height: 640 }); await page.goto('/help');
  const member = 'sm_' + Math.random().toString(36).slice(2, 10);
  expect((await post(page, '/api/auth/signup', { handle: member, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status()).toBe(200);
  const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][Math.floor(Math.random() * 6)], time = `${10 + Math.floor(Math.random() * 8)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`;
  const made = await (await post(page, '/api/bookings', { expertHandle: expert, mode: 'Text', day, time })).json(); expect(made.id, JSON.stringify(made)).toBeTruthy();

  await page.goto('/bookings'); await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.getByRole('link', { name: /^Send a message/ }), 'not before the professional says yes').toHaveCount(0);
  const { startsAt } = (await (await page.request.get('/api/bookings')).json()).bookings[0];
  expect((await post(pro, '/api/expert/bookings', { id: made.id, decision: 'confirmed', startsAt })).status()).toBe(200);
  await page.reload(); await page.getByRole('link', { name: /^Send a message/ }).click();
  await page.getByRole('button', { name: 'Open a conversation' }).click();
  const strip = page.getByRole('region', { name: 'Your session' });
  await expect(strip).toContainText(time); await expect(strip).toContainText('Text');
  await expect(page.getByRole('button', { name: 'Use a sticker' }), 'a pro never gets a sticker').toHaveCount(0);
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  await page.getByLabel(`Message ${expert}`).fill('synthetic words about the session'); await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Sent.' })).toBeVisible();
  const talk = page.url();
  await pro.goto(new URL(talk).pathname); await expect(pro.getByText('synthetic words about the session')).toBeVisible();
  await expect(pro.getByRole('region', { name: 'Your session' }), "the strip is the man's own").toHaveCount(0);

  await strip.getByRole('link', { name: 'Change or cancel' }).click(); await expect(page).toHaveURL(new RegExp('/bookings/change\\?id=' + made.id));
  expect((await post(page, '/api/bookings', { cancel: made.id })).status()).toBe(200);
  await page.goto(talk);
  await expect(page.getByText('synthetic words about the session')).toBeVisible(); await expect(strip).toContainText('no session coming up');
  await expect(page.getByLabel(`Message ${expert}`)).toHaveCount(0);
  await ctx.close();
});

test('his bookings do not load: the conversation works, and nothing is guessed about a session', async ({ page }) => {
  const id = '00000000-0000-4000-8000-000000000001';
  await page.context().route(/\/api\/dm\/[0-9a-f-]+/, (r) => r.fulfill({ json: { ok: true, me: '00000000-0000-4000-8000-000000000009', threadId: id, handle: 'synthetic_pro', met: 'expert', blocked: false, readOnly: false, earlier: false, messages: [] } }));
  await page.context().route('**/api/bookings', (r) => r.fulfill({ status: 500, json: {} }));
  const asked = page.waitForResponse('**/api/bookings');
  await page.goto('/messages/' + id); await asked;
  await expect(page.getByLabel('Message synthetic_pro')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your session' })).toHaveCount(0);
});
