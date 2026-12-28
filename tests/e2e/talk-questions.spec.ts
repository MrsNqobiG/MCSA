import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { letters } from './made-up';
import { settled, signInAsDemoModerator, signInAsSyntheticExpert } from './targets';

/** F387 (BM-16, MD-28, PR-39): two men send a question ahead of a live talk, a moderator reads them without a name, the professional reads the one let through. 320 px. Synthetic people. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a question goes ahead of a talk: read first by a moderator, seen by the professional without a name, or answered with a help offer', async ({ browser, baseURL }) => {
  test.setTimeout(150_000); test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), headers = { origin: baseURL! }; await db.connect();
  const all = await Promise.all([0, 1, 2, 3].map(() => browser.newContext({ ignoreHTTPSErrors: true, baseURL, reducedMotion: 'reduce', viewport: { width: 320, height: 640 } }))), [ac, bc, pc, sc] = all;
  try {
    const p = await pc.newPage(), s = await sc.newPage(), pro = await signInAsSyntheticExpert(p); test.skip(!pro || !(await signInAsDemoModerator(s)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'ta_' + randomBytes(5).toString('hex'), bro = 'tb_' + randomBytes(5).toString('hex'), name = 'Talk ' + letters(8);
    for (const [c, handle] of [[ac, man], [bc, bro]] as const) expect((await c.request.post('/api/auth/signup', { headers, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).status()).toBe(200);
    const t = (await db.query(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record, status) SELECT id, $2, 'How to listen', now() + interval '2 days', 45, 'audio', 'A written copy', true, false, 'scheduled' FROM operational.accounts WHERE handle = $1 RETURNING id`, [pro, name])).rows[0].id;
    const e = (await db.query(`INSERT INTO operational.events (kind, title, about, host, tickets_url, starts_at, ends_at, talk_id) VALUES ('talk', $1, 'How to listen', $2, 'https://example.org/talk', now() + interval '2 days', now() + interval '2 days 45 minutes', $3) RETURNING id`, [name, pro, t])).rows[0].id as string;

    // the first man: refused words stay in the box; a lost answer is sent again and lands once
    const a = await ac.newPage(), words = `How do I listen without fixing it? ${letters(8)}`; await a.goto(`/events/on/${e}`); await a.getByRole('link', { name: 'Send a question ahead' }).click(); await expect(a).toHaveURL(/\/ask$/);
    const box = a.getByLabel('Your question'), send = a.getByRole('button', { name: 'Send my question' }); await expect(send).toBeEnabled(); await clean(a);
    await box.fill('Write to me@example.org'); await send.click(); await expect(a.getByRole('alert')).toContainText('Nothing was sent.'); await expect(box).toHaveValue('Write to me@example.org');
    await box.fill(words); await a.route('**/ask?/send', async (r) => { await r.fetch(); await r.abort(); }); await send.click(); await expect(a.getByText(/we don't know if it went through/)).toBeVisible(); await expect(box).toHaveValue(words);
    await a.unrouteAll(); await send.click(); await expect(a.getByRole('status')).toContainText('Sent. A moderator reads it first.'); await expect(box).toHaveValue(''); await expect(a.locator('[data-question="waiting"]')).toHaveCount(1); await clean(a);

    // the second man's words are heavy: help is offered while he types, and he can still send them
    const b = await bc.newPage(), heavy = `Synthetic test: ${JSON.parse(readFileSync('config/lexicon.v2.json', 'utf8')).categories.distress.en[0]} ${letters(8)}`; await b.goto(`/events/on/${e}/ask`); await b.getByLabel('Your question').fill(heavy); await expect(b.getByRole('link', { name: 'Open the help card' })).toHaveAttribute('href', '/help');
    await b.getByRole('button', { name: 'Send my question' }).click(); await expect(b.locator('[data-question="waiting"]')).toContainText(heavy);

    // the professional sees only how many wait; the moderator sees the words, never the men
    await p.goto(`/expert/talks/${e}`); await expect(p.locator('main')).toContainText('2 more wait for a moderator.'); await expect(p.locator('main')).not.toContainText(words);
    await s.goto('/moderate?why=a%20synthetic%20check'); await s.getByRole('link', { name: /^Questions for live talks/ }).click(); await expect(s.getByRole('heading', { level: 1 })).toHaveText('Questions for live talks');
    const row = (w: string) => s.locator('[data-ask]', { hasText: w }); await expect(row(words)).toBeVisible(); for (const n of [man, bro]) await expect(s.locator('main')).not.toContainText(n); await clean(s);
    await row(words).getByRole('combobox').selectOption('through'); await row(words).getByRole('button', { name: 'Save' }).click(); await expect(s.getByRole('status')).toContainText('Passed on, without his name.');
    await row(heavy).getByRole('combobox').selectOption('help'); await row(heavy).getByRole('button', { name: 'Save' }).click(); await expect(s.getByRole('status')).toContainText('He is offered help');

    await p.goto('/expert/talks'); await p.getByRole('link', { name: `Questions for ${name}` }).click(); await expect(p.getByRole('listitem').filter({ hasText: words })).toBeVisible(); for (const n of [man, bro, heavy]) await expect(p.locator('main')).not.toContainText(n); await clean(p);

    // each man reads what became of his; the notice says the same to both; the reading is in his own list
    await a.reload(); await expect(a.locator('[data-question="through"]')).toContainText('It is with the professional, without your name.');
    await b.goto('/?screen=notifs'); await expect(b.locator('main')).toContainText('The team read a question you sent.'); await b.goto(`/events/on/${e}/ask`);
    await b.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await b.reload(); const mine = b.locator('[data-question="help"]'); await expect(mine.getByRole('link', { name: 'See who you can talk to' })).toHaveAttribute('href', '/help'); await clean(b);
    await b.goto('/privacy/access'); await expect(b.locator('main')).toContainText('read a question you sent for a live talk, without your name');

    // he takes it back and the professional can't read it any more; once the talk starts there is no box
    await a.getByRole('button', { name: 'Take it back' }).click(); await expect(a.getByRole('status')).toContainText('Taken back.'); await p.reload(); await expect(p.locator('main')).toContainText('No questions yet.');
    await db.query(`UPDATE operational.events SET starts_at = now() - interval '1 minute' WHERE id = $1`, [e]); await a.reload(); await expect(a.locator('main')).toContainText('This talk takes no more questions.'); await expect(box).toHaveCount(0);
    expect((await ac.request.get('/moderate/questions?why=x')).status()).toBe(403); expect((await ac.request.get(`/expert/talks/${e}`)).status()).toBe(403);
  } finally { await Promise.all(all.map((c) => c.close())); await db.end(); }
});
