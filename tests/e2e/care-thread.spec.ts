import { test, expect, type Page } from '@playwright/test';
import { signInAsSyntheticExpert, submitForm } from './targets';
import { findOpenTicket } from './expert-queue';
import { NUMBERS } from './lines';

/** M21 — his "I'm not safe" opens a thread; the professional who holds it answers. Plain forms. Synthetic words only. */
const post = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => {
  const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [url, body] as const);
async function man(page: Page) {
  await page.goto('/help');
  const r = await post(page, '/api/auth/signup', { handle: 'care' + Math.random().toString(36).slice(2, 10), passphrase: 'care spec passphrase', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(r.status).toBe(200);
}

test('he asks for help, writes, is answered, closes the messages, and writes again', async ({ browser }) => {
  const exCtx = await browser.newContext(), hisCtx = await browser.newContext({ javaScriptEnabled: true });
  const ex = await exCtx.newPage(), he = await hisCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await man(he);
  await he.goto('/care');
  await expect(he.getByText('You have no messages here.')).toBeVisible();
  const raised = await post(he, '/api/crisis/tickets', { source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: crypto.randomUUID() });
  const ticketId = raised.body.ticketId as string;

  await he.goto('/care');
  await expect(he.locator(NUMBERS).first(), 'the numbers come first').toBeVisible();
  expect(await he.evaluate((sel) => { const n = document.querySelector(sel)!, t = document.querySelector('textarea')!; return Boolean(n.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING); }, NUMBERS)).toBe(true);
  await expect(he.getByRole('link', { name: 'Go to my messages' })).toHaveAttribute('href', '#messages');
  await he.getByLabel('Write a message').fill('synthetic: I am at home');
  await submitForm(he, he.getByRole('button', { name: 'Send' }));
  await expect(he.getByText('synthetic: I am at home')).toBeVisible();
  await expect(he.locator('main')).not.toContainText(/seen by|read by/i);
  await submitForm(he, he.getByRole('button', { name: 'Check for a reply' }));
  await expect(he.locator('#messages'), 'L942: told that there is none, where the page lands').toBeFocused();
  await expect(he.locator('#messages')).toContainText('No new reply yet.');

  await ex.goto('/expert');
  await submitForm(ex, (await findOpenTicket(ex, ticketId)).locator('form[action="?/claim"] button'));
  await ex.goto(`/expert/care/${ticketId}`);
  await expect(ex.getByText('synthetic: I am at home'), 'nothing shows before a reason').toHaveCount(0);
  await ex.getByLabel(/^Why do you need to read/).fill('first contact');
  await submitForm(ex, ex.getByRole('button', { name: 'Read the messages' }));
  await expect(ex.getByText('synthetic: I am at home')).toBeVisible();
  await ex.getByLabel('Write to him').fill('synthetic: I am here with you');
  await submitForm(ex, ex.getByRole('button', { name: 'Send' }));
  await expect(ex.getByText('synthetic: I am here with you')).toBeVisible();

  await he.getByLabel('Write a message').fill('synthetic: half a mess');
  await submitForm(he, he.getByRole('button', { name: 'Check for a reply' })); // the second press with nothing new in between: asked again, not only a jump down the page
  await expect(he.getByText('synthetic: I am here with you')).toBeVisible(); await expect(he.getByLabel('Write a message'), 'what he was writing is still there').toHaveValue('synthetic: half a mess');
  await expect(he.locator('#messages')).toContainText('There is a reply below that was not on this page before you pressed the button.');
  await he.goto('/care'); await expect(he.locator('#messages'), 'opened again, nothing is called new').not.toContainText(/new reply/i);
  // a reply that lands while he is writing is said with his own "Sent."
  await he.getByLabel('Write a message').fill('synthetic: are you there'); await ex.getByLabel('Write to him').fill('synthetic: I am calling now'); await submitForm(ex, ex.getByRole('button', { name: 'Send' }));
  await submitForm(he, he.getByRole('button', { name: 'Send' })); await expect(he.locator('#messages')).toContainText('Sent.'); await expect(he.locator('#messages')).toContainText('There is a reply below that was not on this page'); await expect(he.getByText('synthetic: I am calling now')).toBeVisible();
  await he.getByLabel('Write a message').fill('synthetic: thank you'); await submitForm(he, he.getByRole('button', { name: 'Send' })); await expect(he.locator('#messages')).toContainText('Sent.'); await expect(he.locator('#messages')).not.toContainText(/There is a reply below|No new reply/);
  // a reply he has not seen lands before he stops: it is said, and what he was writing stays
  await ex.getByLabel('Write to him').fill('synthetic: one more thing'); await submitForm(ex, ex.getByRole('button', { name: 'Send' })); await he.getByLabel('Write a message').fill('synthetic: maybe later');
  await submitForm(he, he.getByRole('button', { name: 'Stop messages' }));
  await expect(he.getByText('You stopped these messages.')).toBeVisible(); await expect(he.locator('#messages')).toContainText('There is a reply below that was not on this page'); await expect(he.getByLabel('Write a message')).toHaveValue('synthetic: maybe later');

  await ex.getByLabel('Write to him').fill('synthetic: hello again');
  await submitForm(ex, ex.getByRole('button', { name: 'Send' }));
  await expect(ex.getByRole('alert')).toContainText('He stopped these messages');
  await expect(ex.getByLabel('Write to him'), 'his words are not lost').toHaveValue('synthetic: hello again');

  await he.getByLabel('Write a message').fill('synthetic: I changed my mind');
  await submitForm(he, he.getByRole('button', { name: 'Send' }));
  await expect(he.getByText('You stopped these messages.')).toHaveCount(0);
  await he.goto('/?screen=settings');
  await expect(he.locator('a[href="/care"]'), 'the way back to it, in Settings').toBeVisible();
  await exCtx.close(); await hisCtx.close();
});

test('signed out: the page still gives the numbers, and no thread; an expert without the claim is refused', async ({ page, request }) => {
  await page.goto('/care');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect(page.locator('textarea')).toHaveCount(0);
  expect((await request.get('/expert/care/00000000-0000-4000-8000-000000000000')).status()).toBe(403);
  test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  expect((await page.goto('/expert/care/00000000-0000-4000-8000-000000000000'))?.status()).toBe(404);
});

test('works with JavaScript off', async ({ browser }) => {
  const ctx = await browser.newContext(); const p = await ctx.newPage(); await man(p);
  await post(p, '/api/crisis/tickets', { source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: crypto.randomUUID() });
  const off = await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } }); const q = await off.newPage();
  await q.goto('/care');
  await q.getByLabel('Write a message').fill('synthetic: no script');
  await q.getByRole('button', { name: 'Send' }).click();
  await expect(q.getByText('synthetic: no script')).toBeVisible();
  await ctx.close(); await off.close();
});

test('from the crisis screen: once his request is sent, the link under the numbers opens his messages', async ({ page }) => {
  await man(page);
  await page.goto('/?screen=help');
  const status = page.locator('[data-host="ticket-status"]');
  await page.locator('[data-host="help-not-safe"] button').click();
  await expect(status).toContainText('Sent to the on-call team.');
  await status.getByRole('link', { name: 'Write to them' }).click();
  await expect(page.getByRole('heading', { name: 'Your messages with the on-call team' })).toBeVisible();
});
