import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { enrolMfaIfAsked, signInAsSyntheticAdmin, signInAsSyntheticExpert, submitForm } from './targets';
import { findOpenTicket } from './expert-queue';
const SHAPE = ['0' + '1'.repeat(2), '1'.repeat(3), '1'.repeat(4)].join(' '); // the shape of a phone number, never a real one

/** F267 (N48) — two admins give the job, a professional flags the conversation he holds, the clinical lead opens it after writing why, and it closes when the flag goes. 320 px. Synthetic words only. */
const clean = async (p: Page) => {
  expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), p.url()).toEqual([]);
  expect(await p.evaluate(() => document.documentElement.scrollWidth), p.url()).toBeLessThanOrEqual(320);
};
const post = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => (await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).json(), [url, body] as const);

test('supervision: given by two admins, a flagged conversation opened with a reason, closed again; a time booked; a talk asked for', async ({ page: pro, browser, baseURL }) => {
  test.setTimeout(240_000); const fresh = async () => (await browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } })).newPage(), [a, b, lead, he] = await Promise.all([fresh(), fresh(), fresh(), fresh()]); await pro.setViewportSize({ width: 320, height: 640 });
  const told = (p: Page) => p.getByRole('status'), me = await signInAsSyntheticExpert(pro); test.skip(!me || !(await signInAsSyntheticAdmin(a)) || !(await signInAsSyntheticAdmin(b)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const boss = await signInAsSyntheticExpert(lead, { enrolCode: false }) as string, him = 'sv' + Math.random().toString(36).slice(2, 10), row = (p: Page) => p.locator('[data-held]').first();

  // another run's holder may be here: the job is taken away first
  await a.goto('/admin/access'); await a.getByRole('link', { name: 'Who supervises the professionals' }).click(); if (await a.locator('[data-lead]').count()) { await a.getByLabel('Why (logged)').fill('test set-up'); await submitForm(a, a.getByRole('button', { name: /^Take the job away/ })); }
  await expect(a.locator('[data-nobody]')).toContainText('Nobody has this job'); await clean(a); await lead.context().clearCookies();
  const ask = async (handle: string) => { await a.getByLabel('Name in the app').fill(handle); await a.getByLabel('Why this person').fill('leads the clinical work'); await a.getByLabel('This person said yes').check(); await submitForm(a, a.getByRole('button', { name: 'Ask for a second admin' })); };
  await ask('nobody_here'); await expect(a.getByRole('alert')).toContainText('No checked professional has that name'); await expect(a.getByLabel('Why this person')).toHaveValue('leads the clinical work');

  // his conversation, flagged while nobody supervises: the page says nobody can open it
  await he.goto('/help'); await post(he, '/api/auth/signup', { handle: him, passphrase: 'care spec passphrase', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  const id = (await post(he, '/api/crisis/tickets', { source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: crypto.randomUUID() })).ticketId as string; await he.goto('/care'); await he.getByLabel('Write a message').fill('synthetic: words for the lead'); await submitForm(he, he.getByRole('button', { name: 'Send' }));
  await pro.goto('/expert'); await submitForm(pro, (await findOpenTicket(pro, id)).locator('form[action="?/claim"] button')); await pro.goto('/expert'); await pro.getByRole('link', { name: 'Supervision, and support for you' }).click(); await expect(pro.locator('main')).toContainText('Nobody supervises the professionals yet.');
  await row(pro).getByLabel('What do you want help with?').selectOption('words'); await submitForm(pro, row(pro).getByRole('button', { name: /^Flag it/ })); await expect(told(pro)).toContainText('Flagged.'); await expect(row(pro)).toContainText('What to say or do next. Not opened yet.'); await expect(pro.locator('main')).not.toContainText(him); await clean(pro);

  await ask(boss); await expect(told(a)).toContainText('Asked.'); await b.goto('/admin/approvals'); const wait = b.locator(`[data-request="${boss}"]`); await expect(wait).toContainText('supervise the professionals'); await clean(b); await submitForm(b, wait.getByRole('button', { name: /^Say yes/ })); await expect(told(b)).toContainText('You said yes.');
  await lead.goto('/signin'); await lead.locator('input[name="handle"]').fill(boss); await lead.locator('input[name="passphrase"]').fill('correct horse battery'); await submitForm(lead, lead.locator('form button').first()); await lead.goto('/expert/supervision'); await enrolMfaIfAsked(lead);
  await lead.goto('/expert/supervision'); await lead.getByRole('link', { name: 'What they flagged, and your times' }).click(); const flagged = lead.locator(`[data-flagged="${me}"]`); await expect(flagged).toContainText('What to say or do next'); await expect(lead.locator('main')).not.toContainText(/synthetic: words|sv[a-z0-9]{8}/); await clean(lead);

  // he opens it: a reason first, the words, no name; and the man can see it happened
  await flagged.getByLabel('Why do you open it now?').fill('he asked what to say'); await submitForm(lead, flagged.getByRole('button', { name: /^Open it/ })); await expect(lead.locator('[data-words]')).toContainText('synthetic: words for the lead'); await expect(lead.locator('main')).not.toContainText(him); await clean(lead);
  await lead.goto('/expert/supervision/lead'); await expect(lead.locator('[data-words]'), 'gone on the next visit').toHaveCount(0); await pro.reload(); await expect(row(pro)).toContainText('Last opened'); await he.goto('/privacy/access'); await expect(he.locator('main')).toContainText('to support the professional who helps you');
  // F343 (N45): how many men one professional has in hand. The number stays the recommended one here: other tests book at the same time
  const most = lead.getByLabel('At most'), save = lead.getByRole('button', { name: 'Save this number' }); await expect(lead.locator('main')).toContainText(/a stand-in number until you do|At most \d+\. Set /); await expect(lead.locator(`[data-hands="${me}"]`)).toContainText('1 help request held.');
  await most.evaluate((el: HTMLInputElement) => el.removeAttribute('max')); await most.fill('41'); await submitForm(lead, save); await expect(lead.getByRole('alert')).toContainText('from 1 to 40. Nothing was saved.'); await most.fill('10'); await submitForm(lead, save); await expect(told(lead)).toContainText('It counts from now on.'); await expect(lead.locator('main')).toContainText('At most 10. Set '); await clean(lead);
  // nobody else: another professional sees one line, a moderator's or admin's session is refused
  await pro.goto('/expert/supervision/lead'); await expect(pro.locator('main')).toContainText('Only the person who supervises'); await expect(pro.locator('[data-flagged], [data-time], [data-support]')).toHaveCount(0); expect((await a.request.get('/expert/supervision/lead')).status()).toBe(403);

  // a time, and a talk for himself
  const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10); await lead.getByLabel('Day and time').fill(`${day}T10:00`); await lead.getByLabel('How you meet').fill(`Call me on ${SHAPE}`); await submitForm(lead, lead.getByRole('button', { name: 'Add this time' })); await expect(lead.getByRole('alert')).toContainText('Leave out phone numbers');
  await lead.getByLabel('How you meet').fill('Video'); await submitForm(lead, lead.getByRole('button', { name: 'Add this time' })); await expect(told(lead)).toContainText('Professionals can book it');
  await pro.goto('/expert/supervision'); await submitForm(pro, pro.getByRole('button', { name: /^Book it/ }).first()); await expect(pro.locator('[data-time="mine"]')).toContainText('45 minutes. Video. Booked by you.'); await submitForm(pro, pro.getByRole('button', { name: 'Ask for a talk' })); await expect(pro.locator('main')).toContainText('You asked.'); await clean(pro);
  await lead.goto('/expert/supervision/lead'); await expect(lead.locator('main')).toContainText(`Booked by ${me}.`); await expect(lead.locator(`[data-support="${me}"]`)).toContainText('for himself'); await clean(lead);

  // the flag comes off while the page is still open on his side: the next opening is refused
  await flagged.getByLabel('Why do you open it now?').fill('one more look'); await submitForm(pro, row(pro).getByRole('button', { name: /^Take the flag off/ })); await expect(told(pro)).toContainText('The flag is off.'); await submitForm(lead, flagged.getByRole('button', { name: /^Open it/ })); await expect(lead.getByRole('alert')).toContainText('The flag was taken off'); await expect(lead.locator('[data-words]')).toHaveCount(0);
  await a.goto('/admin/supervision'); await a.getByLabel('Why (logged)').fill('end of the test'); await submitForm(a, a.getByRole('button', { name: `Take the job away from ${boss}` })); await expect(a.locator('[data-nobody]')).toBeVisible(); expect((await lead.request.get('/expert/supervision/lead', { maxRedirects: 0 })).status()).not.toBe(200);
  for (const p of [a, b, lead, he]) await p.context().close();
});
