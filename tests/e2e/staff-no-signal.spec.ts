import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';
import training from '../../config/moderator-training.v0.json' with { type: 'json' };

/** L991: every staff page that has a form, found in the source (so a new page is walked too): no signal, he presses, nothing goes, his words stay, and he is told. One press per form that is on the page. */
const ROOT = 'src/routes', walk = (d: string): string[] => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name.includes('[') ? [] : walk(path.join(d, e.name))) : e.name === '+page.svelte' && /method="POST"/i.test(fs.readFileSync(path.join(ROOT, d, e.name), 'utf8')) ? ['/' + d] : []));
const PAGES = ['moderate', 'staff', 'admin', 'review', 'verify'].flatMap(walk);
/** Opens each page, cuts the signal, fills in and presses every form on it, and says what went wrong. */
async function press(page: Page, pages: string[], first?: (path: string) => Promise<unknown>) {
  const sent: string[] = [], wrong: string[] = [], walked: string[] = []; page.on('requestfinished', (r) => { if (r.method() === 'POST') sent.push(new URL(r.url()).pathname); }); page.on('dialog', (d) => void d.accept());
  for (const p of pages) {
    const res = await page.goto(p + (p.includes('?') ? '&' : '?') + 'why=synthetic', { waitUntil: 'networkidle' }); if (!res?.ok()) { wrong.push(`${p}: answers ${res?.status()}`); continue; } await first?.(p); // what he does there while there is still signal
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
  return { wrong, walked };
}
test('no signal on the staff pages: nothing is sent, what he typed stays, and the page says so', async ({ page, browserName }) => {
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
  const { wrong, walked } = await press(page, ALL);
  console.log(`walked ${walked.length} forms on ${new Set(walked.map((x) => x.split(' ')[0])).size} of ${PAGES.length} pages with a form; nothing to press without the entries of the next test on: ${PAGES.filter((p) => !walked.some((x) => x.startsWith(p + ' '))).join(' ')}`);
  // the distress review queue is the crisis builder's page and still has no guard (tests/unit/form-sends.test.ts, THEIRS). When it gets one this fails: then take this list out, and the filter below it
  // Each browser has its own fault, seen in each on 31 Dec 2026: Chromium and Firefox lose the page; WebKit keeps the page and his words, and says nothing. One turning into the other fails here too
  const review = [...new Set(wrong.filter((x) => x.startsWith('/review "')).map((x) => x.slice(x.indexOf('": ') + 3)))];
  expect(review, 'the known gap').toEqual(browserName === 'webkit' ? ['says nothing'] : ['says nothing', 'the page is gone']);
  expect(wrong.filter((x) => !x.startsWith('/review "'))).toEqual([]); expect(MUST.filter((p) => !walked.some((x) => x.startsWith(p + ' '))), 'pages whose forms were not open').toEqual([]);
  } finally { await page.context().setOffline(false); await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'ns-synthetic' AND account_ref = $1`, [man]); await db.query('DELETE FROM operational.bans WHERE account_id = $1', [man]); await db.query('DELETE FROM operational.reports WHERE id = $1', [rep]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [man]); await db.end(); }
});

test('the staff pages that open only when something waits: each is given a synthetic entry, and nothing typed there is lost without signal', async ({ page, browser, baseURL }) => {
  test.setTimeout(420_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 });
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const headers = { origin: baseURL! }, t = randomBytes(4).toString('hex'), one = async (sql: string, v: unknown[]) => (await db.query(sql, v)).rows[0].id as string;
  const handle = (await (await page.request.get('/api/me')).json()).handle as string, me = await one('SELECT id FROM operational.accounts WHERE handle = $1', [handle]), mod = await one(`SELECT id FROM operational.accounts WHERE handle = 'Mod_demo'`, []);
  const [pc, mc] = await Promise.all([0, 1].map(() => browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } })));
  const post = async (path: string, form: Record<string, string>) => { const r = await page.request.post(path, { headers: { ...headers, accept: 'text/html' }, form }); expect(r.ok(), `${path} ${r.status()}`).toBeTruthy(); return r.url(); }; // the app's own forms, wherever the words are kept encrypted
  const people: string[] = [], incidents: string[] = []; let goodbye = '', quarterly = '';
  try {
    // a professional with a talk to plan, one who waits to be checked, and a man who wrote to the team
    const pro = await one(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified') RETURNING id`, ['nsp_' + t]); people.push(pro);
    await db.query(`INSERT INTO operational.pro_talks (author_id, title, about, starts_at, minutes, kind, words_plan, questions, may_record) VALUES ($1, $2, 'A synthetic talk', now() + interval '9 days', 60, 'audio', 'A copy', true, false)`, [pro, 'Synthetic ' + t]);
    const p = await pc.newPage(), waits = 'nsv_' + t; await p.goto('/signin');
    expect(await p.evaluate(async (h) => {
      const j = (path: string, b: unknown) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
      await j('/api/auth/signup', { handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }); await j('/api/expert/notice', { wording: (await (await fetch('/api/expert/notice')).json()).wording });
      return (await j('/api/expert/profile', { profession: 'Counsellor', years: '3–5', registration: 'SYNTHETIC 0000', languages: ['English'] })).status; }, waits)).toBe(200);
    const pending = await one('SELECT id FROM operational.accounts WHERE handle = $1', [waits]); people.push(pending); await db.query(`UPDATE operational.expert_profiles SET submitted_at = '2020-01-01' WHERE account_id = $1`, [pending]);
    expect((await mc.request.post('/api/auth/signup', { headers, data: { handle: 'nsm_' + t, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); const man = await one('SELECT id FROM operational.accounts WHERE handle = $1', ['nsm_' + t]); people.push(man);
    const wrote = await mc.newPage(); await wrote.goto('/settings/contact'); await wrote.getByRole('radio', { name: "Something's broken" }).check(); await wrote.getByRole('textbox', { name: 'Tell us what happened' }).fill('synthetic ' + t); await wrote.getByRole('button', { name: 'Send', exact: true }).click(); await expect(wrote.locator('main li')).toContainText('Waiting for a person.');
    // a post somebody else decided about, a goodbye, a report for the public, a pause on opening private things
    const his = await one(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [man, 'synthetic ' + t]);
    await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason, status, decided_by, decided_at, decision_note) VALUES ($1, 'post', $2, 'father', 'synthetic', 'kept', $3, now(), 'synthetic')`, [pro, his, mod]);
    goodbye = await one(`INSERT INTO operational.goodbye_answers (body) VALUES ($1) RETURNING id`, ['synthetic ' + t]); quarterly = await one(`INSERT INTO operational.transparency_reports (quarter, figures, sent_by) VALUES ('2019-Q1', '{}', $1) RETURNING id`, [mod]);
    await db.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 1)`, [pro]);
    // three incidents: nothing decided yet, a breach nobody is told about, and one that is closed
    const now = new Date(Date.now() + 2 * 3_600_000 - 60_000).toISOString().slice(0, 16); for (const k of ['first', 'second', 'third']) incidents.push(new URL(await post('/admin/incidents?/open', { title: `synthetic ${k} ${t}`, started: now })).searchParams.get('id')!);
    const [first, second, third] = incidents, facts = { happened: 'synthetic', stores: 'operational', men: '', done: 'synthetic', todo: 'synthetic' };
    for (const id of [first, second]) { await post(`/admin/incidents?id=${id}&/data`, { id, data: 'maybe' }); await post(`/admin/incidents/breach?id=${id}&/facts`, { id, box: 'facts', ...facts }); } await post(`/admin/incidents/breach?id=${second}&/decide`, { id: second, box: 'decide', say: 'breach', words: 'synthetic' });
    await post(`/admin/incidents?id=${third}&/data`, { id: third, data: 'no' }); await post(`/admin/incidents?id=${third}&/close`, { id: third, words: 'synthetic' });
    // his own pages: a shift planned, a shift going on with an answer in it, a practice run, all parts of the training done, a role that ended
    await db.query(`INSERT INTO operational.rota_shifts (account_id, duty, starts_at, ends_at) VALUES ($1, 'moderator', now() + interval '1 day', now() + interval '27 hours')`, [me]); await db.query('INSERT INTO operational.staff_shifts (account_id) VALUES ($1)', [me]); await post('/staff/shift/care?/say', { how: 'heavy' });
    await db.query('INSERT INTO operational.practice_runs (account_id, same, of_all) VALUES ($1, 1, 2)', [me]); await db.query('INSERT INTO operational.staff_training (account_id, done) VALUES ($1, $2) ON CONFLICT (account_id) DO UPDATE SET done = $2', [me, training.parts.map((x) => x.id)]);
    await db.query(`INSERT INTO operational.role_removals (account_id, was, reason, removed_by) VALUES ($1, 'moderator', 'synthetic', $2)`, [me, mod]);

    const MUST = ['/staff/look-again?read', '/admin/goodbyes', '/admin/incidents/breach?id=' + first, '/admin/incidents/breach?id=' + second, ...incidents.map((id) => '/admin/incidents?id=' + id), '/verify', '/staff/ended', '/staff/practice', '/staff/practice?a=' + 'k'.repeat(60), '/staff/rota', '/staff/shift/care', '/staff/training', '/staff/training?part=' + training.parts[0].id, '/admin/contact', '/admin/decrypt', '/admin/talks', '/admin/transparency'];
    const { wrong, walked } = await press(page, MUST); console.log(`walked ${walked.length} forms: ${walked.join(' | ')}`);
    expect(wrong).toEqual([]); expect(MUST.filter((x) => !walked.some((w) => w.startsWith(x + ' "'))), 'pages whose forms were not open').toEqual([]);
    // a break he takes is a press of its own, and nobody but a moderator on shift sees the page this way
    await db.query(`UPDATE operational.staff_shifts SET rest_until = now() + interval '10 minutes' WHERE account_id = $1`, [me]); const rest = await press(page, ['/staff/shift/care']); expect(rest.wrong).toEqual([]); expect(rest.walked.join()).toContain("I'm back");
  } finally {
    await page.context().setOffline(false); await db.query('DELETE FROM operational.incidents WHERE id = ANY($1)', [incidents]); await db.query('DELETE FROM operational.goodbye_answers WHERE id::text = $1', [goodbye]); await db.query('DELETE FROM operational.transparency_reports WHERE id::text = $1', [quarterly]);
    await db.query('DELETE FROM operational.staff_holds WHERE account_id = ANY($1)', [people]); await db.query('DELETE FROM operational.reports WHERE reporter_account_id = ANY($1)', [people]); await db.query('DELETE FROM operational.accounts WHERE id = ANY($1)', [people]); await db.query('DELETE FROM operational.staff_shifts WHERE account_id = $1', [me]); await db.end(); await Promise.all([pc, mc].map((c) => c.close()));
  }
});

test('the staff pages with an id in the address, where a decision, a note or an answer is typed: nothing is lost without signal', async ({ page, browser, baseURL }) => {
  test.setTimeout(420_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await page.setViewportSize({ width: 320, height: 640 });
  const ctx = () => browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } }), [pc, mc] = await Promise.all([ctx(), ctx()]), ex = await pc.newPage(), pro = await signInAsSyntheticExpert(ex);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const headers = { origin: baseURL!, accept: 'text/html' }, t = randomBytes(4).toString('hex'), one = async (sql: string, v: unknown[]) => (await db.query(sql, v)).rows[0].id as string;
  const people: string[] = [], lessons: string[] = [], partners: string[] = [], studies: string[] = [], T = 'synthetic ' + t; let outside = '', invite = '';
  try {
    if (!pro) throw new Error('no synthetic professional could sign in');
    const him = await one('SELECT id FROM operational.accounts WHERE handle = $1', [pro]), me = await one('SELECT id FROM operational.accounts WHERE handle = $1', [(await (await page.request.get('/api/me')).json()).handle]), mod = await one(`SELECT id FROM operational.accounts WHERE handle = 'Mod_demo'`, []); people.push(him);
    expect((await mc.request.post('/api/auth/signup', { headers, data: { handle: 'nsi_' + t, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); const man = await one('SELECT id FROM operational.accounts WHERE handle = $1', ['nsi_' + t]); people.push(man);
    const other = await one(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified') RETURNING id`, ['nso_' + t]); people.push(other);
    // lessons at each step: a professional's, and a partner's typed in by the team
    const lesson = async (author: string | null, status: string) => { const id = await one(`INSERT INTO operational.pro_lessons (author_id, partner, title, body, sources, goals, status, signed_at, live_at) VALUES ($1, $2, $3, $4, 'synthetic', '{}', $5, now(), CASE WHEN $5 = 'live' THEN now() END) RETURNING id`, [author, author ? null : T, T, 'synthetic '.repeat(60), status]); lessons.push(id); return id; };
    const agreed = await lesson(other, 'approved'), live = await lesson(other, 'live'), typed = await lesson(null, 'draft'), mine = await lesson(him, 'draft'), sent = await lesson(him, 'waiting'), look = await lesson(other, 'waiting');
    // partners: one typed in by the team, one that signed in and waits, one on the list, one taken off
    const partner = async (account: string | null, status: string) => { const id = await one(`INSERT INTO operational.partners (account_id, name, kind, offer, cost, province, languages, body, status, checked_who, checked_body, note, agreed_at, trained_at, decided_at) VALUES ($1, $2, 'synthetic', 'synthetic', 'Free', 'Gauteng', '{English}', 'synthetic', $3, CASE WHEN $3 = 'draft' THEN '' ELSE 'synthetic' END, 'synthetic', 'synthetic', now(), now(), now()) RETURNING id`, [account, T, status]); partners.push(id); return id; };
    const signs = await one(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, ['nsq_' + t]); people.push(signs); const listed = [await partner(null, 'draft'), await partner(signs, 'waiting'), await partner(null, 'live'), await partner(null, 'off')];
    // studies: his own draft, another admin's draft to open, one that runs; and code from researchers at each step
    const study = async (tier: string, status: string, by: string) => { const id = await one(`INSERT INTO operational.studies (tier, title, about, collects, ethics_by, ethics_ref, checked_how, status, made_by, opened_at) VALUES ($1, $2, 'x', 'x', 'x', 'x', 'x', $3, $4, CASE WHEN $3 <> 'draft' THEN now() END) RETURNING id`, [tier, T, status, by]); studies.push(id); return id; };
    const plans = [await study('C', 'draft', me), await study('B', 'draft', mod), await study('C', 'open', mod), await study('B', 'open', mod)], runs: string[] = [];
    await db.query(`INSERT INTO operational.study_findings (study_id, quarter, found, did, made_by) VALUES ($1, '2020-Q1', 'synthetic', 'synthetic', $2)`, [plans[2], mod]);
    for (const state of ['submitted', 'running', 'checking']) runs.push(await one(`INSERT INTO operational.research_requests (study_id, code_hash, team, state, question, code, sent_at, method, rows, checked_by, runs_out_at) VALUES ($1, $2, 'synthetic', $3, 'synthetic', 'select 1', now(), 'synthetic', '[]', $4, now() + interval '9 days') RETURNING id`, [plans[3], randomBytes(16).toString('hex'), state, mod]));
    // what is kept encrypted goes in through the app's own forms: a question to him, his request for old words, something to report outside, an invite
    await db.query(`UPDATE operational.expert_profiles SET profession = 'Psychologist' WHERE account_id = $1`, [him]);
    expect((await mc.request.post('/ask-expert', { headers, form: { to: pro, text: T, yes: 'on', ref: '' } })).url()).toContain('/ask-expert/sent'); const question = await one('SELECT id FROM clinical.expert_questions WHERE asked_by = $1', [man]);
    const words = await one(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [man, T]); await db.query('INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $2, $3)', [words, man, 'before ' + T]);
    expect((await pc.request.post('/expert/edits', { headers, form: { post: words, reason: T } })).url()).toContain('sent'); const ask = await one('SELECT id FROM operational.edit_asks WHERE account_id = $1', [him]);
    expect((await page.request.post('/moderate/outside', { headers, form: { kind: 'child', facts: T } })).ok()).toBeTruthy(); outside = await one('SELECT id FROM operational.outside_reports WHERE noted_by = $1 ORDER BY noted_at DESC LIMIT 1', [me]);
    const made = await (await page.request.post('/admin/invites?/make', { headers, form: { reason: T } })).text(); invite = new RegExp('/staff/join/([^<"\\s]+)').exec(made)![1];

    const ADMIN = [`/staff/join/${invite}`, `/admin/lessons/${agreed}`, `/admin/lessons/${live}`, `/admin/lessons/partner/${typed}`, ...listed.map((x) => '/admin/partners/' + x), ...plans.map((x) => '/admin/studies/' + x), ...runs.map((x) => '/admin/studies/request/' + x), `/moderate/edits/${ask}`, `/moderate/outside/${outside}`];
    const PRO = [`/expert/lessons/${mine}`, `/expert/lessons/${sent}`, `/expert/lessons/${look}`, `/expert/questions/${question}`]; await ex.setViewportSize({ width: 320, height: 640 });
    // a new page with an id and a form has to join the lists above. /moderate/report is walked in the first test; opening a man's name and area for a booking types nothing
    const all = (d: string): string[] => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path.join(d, e.name)) : d.includes('[') && e.name === '+page.svelte' && /method="POST"/i.test(fs.readFileSync(path.join(ROOT, d, e.name), 'utf8')) ? ['/' + d] : []));
    const here = (route: string) => [...ADMIN, ...PRO].some((x) => new RegExp(`^${route.replace(/\[[^\]]+\]/g, '[^/]+')}$`).test(x)); expect(['moderate', 'staff', 'admin', 'review', 'verify', 'expert'].flatMap(all).filter((r) => !here(r)).sort(), 'not walked').toEqual(['/expert/bookings/[id]', '/moderate/report/[id]']);
    const a = await press(page, ADMIN), b = await press(ex, PRO, (at) => (at.includes('/questions/') ? ex.getByRole('button', { name: 'Open the question' }).click().then(() => expect(ex.locator('[data-question]')).toBeVisible()) : Promise.resolve()));
    const walked = [...a.walked, ...b.walked]; console.log(`walked ${walked.length} forms: ${walked.map((x) => x.replace(/[0-9a-f-]{36}/, 'id')).join(' | ')}`);
    expect([...a.wrong, ...b.wrong]).toEqual([]); expect([...ADMIN, ...PRO].filter((x) => !walked.some((w) => w.startsWith(x + ' "'))), 'pages whose forms were not open').toEqual([]);
  } finally {
    await page.context().setOffline(false); await pc.setOffline(false); const gone = (table: string, ids: string[]) => db.query(`DELETE FROM operational.${table} WHERE id::text = ANY($1)`, [ids]);
    await db.query('DELETE FROM clinical.expert_questions WHERE asked_by = ANY($1)', [people]); await gone('pro_lessons', lessons); await gone('partners', partners); await gone('studies', studies); await gone('outside_reports', [outside]); await db.query('DELETE FROM operational.staff_invites WHERE reason = $1', [T]); await gone('accounts', people); await db.end(); await Promise.all([pc.close(), mc.close()]);
  }
});
