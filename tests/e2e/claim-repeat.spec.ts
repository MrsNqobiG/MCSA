import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert, submitForm } from './targets';

/**
 * L127 (worklist #7, E-133). The expert's Claim tap on a slow line: the button says what it is doing and cannot be
 * tapped twice; a resubmitted claim tells him the ticket is HIS, never "Another expert claimed this ticket first".
 * Works with JS off (a plain form POST); the server is the real guard (tests/tier1/claim-repeat.test.ts).
 */
test.use({ serviceWorkers: 'block' });

test('a double claim: the button waits with words, and the repeat says the ticket is his', async ({ page, browser }) => {
  const handle = await signInAsSyntheticExpert(page, { enrolCode: true });
  test.skip(!handle, 'NO DATABASE / no staff sign-in — DID NOT RUN');

  // a man asks for help (no account), so there is a ticket to claim
  const anon = await browser.newContext({ serviceWorkers: 'block' });
  const status = await (await anon.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: new URL(page.url()).origin } })).status();
  await anon.close();
  expect(status).toBeLessThan(300);

  await page.clock.install(); // so the 15-second "never stuck" reset can be run forward
  await page.goto('/expert');
  const form = page.locator('li.ticket form[action="?/claim"]').first();
  const ticketId = await form.locator('input[name="ticketId"]').inputValue();
  const button = form.getByRole('button', { name: /^Claim/ });

  // a slow line: the tap is held in the page (the real submission blocked) so the waiting state can be seen
  await page.evaluate(() => window.addEventListener('submit', (e) => e.preventDefault(), { capture: true, once: true }));
  await button.click();
  await expect(button).toBeDisabled();
  await expect(button).toHaveText('Claiming…');
  // a second tap, or a script resubmitting the form, sends nothing more
  const resent = await page.evaluate(() => {
    const f = document.querySelector('li.ticket form[action="?/claim"]') as HTMLFormElement;
    const ev = new SubmitEvent('submit', { cancelable: true }); f.dispatchEvent(ev); return !ev.defaultPrevented;
  });
  expect(resent, 'a second submit of a waiting claim goes through').toBe(false);
  await expect(button).toHaveAttribute('aria-busy', 'true'); // the waiting state is announced, not only shown

  // never stuck on a live ticket: a lost POST gives the button back after 15 s ...
  await page.clock.runFor(15_000);
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('Claim');
  // ... and so does coming back to the page from the back/forward cache
  await page.evaluate(() => window.addEventListener('submit', (e) => e.preventDefault(), { capture: true, once: true }));
  await button.click();
  await expect(button).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(button).toBeEnabled();
  await expect(button).toHaveText('Claim');

  // the real claim (fresh page, as after the slow line answers)
  await page.reload();
  await submitForm(page, page.locator('li.ticket form[action="?/claim"]').filter({ has: page.locator(`input[value="${ticketId}"]`) }).getByRole('button', { name: /^Claim/ }));
  await expect(page.getByRole('status').filter({ hasText: 'Claimed. The ticket is yours' })).toBeVisible();

  // the same claim sent again (a resubmitted form, a second tap that got through on another page)
  const again = page.waitForEvent('load', { timeout: 30_000 });
  await page.evaluate((id) => {
    const f = document.createElement('form'); f.method = 'POST'; f.action = '?/claim';
    const i = document.createElement('input'); i.type = 'hidden'; i.name = 'ticketId'; i.value = id;
    f.append(i); document.body.append(f); f.submit();
  }, ticketId);
  await again;
  await expect(page.getByRole('status').filter({ hasText: 'You already claimed this ticket. It is yours' })).toBeVisible();
  await expect(page.getByText('Another expert claimed this ticket first')).toHaveCount(0);
  await expect(page.locator('li.ticket.mine input[name="ticketId"][value="' + ticketId + '"]').first()).toHaveCount(1);
});

/** F76: pressed before the page's own code has arrived, the claim is sent by the form itself. It must look sent, and be sent once. */
test('pressed before the page has its code: the button says Claiming…, a second press sends nothing, and it stays so when the code arrives', async ({ page: signedIn, browser }) => {
  const handle = await signInAsSyntheticExpert(signedIn, { enrolCode: true });
  test.skip(!handle, 'NO DATABASE / no staff sign-in — DID NOT RUN');
  const anon = await browser.newContext({ serviceWorkers: 'block' });
  expect((await anon.request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: new URL(signedIn.url()).origin } })).status()).toBeLessThan(300);
  await anon.close();
  // signing in opened this page once, and WebKit then takes its code from memory, past the route below (6 of 16 runs): a clean window, same sign-in
  const clean = await browser.newContext({ serviceWorkers: 'block' });
  await clean.addCookies(await signedIn.context().cookies());
  const page = await clean.newPage();

  let letCodeIn!: () => void;
  const code = new Promise<void>((r) => { letCodeIn = r; });
  await page.route('**/_app/**/*.js', async (r) => { await code; await r.fallback(); });
  // a claim still on its way: counted and held in the page, because Playwright cannot read a page while a form is being sent
  await page.addInitScript(() => {
    const w = window as unknown as { sent: number; hold: boolean };
    w.sent = 0; w.hold = true;
    addEventListener('submit', (e) => { if (!e.defaultPrevented) w.sent++; if (w.hold) e.preventDefault(); });
  });
  const sent = () => page.evaluate(() => (window as unknown as { sent: number }).sent);
  await page.goto('/expert', { waitUntil: 'commit' });
  const button = page.locator('li.ticket form[action="?/claim"] button').first();
  await expect(button).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-ready')), 'the code is held back').toBe(false);

  await button.click();
  await expect(button).toHaveText('Claiming…', { timeout: 3_000 });
  await expect(button).toBeDisabled();
  await button.click({ force: true });
  await page.evaluate(() => document.querySelector<HTMLFormElement>('li.ticket form[action="?/claim"]')!.requestSubmit());
  expect(await sent()).toBe(1);

  // the code arrives while the claim is still on its way: nothing it draws may take the waiting state away
  letCodeIn();
  await expect(page.locator('html')).toHaveAttribute('data-ready', /.*/);
  await expect(button).toHaveText('Claiming…');
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await expect(button).toHaveAttribute('aria-label', 'Claiming…');

  expect(await sent()).toBe(1);

  // and a press that is let through is a real claim
  await page.reload();
  await page.evaluate(() => { (window as unknown as { hold: boolean }).hold = false; });
  await submitForm(page, button);
  await expect(page.getByRole('status').filter({ hasText: 'Claimed. The ticket is yours' })).toBeVisible();
  await clean.close();
});

test('the claim script running twice in one visit does not block the claim', async ({ page }) => {
  await page.goto('/signin'); // any page of ours that allows scripts (/help allows none): the script needs only the form
  const went = await page.evaluate(async () => {
    document.body.innerHTML = '<form method="POST" action="?/claim"><button aria-label="Claim ticket from 10:00">Claim</button></form>';
    for (let i = 0; i < 2; i++) await new Promise((r) => { const s = document.createElement('script'); s.src = '/staff-claim.js'; s.onload = r; document.head.append(s); });
    const answers: boolean[] = [];
    addEventListener('submit', (e) => { answers.push(!e.defaultPrevented); e.preventDefault(); });
    const f = document.querySelector('form')!;
    f.requestSubmit(); f.requestSubmit();
    return answers;
  });
  expect(went, 'the first claim goes, the second does not').toEqual([true, false]);
});
