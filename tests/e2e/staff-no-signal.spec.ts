import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';
import pg from 'pg';
import { signInAsSyntheticAdmin } from './targets';

/** L991: every staff page that has a form, found in the source (so a new page is walked too): no signal, he presses, nothing goes, his words stay, and he is told. One press per form that is on the page. */
const ROOT = 'src/routes', walk = (d: string): string[] => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name.includes('[') ? [] : walk(path.join(d, e.name))) : e.name === '+page.svelte' && /method="POST"/i.test(fs.readFileSync(path.join(ROOT, d, e.name), 'utf8')) ? ['/' + d] : []));
const PAGES = ['moderate', 'staff', 'admin', 'review', 'verify'].flatMap(walk);
test('no signal on the staff pages: nothing is sent, what he typed stays, and the page says so', async ({ page }) => {
  test.setTimeout(420_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 });
  // something of each kind to decide about, so the pages of the moderators have their forms open
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const h = 'ns_' + randomBytes(4).toString('hex'), w = [...randomBytes(8)].map((x) => String.fromCharCode(97 + (x % 26))).join(''), one = async (sql: string, v: unknown[]) => (await db.query(sql, v)).rows[0].id as string;
  const man = await one(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [h]), post = (body: string, parent: string | null = null, rally = false) => one(`INSERT INTO operational.posts (account_id, room_id, body, parent_id, rally_opened_at) VALUES ($1, 'father', $2, $3, CASE WHEN $4 THEN now() - interval '3 years' END) RETURNING id`, [man, body, parent, rally]);
  const told = await post('synthetic ' + h), held = await post('synthetic held ' + h), top = await post('synthetic rally ' + h, null, true), word = await post('synthetic word ' + h, top); for (let i = 0; i < 6; i++) await post(`Join the ${w} club ${w} today and double your ${w} money in ${i} days, ask me how to start`);
  await db.query(`UPDATE operational.posts SET created_at = now() - interval '2 years' WHERE id = $1`, [word]); await db.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [held]); await db.query(`INSERT INTO operational.post_holds (post_id, kind) VALUES ($1, 'link')`, [held]);
  await db.query(`INSERT INTO operational.bans (account_id, reason, staff_note, asked_by) SELECT $1, 'synthetic', 'synthetic', id FROM operational.accounts WHERE handle = 'Mod_demo'`, [man]); await db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version) VALUES ($1, $2, 'distress', '{synthetic}', 'ns-synthetic')`, [told, man]);
  const rep = await one(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason, created_at) VALUES ((SELECT id FROM operational.accounts WHERE role = 'member' AND id <> $1 LIMIT 1), 'post', $2, 'father', 'synthetic', '2020-01-01') RETURNING id`, [man, top]);
  const MUST = ['/moderate', '/moderate/bans', '/moderate/burst', '/moderate/held', '/moderate/man', '/moderate/unchecked', `/moderate/report/${rep}`], ALL = [...new Set([...PAGES, ...MUST])];
  try {
  const sent: string[] = [], wrong: string[] = [], walked: string[] = []; page.on('requestfinished', (r) => { if (r.method() === 'POST') sent.push(new URL(r.url()).pathname); }); page.on('dialog', (d) => void d.accept());
  for (const p of ALL) {
    const res = await page.goto(p + '?why=synthetic', { waitUntil: 'networkidle' }); if (!res?.ok()) { wrong.push(`${p}: answers ${res?.status()}`); continue; }
    await page.evaluate(() => document.querySelectorAll('main details').forEach((d) => ((d as HTMLDetailsElement).open = true))); sent.length = 0; await page.context().setOffline(true);
    const forms = page.locator('main form[method="POST" i]'), n = Math.min(await forms.count(), 12);
    for (let i = 0; i < n; i++) {
      const form = forms.nth(i), name = `${p} "${(await form.locator('button').last().innerText().catch(() => '')).trim()}"`; if (!(await form.isVisible())) continue;
      const typed = await form.evaluate((el) => { const f = el as HTMLFormElement, at: string[] = []; for (const x of f.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select')) {
        if (x.type === 'hidden' || x.disabled) continue;
        if (x.type === 'checkbox' || x.type === 'radio') (x as HTMLInputElement).checked = true; else if (x instanceof HTMLSelectElement) x.selectedIndex = x.options.length - 1; else x.value = x.type === 'date' ? '2027-01-15' : x.type === 'time' ? '18:00' : x.type === 'datetime-local' ? '2027-01-15T18:00' : x.type === 'number' ? x.getAttribute('min') || '1' : x.type === 'url' ? 'https://example.org' : x.type === 'email' ? 'synthetic@example.org' : 'synthetic words';
        x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); } f.noValidate = true; for (const x of new FormData(f)) at.push(x.join('=')); return at; });
      const before = page.url(); await form.locator('button:not([type="button"])').last().click(); const said = page.getByRole('alert').filter({ hasText: /signal|didn.t answer|no answer|not sent/i }).or(page.locator('#say:not(:empty)')).first();
      if (!(await said.waitFor({ timeout: 10_000 }).then(() => true, () => false))) { wrong.push(`${name}: says nothing`); if (page.url() !== before || page.url().startsWith('chrome-error')) { wrong.push(`${name}: the page is gone`); break; } }
      const after = await form.evaluate((f) => [...new FormData(f as HTMLFormElement)].map((x) => x.join('=')), undefined, { timeout: 2_000 }).catch(() => ['the form is gone']); if (typed.some((x) => !after.includes(x))) wrong.push(`${name}: what he typed changed: ${typed.filter((x) => !after.includes(x)).join()} is ${after.join()}`);
      walked.push(name); await page.locator('[data-no-answer]').evaluateAll((all) => all.forEach((x) => x.remove()));
    }
    if (sent.length) wrong.push(`${p}: sent ${sent.join()}`); await page.evaluate(() => document.querySelectorAll('main form').forEach((f) => f.remove())).catch(() => {}); await page.context().setOffline(false); // a form that waits for signal by itself (L971) must not go now
  }
  console.log(`walked ${walked.length} forms on ${new Set(walked.map((x) => x.split(' ')[0])).size} of ${PAGES.length} pages with a form; none open on: ${PAGES.filter((p) => !walked.some((x) => x.startsWith(p + ' '))).join(' ')}`);
  // the distress review queue is the crisis builder's page and still has no guard (tests/unit/form-sends.test.ts, THEIRS). When it gets one this fails: then take these two lines out
  expect(wrong.filter((x) => x.startsWith('/review "') && x.endsWith('the page is gone')), 'the known gap').toHaveLength(1);
  expect(wrong.filter((x) => !x.startsWith('/review "'))).toEqual([]); expect(MUST.filter((p) => !walked.some((x) => x.startsWith(p + ' '))), 'pages whose forms were not open').toEqual([]);
  } finally { await page.context().setOffline(false); await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'ns-synthetic' AND account_ref = $1`, [man]); await db.query('DELETE FROM operational.bans WHERE account_id = $1', [man]); await db.query('DELETE FROM operational.reports WHERE id = $1', [rep]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [man]); await db.end(); }
});
