import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { NUMBERS } from './lines';
import { signInAsSyntheticExpert, settled } from './targets';

/**
 * F95 — Ask an expert through the real screens (HP-20 to HP-23 for him, PR-20 and PR-21 for the professional), on the
 * store in src/lib/server/ask-expert.ts. Each step is checked in the database, not on the page alone.
 */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  await settled(page);
  // what sticks out past the screen's right edge, named, so a failure says where
  expect(await page.evaluate(() => { const w = document.documentElement.clientWidth; return document.documentElement.scrollWidth <= w ? [] : [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > w + 0.5).slice(0, 6).map((e) => `${e.tagName}.${e.className} ${(e.textContent ?? '').trim().slice(0, 24)}`); }), page.url()).toEqual([]);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = (p: Page, h: string) => p.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);
const send = (page: Page) => Promise.all([page.waitForLoadState('load'), page.getByRole('button', { name: 'Send question' }).click()]);

test('signed out: the numbers and a way to sign in, help first; no form, and the professional\'s pages are closed', async ({ page }) => {
  await page.goto('/ask-expert');
  await expect(page.locator('main[data-screen-code="HP-20"]')).toContainText('This is not for right now.');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send question' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await clean(page);
  for (const path of ['/ask-expert/mine', '/ask-expert/sent', '/ask-expert/0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await clean(page);
  }
  expect((await page.goto('/expert/questions'))?.status()).toBeGreaterThanOrEqual(400);
  expect((await page.goto('/expert/questions/0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b'))?.status()).toBeGreaterThanOrEqual(400);
});

test('he asks the professional he picks; that professional opens it and answers once; he reads it, takes one back, and takes his yes back', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(240_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  await db.connect();
  const tag = randomBytes(4).toString('hex'), me = `aq_${tag}`, other = `ar_${tag}`;
  const WORDS = `Synthetic question ${tag}: is it normal to sleep badly for a month?`, ANSWER = `Synthetic answer ${tag}: it is common; here is what to try first.`;
  const rows = async () => (await db.query(
    `SELECT q.id, q.answered_at, q.withdrawn_at, q.question_enc, q.answer_enc, q.pro_type FROM clinical.expert_questions q WHERE q.asked_by = (SELECT id FROM operational.accounts WHERE handle = $1) ORDER BY q.asked_at`, [me])).rows;
  const yes = async () => (await db.query(
    `SELECT granted FROM operational.consent_records WHERE purpose = 'ask_expert' AND account_id = (SELECT id FROM operational.accounts WHERE handle = $1) ORDER BY id DESC LIMIT 1`, [me])).rows[0]?.granted ?? null;
  const exCtx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
  const otherCtx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
  try {
    const ex = await exCtx.newPage();
    const pro = await signInAsSyntheticExpert(ex);
    test.skip(!pro, 'NO VERIFIED PROFESSIONAL — this test DID NOT RUN');
    // the synthetic professional signs up as a counsellor, who can't be asked: make him one of the four kinds (test database only)
    await db.query(`UPDATE operational.expert_profiles SET profession = 'Psychologist' WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [pro]);

    await page.goto('/help'); expect(await join(page, me)).toBe(200);
    // a member is not let into the professional's pages
    expect((await page.goto('/expert/questions'))?.status()).toBe(403);

    // HP-20: no tick, so nothing is sent, his words come back, and no yes is recorded
    await page.goto('/ask-expert');
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    await clean(page);
    await page.getByRole('radio', { name: new RegExp(pro as string) }).check();
    await page.getByLabel('Your question', { exact: true }).fill(WORDS);
    await send(page);
    await expect(page.getByRole('alert')).toContainText('tick the box that says yes first');
    await expect(page.getByLabel('Your question', { exact: true })).toHaveValue(WORDS);
    await expect(page.getByRole('radio', { name: new RegExp(pro as string) })).toBeChecked();
    expect(await rows()).toHaveLength(0);
    expect(await yes()).toBeNull();
    await clean(page);

    // no signal: nothing is sent and his words stay
    await page.getByRole('checkbox', { name: /Yes, send my question/ }).check();
    await page.context().setOffline(true);
    await page.getByRole('button', { name: 'Send question' }).click();
    await expect(page.locator('#ask-offline')).toContainText('Not sent: your phone has no signal.');
    await expect(page.locator('#ask-offline')).toBeFocused();
    await expect(page.getByLabel('Your question', { exact: true })).toHaveValue(WORDS);
    await page.context().setOffline(false);
    expect(await rows()).toHaveLength(0);

    // with his yes: sent, saved sealed, and the yes is on record
    await send(page);
    await expect(page).toHaveURL(/\/ask-expert\/sent\?id=/);
    await expect(page.locator('main[data-screen-code="HP-21"][data-sent="yes"]')).toContainText(`Sent to ${pro} (Psychologist)`);
    await clean(page);
    let all = await rows();
    expect(all).toHaveLength(1);
    expect(all[0].pro_type).toBe('psychologist');
    expect(all[0].answered_at).toBeNull();
    expect(Buffer.from(all[0].question_enc).toString('latin1')).not.toContain(tag); // sealed, not plain
    expect(await yes()).toBe(true);
    const first = all[0].id as string;

    // dark, with his text at twice the size: the ask form, the sent page and his list still fit and pass
    await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
    for (const path of ['/ask-expert', `/ask-expert/${first}`, '/ask-expert/mine']) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.evaluate(() => { document.documentElement.setAttribute('data-access-text', '2'); document.documentElement.style.setProperty('--access-text', '2'); });
      await clean(page);
    }
    await page.evaluate(() => localStorage.removeItem('mcsa.theme.v1'));

    // a second question to the same kind while one waits: refused, and said as it is
    await page.goto('/ask-expert');
    await expect(page.locator('main')).toContainText('You have a question waiting with a Psychologist');
    await page.getByRole('radio', { name: new RegExp(pro as string) }).check();
    await page.getByLabel('Your question', { exact: true }).fill('Synthetic second question');
    await page.getByRole('checkbox', { name: /Yes, send my question/ }).check();
    await send(page);
    await expect(page.getByRole('alert')).toContainText('you already have a question waiting with this kind of professional');
    await expect(page.getByLabel('Your question', { exact: true })).toHaveValue('Synthetic second question');
    expect(await rows()).toHaveLength(1);

    // HP-23 and HP-22 while it waits
    await page.goto('/ask-expert/mine');
    await expect(page.locator('main[data-screen-code="HP-23"]')).toContainText('1 of 3 waiting');
    await expect(page.locator('[data-empty="answered"]')).toBeVisible();
    await clean(page);
    await page.getByRole('link', { name: new RegExp(`To ${pro}`) }).click();
    await expect(page.locator('main[data-screen-code="HP-22"][data-state="waiting"]')).toContainText(WORDS);
    await clean(page);

    // another man cannot see it
    const o = await otherCtx.newPage();
    await o.goto('/help'); expect(await join(o, other)).toBe(200);
    await o.goto(`/ask-expert/${first}`);
    await expect(o.locator('main[data-state="none"]')).toContainText("That question isn't here.");
    await expect(o.locator('body')).not.toContainText(tag);

    // PR-20, PR-21: the list has no words; loading the page opens nothing; Open shows it; one answer
    await ex.goto('/expert/questions');
    await expect(ex.locator('main[data-screen-code="PR-20"]')).toContainText('waiting, oldest first');
    await expect(ex.locator('body')).not.toContainText(tag);
    await clean(ex);
    await ex.goto(`/expert/questions/${first}`);
    await expect(ex.locator('main[data-screen-code="PR-21"]')).toContainText("You don't see who asked.");
    await expect(ex.locator('body')).not.toContainText(tag);
    await expect(ex.locator('body')).not.toContainText(me);
    await clean(ex);
    await Promise.all([ex.waitForLoadState('load'), ex.getByRole('button', { name: 'Open the question' }).click()]);
    await expect(ex.locator('[data-question]')).toHaveText(WORDS);
    await expect(ex.locator('body')).not.toContainText(me);
    await clean(ex);
    const logged = async () => (await db.query(`SELECT event_type FROM audit.log WHERE meta::text LIKE '%' || $1 || '%' ORDER BY event_type`, [first])).rows.map((r) => r.event_type);
    expect(await logged()).toEqual(['question.asked', 'question.decrypt']); // the opening is on record; loading the page twice above was not one
    await ex.getByLabel('Your answer').fill(ANSWER);
    await Promise.all([ex.waitForLoadState('load'), ex.getByRole('button', { name: 'Send answer' }).click()]);
    await expect(ex.getByRole('status')).toContainText("Answer sent. He gets a notice. It can't be changed.");
    all = await rows();
    expect(all[0].answered_at).not.toBeNull();
    expect(await logged()).toEqual(['question.answered', 'question.asked', 'question.decrypt']);
    expect((await db.query(`SELECT 1 FROM audit.log WHERE meta::text LIKE '%' || $1 || '%'`, [tag])).rowCount).toBe(0); // no words in the audit log
    expect(Buffer.from(all[0].answer_enc).toString('latin1')).not.toContain(tag);
    // it has left his list, and its page opens nothing more
    await ex.goto(`/expert/questions/${first}`);
    await expect(ex.getByRole('button', { name: 'Open the question' })).toHaveCount(0);

    // he reads the answer
    await page.goto('/ask-expert/mine');
    await page.getByRole('link', { name: new RegExp(`Answer from ${pro}`) }).click();
    await expect(page.locator('main[data-state="answered"] [data-answer]')).toHaveText(ANSWER);
    await expect(page.getByRole('button', { name: 'Take my question back' })).toHaveCount(0); // an answered one stays as a record
    await clean(page);

    // with that one answered he may ask the same kind again; then he takes it back and its words are removed
    await page.goto('/ask-expert');
    await page.getByRole('radio', { name: new RegExp(pro as string) }).check();
    await page.getByLabel('Your question', { exact: true }).fill(`Synthetic follow-up ${tag}`);
    await page.getByRole('checkbox', { name: /Yes, send my question/ }).check();
    await send(page);
    await expect(page).toHaveURL(/\/ask-expert\/sent\?id=/);
    await page.getByRole('link', { name: 'See my question, or take it back' }).click();
    await Promise.all([page.waitForLoadState('load'), page.getByRole('button', { name: 'Take my question back' }).click()]);
    await expect(page).toHaveURL(/\/ask-expert\/mine\?done=taken/);
    await expect(page.getByRole('status')).toContainText('Taken back.');
    all = await rows();
    expect(all).toHaveLength(2);
    expect(all[1].withdrawn_at).not.toBeNull();
    expect(all[1].question_enc).toBeNull();

    // a third waits; he takes his yes back: the waiting one is taken back, the yes is recorded as no, and the
    // professional can no longer open even the one he answered
    await page.goto('/ask-expert');
    await page.getByRole('radio', { name: new RegExp(pro as string) }).check();
    await page.getByLabel('Your question', { exact: true }).fill(`Synthetic third ${tag}`);
    await page.getByRole('checkbox', { name: /Yes, send my question/ }).check();
    await send(page);
    await expect(page).toHaveURL(/\/ask-expert\/sent\?id=/);
    await page.goto('/ask-expert/mine');
    await Promise.all([page.waitForLoadState('load'), page.getByRole('button', { name: 'Take back my yes and my waiting questions' }).click()]);
    await expect(page).toHaveURL(/done=stopped/);
    await expect(page.getByRole('status')).toContainText('Your yes is taken back');
    await expect(page.getByRole('button', { name: 'Take back my yes and my waiting questions' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: new RegExp(`Answer from ${pro}`) })).toBeVisible(); // he keeps his answer
    all = await rows();
    expect(all[2].withdrawn_at).not.toBeNull();
    expect(all[2].question_enc).toBeNull();
    expect(await yes()).toBe(false);
    await ex.goto('/expert/questions');
    await expect(ex.locator('body')).not.toContainText(tag);
    expect(await ex.evaluate(async (id) => (await fetch(`/expert/questions/${id}?/open`, { method: 'POST', headers: { accept: 'text/html' }, body: new URLSearchParams() })).status, first)).toBe(404);
  } finally {
    await exCtx.close(); await otherCtx.close(); await db.end();
  }
});
