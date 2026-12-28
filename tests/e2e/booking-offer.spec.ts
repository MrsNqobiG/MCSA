import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsSyntheticExpert } from './targets';

/** PR-22 (L1138): "Offer another time" and the man's yes or no, on the real server, with no scripts on either side. Synthetic accounts only. */
const fits = async (p: Page) => {
  await settled(p);
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
for (const scripts of [true, false]) test(`a professional offers another time and he says ${scripts ? 'yes' : 'no'}${scripts ? '' : ', with no scripts'}`, async ({ browser }) => {
  test.slow();
  const pctx = await browser.newContext({ viewport: { width: 320, height: 640 }, colorScheme: scripts ? 'light' : 'dark' }), mctx = await browser.newContext({ viewport: { width: 320, height: 640 }, colorScheme: scripts ? 'dark' : 'light' });
  const probe = await pctx.newPage(), health = await (await probe.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const expert = await signInAsSyntheticExpert(probe) as string, setup = await mctx.newPage(); await setup.goto('/help');
  const origin = new URL(setup.url()).origin, post = (url: string, data: unknown) => setup.request.post(url, { data, headers: { origin } });
  const member = 'of_' + Math.random().toString(36).slice(2, 10);
  expect((await post('/api/auth/signup', { handle: member, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status()).toBe(200);
  const day = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][Math.floor(Math.random() * 6)], time = `${10 + Math.floor(Math.random() * 8)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`;
  const made = await (await post('/api/bookings', { expertHandle: expert, mode: 'Text', day, time })).json(); expect(made.id, JSON.stringify(made)).toBeTruthy();
  const mine = async () => (await (await setup.request.get('/api/bookings')).json()).bookings[0] as { status: string; day: string; time: string; offered: boolean };

  const signed = async (from: typeof pctx) => scripts ? from.newPage() : (await browser.newContext({ viewport: { width: 320, height: 640 }, javaScriptEnabled: false, storageState: { cookies: await from.cookies(), origins: [] } })).newPage();
  const pro = await signed(pctx), man = await signed(mctx);
  await pro.goto('/expert/sessions');
  const card = pro.getByRole('listitem').filter({ hasText: member });
  await card.getByText('Offer another time').click();
  const pick = card.getByLabel('A time you can do'), options = await pick.locator('option').evaluateAll((all) => all.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
  const to = options[Math.floor(Math.random() * options.length)]; await pick.selectOption(to);
  if (scripts) await fits(pro);
  await card.getByRole('button', { name: 'Ask him' }).click();
  await expect(pro.getByText('Sent. He can say yes or no to the new time.')).toBeVisible(); await expect(card).toContainText("He hasn't answered yet");
  expect(await mine(), 'his own request stands').toMatchObject({ status: 'requested', day, time, offered: true });

  await setup.goto('/bookings'); await setup.getByRole('link', { name: /^They asked about another time/ }).click(); await expect(setup).toHaveURL(new RegExp('/bookings/offer\\?id=' + made.id));
  await man.goto('/bookings/offer?id=' + made.id);
  await expect(man.locator('.new')).toContainText(to.split('|')[1]);
  if (scripts) { await man.keyboard.press('Tab'); await expect(man.locator(':focus')).toHaveAttribute('href', '/help'); await fits(man); }
  await man.getByRole('button', { name: scripts ? 'Yes, that works' : "No, that doesn't work" }).click();
  await expect(man.locator('.said')).toContainText(scripts ? 'confirmed for the new time' : 'What you had still stands');
  const [d, t] = to.split('|');
  expect(await mine()).toMatchObject(scripts ? { status: 'confirmed', day: d, time: t, offered: false } : { status: 'requested', day, time, offered: false });
  await pro.goto('/expert/sessions');
  const file = await pro.request.get('/expert/sessions/calendar?id=' + made.id);
  if (scripts) { // N46: a confirmed session goes into a calendar without his name; one that waits has no file
    await expect(card.getByRole('link', { name: /^Add to my calendar/ })).toBeVisible(); expect(file.headers()['content-type']).toContain('text/calendar');
    const ics = await file.text(); expect(ics).toContain('DTSTART:'); expect(ics).toContain('SUMMARY:MCSA appointment'); expect(ics).not.toContain(member);
  } else expect(file.status()).toBe(404);
  expect((await man.request.get('/expert/sessions/calendar?id=' + made.id)).status(), 'only for professionals').toBe(403);
  await pro.goto('/expert/sessions?way=Call'); await expect(card).toHaveCount(0); await expect(pro.getByText('Showing Call only.')).toBeVisible(); if (scripts) await fits(pro);
  await pro.getByRole('link', { name: 'Clear filter' }).click(); await expect(card).toHaveCount(1);
  if (scripts) { // PR-23: the professional can't make the confirmed session after all
    await card.getByText("I can't make it").click(); await fits(pro); await card.getByRole('button', { name: 'Call off this session' }).click();
    await expect(pro.getByText('Called off. He has been told.')).toBeVisible(); await expect(card).toHaveCount(0); expect((await mine()).status).toBe('declined');
    await man.goto('/bookings'); await expect(man.locator('main')).toContainText("couldn't make that time");
  }
  await man.goto('/bookings/offer?id=' + made.id); await expect(man.getByText("There's no other time to answer here now.")).toBeVisible();
  await post('/api/bookings', { cancel: made.id }); // the day's few open times are shared with the other tests
});
test('signed out: it says so, and shows nobody anything', async ({ page }) => {
  await page.goto('/bookings/offer?id=00000000-0000-4000-8000-000000000001');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'signed_out'); await expect(page.getByRole('button', { name: 'Yes, that works' })).toHaveCount(0);
});
