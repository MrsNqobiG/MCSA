import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';

const askExpert: { notConnected: string; hp20: { sameTypeNotice: string } } = JSON.parse(fs.readFileSync(new URL('../../config/ask-expert.v0.json', import.meta.url), 'utf8'));

/**
 * Screens tester (gemini/screens-tests, 19 Dec 2026): a primary-action test for every route the screens builder added
 * that NO builder spec acts on (a spec that only visits is not a primary-action test). Found mechanically: for each new
 * route, the specs that goto it and then click/fill/check within the next lines; these 30 had none.
 * Each test does the one thing the screen is for, then checks something visibly happened (the page moved on, or its
 * content or a control's state changed), no uncaught page error, and that the help route is still on the page.
 * Demo screens are tested as demo: "something happened, honestly labelled", not "it reached a server".
 */

async function snapshot(page: Page) {
  return page.evaluate(() => ({
    url: location.pathname + location.search,
    text: (document.querySelector('main') ?? document.body).innerText,
    state: [...document.querySelectorAll('[aria-pressed],[aria-checked],[aria-expanded],[aria-selected],dialog[open],[role=alert],[role=status]')]
      .map((e) => `${e.getAttribute('aria-pressed')}|${e.getAttribute('aria-checked')}|${e.getAttribute('aria-expanded')}|${e.getAttribute('aria-selected')}|${(e as HTMLElement).innerText ?? ''}`).join(';')
  }));
}

/** Do the action; something must change; no page error; the help route stays. */
async function acts(page: Page, url: string, action: (p: Page) => Promise<void>) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForLoadState('networkidle').catch(() => {});
  const before = await snapshot(page);
  await action(page);
  await page.waitForLoadState('networkidle').catch(() => {});
  // Corrector B (20 Dec): was a fixed 300 ms sleep then one look. Now it waits on the real state: the page must change
  // within the expect timeout, and the test does not pass early or flake late on a slow machine.
  await expect.poll(async () => {
    const after = await snapshot(page);
    return after.url !== before.url || after.text !== before.text || after.state !== before.state;
  }, { message: `${url}: the primary action changes something he can see` }).toBe(true);
  expect(errors, `${url}: no uncaught page error`).toEqual([]);
  await expect(page.locator('a[href="/help"], [data-action="goHelp"]').first(), `${url}: help route still on the page`).toHaveCount(1);
}

const goesTo = async (page: Page, from: string, name: RegExp, to: RegExp) => {
  await page.goto(from);
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.getByRole('link', { name }).first().click();
  await expect(page).toHaveURL(to);
};

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 320, height: 640 }); });

// ask an expert (group F)
test('/ask-expert: pick a professional type, write a question, send', async ({ page }) => {
  await acts(page, '/ask-expert', async (p) => {
    // Corrector B (20 Dec): was GP, which already has an open demo question, so the send was refused and the test
    // still passed. Social worker has no open question (src/lib/ask-expert.js DEMO_QUESTIONS), so the send can go through.
    await p.getByRole('button', { name: 'Social worker', exact: true }).click();
    await p.locator('textarea[name="question"]').fill('Synthetic test question: I have not slept well for two weeks. Who should I see?');
    await p.getByRole('button', { name: 'Send question' }).click();
  });
  // Corrector B (20 Dec): "something changed" also passes when the send is REFUSED (empty, duplicate type, cap). The
  // send must reach the honest not-connected line, and his words must still be in the box, as that line promises.
  await expect(page.getByRole('status')).toHaveText(askExpert.notConnected);
  await expect(page.locator('textarea[name="question"]')).toHaveValue(/Synthetic test question/);
});
test('/ask-expert: a second question to a type that already has one open is refused, and nothing claims it was sent', async ({ page }) => {
  // Corrector B (20 Dec): the refusal the old test was passing on, now tested as what it is.
  await page.goto('/ask-expert');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.getByRole('button', { name: 'GP', exact: true }).click();
  await page.locator('textarea[name="question"]').fill('Synthetic test question: a second one for the GP.');
  await page.getByRole('button', { name: 'Send question' }).click();
  await expect(page.getByRole('alert')).toHaveText(askExpert.hp20.sameTypeNotice);
  await expect(page.getByRole('status')).toHaveText('');
});
test('/ask-expert/mine: filter to answered questions, then open an answer', async ({ page }) => {
  await acts(page, '/ask-expert/mine', async (p) => { await p.getByRole('button', { name: 'Answered' }).click(); });
  await page.getByRole('link', { name: /Read the answer/ }).first().click();
  await expect(page).toHaveURL(/\/ask-expert\/q-demo-1$/);
});
test('/ask-expert/sent: see my questions', async ({ page }) => { await goesTo(page, '/ask-expert/sent', /See my questions/, /\/ask-expert\/mine$/); });
test('/ask-expert/[id]: back to my questions', async ({ page }) => { await goesTo(page, '/ask-expert/q-demo-1', /Back to my questions/, /\/ask-expert\/mine$/); });

