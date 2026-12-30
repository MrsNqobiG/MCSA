import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters } from './made-up';
import { settled } from './targets';

/** F475 (HP-22, HP-23) — the professional he asked is gone: his page says that no answer is coming, not "waiting", and he can ask another one of the same kind. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
test('the one he asked has left: he is not told to wait, he takes the question back, and somebody else gets the next one', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const made: string[] = [];
  const pro = async () => { const h = 'al_' + letters(), id = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified') RETURNING id`, [h])).rows[0].id; made.push(id); await db.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Psychologist', '6–10', ARRAY['English'])`, [id]); return { h, id }; };
  try {
    const [gone, next] = [await pro(), await pro()], me = 'am_' + letters();
    const r = await page.request.post('/api/auth/signup', { data: { handle: me, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, true, false] }, headers: { origin: BASE } }); expect(r.status()).toBe(200);
    const ask = async (h: string) => { await page.goto('/ask-expert'); await page.getByRole('radio', { name: h }).check(); await page.getByLabel('Your question', { exact: true }).fill('Synthetic question: where do I begin?'); await page.getByRole('checkbox', { name: 'Yes, send my question' }).check(); await page.getByRole('button', { name: 'Send question' }).click(); };
    await ask(gone.h); await page.waitForURL(/ask-expert\/sent/);
    const mine = (await db.query('SELECT q.id FROM clinical.expert_questions q WHERE q.expert_ref = $1', [gone.id])).rows[0].id; await page.goto(`/ask-expert/${mine}`); await expect(page.locator('main')).toContainText("Waiting for an answer. We can't say how soon it comes.");
    await db.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE id = $1`, [gone.id]);
    await ask(next.h); await expect(page.getByRole('alert')).toContainText('you already have a question waiting with this kind of professional'); // why it matters that he hears of it
    await page.goto('/ask-expert/mine'); await page.getByRole('link', { name: 'a professional who has left MCSA' }).click();
    await expect(page.getByRole('status')).toHaveText('This professional can’t answer any more, so no answer is coming. Take the question back, then ask someone else.'); await expect(page.locator('main')).not.toContainText('Waiting for an answer');
    await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    await page.getByRole('button', { name: 'Take my question back' }).click(); await expect(page.getByRole('status')).toContainText('Taken back.');
    await ask(next.h); await page.waitForURL(/ask-expert\/sent/); expect((await db.query('SELECT 1 FROM clinical.expert_questions WHERE expert_ref = $1 AND withdrawn_at IS NULL', [next.id])).rowCount).toBe(1);
  } finally { await db.query('DELETE FROM clinical.expert_questions WHERE expert_ref = ANY($1)', [made]); await db.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [made]); await db.end(); }
});