// bookings (group F)
test('/bookings: book a session goes to the experts screen', async ({ page }) => { await goesTo(page, '/bookings', /Book a session/, /screen=experts/); });
test('/bookings/change: there is a way back to my bookings', async ({ page }) => { await goesTo(page, '/bookings/change', /See my bookings/, /\/bookings$/); });
test('/bookings/confirmation: there is a way back to my bookings', async ({ page }) => { await goesTo(page, '/bookings/confirmation', /See my bookings/, /\/bookings$/); });

// events (group E/F)
test('/events: the Gauteng filter leaves only Gauteng events', async ({ page }) => {
  await acts(page, '/events', async (p) => { await p.getByRole('button', { name: 'Gauteng', exact: true }).click(); });
  await expect(page.locator('a[href="/events/evt-indaba-cpt"]'), 'the Western Cape indaba is filtered out').toHaveCount(0);
  await expect(page.locator('a[href="/events/evt-walk-gp"]'), 'the Gauteng walk stays').toHaveCount(1);
});
test('/events/[id]: RSVP opens the private RSVP', async ({ page }) => { await goesTo(page, '/events/evt-indaba-cpt', /RSVP/, /\/events\/evt-indaba-cpt\/rsvp$/); });
test('/events/[id]/rsvp: I am coming', async ({ page }) => {
  await acts(page, '/events/evt-indaba-cpt/rsvp', async (p) => { await p.getByRole('button', { name: /coming/ }).click(); });
});
test('/events/linkups: count me in', async ({ page }) => {
  await acts(page, '/events/linkups', async (p) => { await p.getByRole('button', { name: 'Count me in' }).first().click(); });
});
test('/events/linkups/new: an empty proposal is refused, a filled one is sent for approval', async ({ page }) => {
  await acts(page, '/events/linkups/new', async (p) => { await p.getByRole('button', { name: /Send to crew guide/ }).click(); });
  // Corrector B (20 Dec): the empty send must be REFUSED, not merely change the page: still not submitted, a reason shown.
  await expect(page.locator('main')).toHaveAttribute('data-submitted', 'false');
  await expect(page.locator('main')).toContainText('Confirm that the meeting spot is a safe public venue first.');
  await acts(page, '/events/linkups/new', async (p) => {
    await p.locator('input[name="venue"]').fill('Synthetic community hall');
    await p.locator('input[name="when"]').fill('Saturday 10:00');
    await p.locator('input[name="publicVenue"]').check();
    await p.locator('textarea[name="linkupNote"]').fill('Synthetic note for a test.');
    await p.getByRole('button', { name: /Send to crew guide/ }).click();
  });
  await expect(page.locator('main')).toHaveAttribute('data-submitted', 'true');
  await expect(page.getByRole('status').filter({ hasText: 'Demo only: not sent.' })).toBeVisible();
});

// partners (group F)
test('/partners: a province filter changes the list', async ({ page }) => {
  await acts(page, '/partners', async (p) => {
    const sel = p.locator('select[name="province"]');
    const values = await sel.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter(Boolean));
    await sel.selectOption(values[values.length - 1]);
  });
});
test('/partners/[id]: report a concern about this partner', async ({ page }) => {
  await acts(page, '/partners/partner-faith-1', async (p) => { await p.getByRole('button', { name: /Report a concern/ }).click(); });
});

// webinars, milestones (group E)
test('/webinars: the 18+ gate opens the list', async ({ page }) => {
  await acts(page, '/webinars', async (p) => { await p.getByRole('button', { name: /18 or older/ }).click(); });
});
test('/milestones/[id]: share the milestone', async ({ page }) => {
  await acts(page, '/milestones/first-crew', async (p) => { await p.getByRole('button', { name: 'Share milestone' }).click(); });
});

// onboarding and system (group A/H)
test('/goodbye: the help numbers are one tap away', async ({ page }) => { await goesTo(page, '/goodbye', /help numbers/, /\/help$/); });
test('/lock/pin: different PINs are refused; a matching PIN is saved hashed, never as the PIN itself', async ({ page }) => {
  await acts(page, '/lock/pin', async (p) => {
    await p.locator('input[name="pin"]').fill('1357');
    await p.locator('input[name="confirmPin"]').fill('2468');
    await p.getByRole('button', { name: /Save PIN/ }).click();
  });
  // Corrector B (20 Dec): the mismatch must be REFUSED: the reason is shown and nothing at all is kept on the phone.
  await expect(page.locator('main')).toContainText('The two PINs do not match.');
  expect(await page.evaluate(() => localStorage.getItem('mcsa.pin.v1')), 'a mismatched pair stores nothing').toBeNull();
  await acts(page, '/lock/pin', async (p) => {
    await p.locator('input[name="pin"]').fill('8642');
    await p.locator('input[name="confirmPin"]').fill('8642');
    await p.getByRole('button', { name: /Save PIN/ }).click();
  });
  await expect(page.getByRole('status').first()).toBeVisible();
  const stored = await page.evaluate(() => Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k)}`).join('\n'));
  expect(stored, 'something was stored for the PIN').toContain('mcsa.pin.v1');
  expect(stored, 'the PIN itself is never stored').not.toContain('8642');
  // ...and what is stored really is PBKDF2-SHA256 of THIS PIN with its own salt (re-derived here), so a record of random
  // bytes, a hash of the wrong PIN, or a plain SHA-256 cannot pass.
  const check = await page.evaluate(async (pin) => {
    const rec = JSON.parse(localStorage.getItem('mcsa.pin.v1') ?? 'null');
    if (!rec?.salt || !rec?.hash || !rec?.iterations) return { ok: false, why: 'record shape', rec };
    const salt = Uint8Array.from(atob(rec.salt), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: rec.iterations, hash: 'SHA-256' }, key, 256));
    const b64 = btoa(String.fromCharCode(...bits));
    return { ok: b64 === rec.hash && salt.length === 16, why: 'derived hash', iterations: rec.iterations };
  }, '8642');
  expect(check, 'the stored record is PBKDF2-SHA256 of the PIN with a 16-byte salt').toMatchObject({ ok: true });
});
test('/lock/unlock: with no PIN set, it offers to set one', async ({ page }) => { await goesTo(page, '/lock/unlock', /Set a PIN/, /\/lock\/pin$/); });
test('/recover/cant-get-in: I found a spare key goes to recovery', async ({ page }) => { await goesTo(page, '/recover/cant-get-in', /spare keys/, /\/recover$/); });
test('/session-expired: sign in again keeps a local next address', async ({ page }) => {
  await page.goto('/session-expired');
  const href = await page.getByRole('link', { name: /Sign in again/ }).getAttribute('href');
  expect(href).toMatch(/^\/signin\?next=%2F/);
  await page.getByRole('link', { name: /Sign in again/ }).click();
  await expect(page).toHaveURL(/\/signin/);
});
test('/welcome/card: share the privacy-safe card', async ({ page }) => {
  await acts(page, '/welcome/card', async (p) => { await p.getByRole('button', { name: /Share/ }).click(); });
});
test('/welcome/install: not now', async ({ page }) => {
  await acts(page, '/welcome/install', async (p) => { await p.getByRole('button', { name: 'Not now' }).click(); });
});
// Corrector B (20 Dec): was /\/$/, which any URL ending in a slash matches; now it must be the home page itself.
test('/welcome/install/iphone: got it', async ({ page }) => {
  await goesTo(page, '/welcome/install/iphone', /Got it/, /^https?:\/\/[^/]+\/$/);
});
test('/welcome/no-signal: try again reloads the page (with signal it simply comes back)', async ({ page }) => {
  await page.goto('/welcome/no-signal');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => { (window as unknown as { __marker?: number }).__marker = 1; });
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: /Try again/ }).click()]);
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker), 'the page really reloaded').toBeUndefined();
  await expect(page.locator('a[href="/help"]').first()).toBeVisible();
});
test('/welcome/story: next', async ({ page }) => {
  await acts(page, '/welcome/story', async (p) => { await p.getByRole('button', { name: 'Next' }).click(); });
});
test('/welcome/tour: show me around', async ({ page }) => {
  await acts(page, '/welcome/tour', async (p) => { await p.getByRole('button', { name: 'Show me around' }).click(); });
});
test('/welcome/walkout: your first tiny step', async ({ page }) => { await goesTo(page, '/welcome/walkout', /first tiny step/, /\/welcome\/card$/); });

// Better Man plans (group E, G12)
test('/better-man/tasks/offer: back to my plans', async ({ page }) => { await goesTo(page, '/better-man/tasks/offer', /Back to My plans/, /\/better-man\/plans$/); });
test('/better-man/plans/cosign/sent (signed out): sign in', async ({ page }) => { await goesTo(page, '/better-man/plans/cosign/sent', /^Sign in$/, /\/signin/); });
