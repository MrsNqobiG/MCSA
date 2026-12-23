import { test, expect, type Page, type Browser } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NUMBERS } from '../e2e/lines';
import { FALSE_LINES } from '../e2e/false-lines';
import { cleanEnv } from '../../tools/demo-db.mjs';
import { A_POST, MEN, ensureMen } from '../../tools/demo-start.mjs';
import { gate } from '../../tools/demo-link.mjs';
import { seedLogPath } from '../../tools/demo-db.mjs';
import {
  DB, ENV, ORIGIN, OUT, caption, creds, cutNetwork, keep, keepAll, openOnScreen, pause, recorder, restoreNetwork, showText,
  signIn, startServer, stopServer, submit, tour, vars, workerReady
} from './rec';

/**
 * L430 (a) — one video per section of docs/submission/DEMO_SCRIPT.md, in the running order's sense, on the recording
 * server (http://localhost:4195, database mcsa_demo_evtest, synthetic accounts from the real seed). Each section is its
 * own fresh browser window(s), so each video stands alone; a section with two people has one video per window.
 * Every step a viewer sees is also asserted, so a video exists only if what it shows happened. Stopping "the server"
 * kills the real process. 1c cuts the network in software (the browser's offline switch plus every request refused):
 * it is NOT a phone in airplane mode, and the caption says so on screen.
 */
const FALSE = FALSE_LINES as RegExp[];
async function noFalseLine(page: Page) {
  const text = await page.locator('body').innerText();
  for (const re of FALSE) expect(text, `false line on screen: ${re}`).not.toMatch(re);
}
const BACKEND = path.join(OUT, 'backend');
const joiner = { handle: 'ev_join_' + randomBytes(3).toString('hex'), passphrase: 'correct horse battery staple' };
const AUDIT_LOG = process.env.EVIDENCE_AUDIT_LOG ?? 'scripts/dev/ev-audits.log';
const tag = (s: string) => `MCSA evidence · DEMO_SCRIPT ${s} · test server, synthetic data`;

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  fs.mkdirSync(BACKEND, { recursive: true });
  await startServer();
  expect(await ensureMen(ORIGIN, seedLogPath(DB))).toEqual([MEN.A, MEN.B]);
});
test.afterEach(async () => { await keepAll(); });
test.afterAll(async () => { await stopServer().catch(() => {}); });

async function expertWindow(browser: Browser, name: string, s: string) {
  const ex = await recorder(browser, name, 'desktop', tag(`${s} · expert window · Dr_Mokoena_demo, a seeded demo expert, second factor from the seed's authenticator key`));
  await signIn(ex.page, 'Dr_Mokoena_demo');
  await ex.page.goto('/expert');
  await expect(ex.page.locator('form.oncall')).toContainText('On call');
  await pause(ex.page);
  return ex;
}
async function modWindow(browser: Browser, name: string, s: string) {
  const m = await recorder(browser, name, 'desktop', tag(`${s} · moderator window · Mod_demo, a seeded demo moderator, second factor from the seed's authenticator key`));
  await signIn(m.page, 'Mod_demo');
  return m;
}

test('section 1: the help path — one tap, /help, the server stopped', async ({ browser }) => {
  const r = await recorder(browser, '1-help-path-phone', 'phone', tag('1 · a visitor, no account'));
  const p = r.page;
  await p.goto('/');
  await pause(p, 2);
  await p.locator('[data-screen-label^="A0"] [data-action="goHelp"]').click();
  await expect(p.locator(NUMBERS).first()).toBeVisible();
  await tour(p);
  await caption(p, tag('1 step 1b · one Tab press from a design screen: the help route is the first thing focused'));
  await p.goto('/?screen=home');
  await pause(p);
  await p.keyboard.press('Tab');
  await expect(p.locator('.help-first')).toBeFocused();
  await pause(p, 2);
  const res = await p.request.get('/help');
  const html = await res.text();
  const bytes = Buffer.byteLength(html);
  expect(html).not.toMatch(/<script/i);
  expect(bytes).toBeLessThanOrEqual(51_200);
  await p.goto('/help');
  await workerReady(p);
  await caption(p, tag(`1 step 2 · /help: ${bytes} bytes as served, no <script> (measured by this run)`));
  await tour(p, 'body');
  await stopServer();
  await caption(p, tag('1 step 3 · the server process is STOPPED (killed; /api/health refused). Reloading /help'));
  await pause(p);
  await p.reload();
  await expect(p.locator(NUMBERS).first()).toBeVisible();
  await expect(p.locator('a[href^="tel:"]').first()).toBeVisible();
  await tour(p, 'body');
  await startServer();
  await caption(p, tag('1 step 4 · the server is back. No number on this card has been dialled by a person yet'));
  await pause(p, 3);
  fs.writeFileSync(path.join(BACKEND, 'section1-help-size.json'), JSON.stringify({ path: '/help', bytes, script: false, measuredAt: new Date().toISOString() }, null, 2));
});

test('section 1b: a signed-in man is not safe — numbers first, Sent, the expert claims', async ({ browser }) => {
  const ex = await expertWindow(browser, '1b-expert-desktop', '1b');
  const a = await recorder(browser, '1b-manA-phone', 'phone', tag('1b · man A (ManA_demo), signed in, Crisis features on'));
  await signIn(a.page, MEN.A);
  await openOnScreen(a.page, '?screen=crisis');
  await pause(a.page, 2);
  await a.page.locator('[data-action="crisisNotSafe"]').click();
  await expect(a.page.locator(NUMBERS).first()).toBeVisible();
  await expect(a.page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 20_000 });
  await noFalseLine(a.page);
  await pause(a.page, 3);
  await expect(ex.page.locator('li.ticket.tier1')).toHaveCount(0); // the expert's screen does not update by itself
  await ex.page.getByRole('button', { name: 'Check for new tickets' }).click();
  const t = ex.page.locator('li.ticket.tier1').first();
  await expect(t).toBeVisible();
  await pause(ex.page, 2);
  await submit(ex.page, t.getByRole('button', { name: /^Claim/ }));
  await expect(ex.page.locator('li.ticket.mine').first()).toBeVisible();
  await pause(ex.page, 2);
  await submit(ex.page, ex.page.locator('li.ticket.mine').first().getByRole('button', { name: /First contact made/ }));
  await expect(ex.page.getByRole('status').first()).toContainText('first contact');
  await caption(ex.page, tag('1b · claimed, first contact recorded. No phone was alerted: no push/SMS provider is approved'));
  await pause(ex.page, 3);
});

test('section 1c: no signal (software network cut) — kept on the phone, sent when signal returns, the app opens offline', async ({ browser }) => {
  const a = await recorder(browser, '1c-no-signal-manA-phone', 'phone', tag('1c · man A, signed in · the network will be cut IN SOFTWARE, not a real phone'));
  const p = a.page;
  await signIn(p, MEN.A);
  await openOnScreen(p, '?screen=crisis');
  await openOnScreen(p, '?screen=crisis');
  await workerReady(p);
  await pause(p, 2);
  await cutNetwork(a.ctx, p);
  await caption(p, tag('1c · NETWORK CUT (browser offline switch + every request refused). Simulated: not airplane mode on a phone'));
  await pause(p, 2);
  await p.locator('[data-action="crisisNotSafe"]').click();
  await expect(p.locator(NUMBERS).first()).toBeVisible();
  await expect(p.locator('[data-host="ticket-status"]')).toContainText(/saved on this phone/i, { timeout: 30_000 });
  await noFalseLine(p);
  await pause(p, 3);
  // step 3 (a check-in while offline) is skipped, as the script says when section 3 follows: one check-in a day
  await restoreNetwork(a.ctx);
  await caption(p, tag('1c step 4 · network RESTORED (offline switch off). The line changes only when the server confirms'));
  await expect(p.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 150_000 });
  await noFalseLine(p);
  await pause(p, 4);
  await cutNetwork(a.ctx, p);
  await caption(p, tag('1c step 5 · NETWORK CUT again (software). Reload: the app opens from the phone'));
  await p.goto('/?screen=home');
  await expect(p.locator('[data-screen-label]').first()).toBeVisible();
  await pause(p, 2);
  await p.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await expect(p.locator(NUMBERS).first()).toBeVisible();
  await pause(p, 2);
  await p.goto('/help');
  await expect(p.locator(NUMBERS).first()).toBeVisible();
  await tour(p, 'body');
  await restoreNetwork(a.ctx);
  await caption(p, tag('1c · network restored. Tested here: a phone-sized Chrome with a software cut. Not tested: a real phone in airplane mode'));
  await pause(p, 3);
});

test('section 2: joining, and consent that means something', async ({ browser }) => {
  const r = await recorder(browser, '2-joining-phone', 'phone', tag('2 · a new man joins (synthetic handle)'));
  const j = r.page;
  await j.goto('/');
  await pause(j);
  await j.locator('[data-action="goRole"]').click();
  await pause(j);
  await j.locator('[data-action="goPopiaMember"]').click();
  await tour(j);
  for (const c of await j.locator('[data-action="pc.toggle"]').all()) { await c.click(); await pause(j, 0.5); }
  await j.locator('[data-action="popiaContinue"]').click();
  await expect(j.locator('.phone')).toHaveAttribute('data-screen', 'consent');
  await tour(j);
  await j.locator('[data-action="goAvatar"]').click();
  await j.fill('input[name="handle"]', joiner.handle);
  await j.fill('input[name="passphrase"]', joiner.passphrase);
  await pause(j);
  await j.locator('[data-host-screen="join"] button.primary').click();
  const codes = j.locator('[data-host-screen="codes"] .codes li');
  await expect(codes).toHaveCount(5);
  await pause(j, 2);
  const first = await codes.first().innerText();
  await j.locator('.help-badge').click();
  await expect(j.locator(NUMBERS).first()).toBeVisible();
  await pause(j, 2);
  await j.locator('[data-action="back"]').first().click();
  await expect(j.locator('[data-host-screen="codes"] .codes li').first()).toHaveText(first);
  await caption(j, tag('2 · back from HELP: the same five codes are still there'));
  await pause(j, 2);
  await j.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await j.locator('[data-host-screen="codes"] button.primary').click();
  await pause(j, 2);
  await j.locator('[data-action="goHome"]').first().click();
  await expect(j.locator('.phone')).toHaveAttribute('data-screen', 'home');
  await noFalseLine(j);
  await pause(j, 2);
});

test('section 3: a check-in, his real switches, and his data downloaded', async ({ browser }) => {
  const r = await recorder(browser, '3-checkin-consent-phone', 'phone', tag(`3 · the man who joined in section 2 (${joiner.handle})`));
  const j = r.page;
  await signIn(j, joiner.handle, joiner.passphrase);
  await openOnScreen(j, '?screen=home');
  await pause(j);
  await j.locator('[data-action="openCheckin"]').click();
  await pause(j);
  await j.locator('[data-action="m.pickAndClose"]').nth(2).click();
  await expect(j.locator('[data-action="openCheckin"]')).toContainText('Checked in');
  await pause(j, 2);
  await openOnScreen(j, '?screen=privacy');
  await expect(j.locator('[data-action="c.toggle"]')).toHaveCount(4);
  await tour(j);
  const download = j.waitForEvent('download');
  await j.locator('[data-action="downloadData"]').click();
  await j.locator('[data-host-screen="delete-export"] input[name="passphrase"]').fill(joiner.passphrase); // SG3
  await j.locator('[data-host-screen="delete-export"] button.primary').click();
  const file = await (await download).path();
  const data = JSON.parse(fs.readFileSync(file!, 'utf8'));
  expect(JSON.stringify(data)).toContain(joiner.handle);
  // the export holds his own synthetic data; the pack keeps only its shape (keys), never his check-in value
  fs.writeFileSync(path.join(BACKEND, 'section3-export-keys.json'), JSON.stringify({ topLevelKeys: Object.keys(data), at: new Date().toISOString() }, null, 2));
  await caption(j, tag('3 · his data file arrived (handle, posts, consents with their exact words, check-in, access log)'));
  await noFalseLine(j);
  await pause(j, 3);
});

test('section 1d: security — the gate, the database proofs (run after section 3)', async ({ browser }) => {
  // (1) the gate: the same code as the demo link (tools/demo-link.mjs gate()), run locally on 4196 in front of the
  // recording server, with a throwaway password made here. No tunnel: this is the gate's behaviour, not the link.
  const pw = randomBytes(12).toString('base64url');
  const g = gate(4196, 4195, pw);
  await new Promise((res) => g.once('listening', res));
  try {
    const r = await recorder(browser, '1d-security-desktop', 'desktop', tag('1d · the password gate (tools/demo-link.mjs gate(), run locally, no tunnel)'));
    const p = r.page;
    const refused = await p.goto('http://localhost:4196/');
    expect(refused?.status()).toBe(401);
    await expect(p.locator('body')).toContainText('This demo needs its password.');
    await pause(p, 3);
    await caption(p, tag('1d · the same gate, /help: opens with no password'));
    const help = await p.goto('http://localhost:4196/help');
    expect(help?.status()).toBe(200);
    await expect(p.locator(NUMBERS).first()).toBeVisible();
    await pause(p, 3);

    // (2) the database proofs: scripts/dev/security-proof.mjs on THIS database, right after section 3's check-in
    let out = '', code = 0;
    try {
      out = execFileSync(process.execPath, [`--env-file=${ENV}`, 'scripts/dev/security-proof.mjs', '--log', AUDIT_LOG, '--handle', joiner.handle], { env: cleanEnv(vars), encoding: 'utf8' });
    } catch (e) { const x = e as { stdout?: string; stderr?: string; status?: number }; out = (x.stdout ?? '') + (x.stderr ?? ''); code = x.status ?? 1; }
    const cmd = `$ node --env-file=${ENV} scripts/dev/security-proof.mjs --log ${AUDIT_LOG} --handle ${joiner.handle}`;
    fs.writeFileSync(path.join(BACKEND, 'security-proof.txt'), `${cmd}\n${out}\n(exit ${code}; run ${new Date().toISOString()} on database ${DB})\n`);
    if (fs.existsSync('test-results/security-proof.json')) fs.copyFileSync('test-results/security-proof.json', path.join(BACKEND, 'security-proof.json'));
    await showText(p, 'terminal: security-proof.mjs on the recording database (read-only)', `${cmd}\n${out}\n(exit ${code})`);
    expect(code, out).toBe(0);
  } finally { g.close(); }
});

test('section 4: two men, one feed', async ({ browser }) => {
  const a = await recorder(browser, '4-two-men-manA-phone', 'phone', tag('4 · man A posts'));
  const b = await recorder(browser, '4-two-men-manB-phone', 'phone', tag('4 · man B reads and gives Respect'));
  await signIn(a.page, MEN.A);
  await signIn(b.page, MEN.B);
  const text = 'Evidence run: took my boy to the park ' + randomBytes(2).toString('hex');
  await openOnScreen(a.page, '?screen=composer');
  await a.page.locator('textarea').first().fill(text);
  await pause(a.page);
  await a.page.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click();
  await pause(a.page);
  const saved = a.page.waitForResponse((r) => r.url().endsWith('/api/posts'));
  await a.page.locator('[data-action="share"]').click();
  expect((await saved).status()).toBe(200);
  await expect(a.page.locator('[data-screen-label="A4 Home feed"]')).toContainText(text);
  await pause(a.page, 2);
  await openOnScreen(b.page, '?screen=home');
  const feed = b.page.locator('[data-screen-label="A4 Home feed"]');
  await expect(feed).toContainText(text);
  await expect(feed).toContainText(MEN.A);
  await pause(b.page, 2);
  const respect = b.page.locator('[data-action="p.open"]', { hasText: text }).locator('xpath=..').locator('[data-action="p.respect"]');
  const reacted = b.page.waitForResponse((r) => /\/api\/posts\/[^/]+\/react$/.test(r.url()));
  await respect.click();
  expect((await reacted).status()).toBe(200);
  await pause(b.page);
  await openOnScreen(b.page, '?screen=home');
  await expect(b.page.locator('[data-action="p.open"]', { hasText: text }).locator('xpath=..').locator('[data-action="p.respect"]')).toContainText('1');
  await caption(b.page, tag('4 · after a reload: Respect 1, still his'));
  await pause(b.page, 3);
});

test('section 5: Better Man Journey — the wall, the GBV card, the human review queue', async ({ browser }) => {
  const a = await recorder(browser, '5-bmj-manA-phone', 'phone', tag('5 · man A'));
  const b = await recorder(browser, '5-bmj-manB-phone', 'phone', tag('5 · man B'));
  await signIn(a.page, MEN.A);
  await signIn(b.page, MEN.B);
  const secret = 'Evidence run: not told anyone this ' + randomBytes(2).toString('hex');
  await openOnScreen(a.page, '?screen=rooms');
  await a.page.locator('[data-action="r.open"]', { hasText: 'Better Man Journey' }).click();
  await tour(a.page);
  const join = a.page.locator('[data-action="joinRoom"]');
  if (await join.count()) { await join.click(); await pause(a.page); }
  await a.page.locator('input[placeholder="Say something, mfethu"]').fill(secret);
  const saved = a.page.waitForResponse((r) => r.url().endsWith('/api/posts'));
  await a.page.locator('[data-action="sendRoomMsg"]').click();
  expect((await saved).status()).toBe(200);
  await expect(a.page.locator('[data-screen-label="A10 Room"]')).toContainText(secret);
  await pause(a.page, 2);

  await openOnScreen(b.page, '?screen=home');
  await expect(b.page.locator('[data-screen-label="A4 Home feed"]')).not.toContainText(secret);
  await caption(b.page, tag('5 · man B: the room post is NOT on his home feed'));
  await pause(b.page, 2);
  await openOnScreen(b.page, '?screen=rooms');
  let loaded = b.page.waitForResponse((r) => /\/api\/rooms\/bmj\/posts$/.test(r.url()));
  await b.page.locator('[data-action="r.open"]', { hasText: 'Better Man Journey' }).click();
  await loaded;
  const roomB = b.page.locator('[data-screen-label="A10 Room"]');
  await expect(roomB).not.toContainText(secret);
  await caption(b.page, tag('5 · man B opened the room: still not there until he joins'));
  await pause(b.page, 2);
  const bJoin = b.page.locator('[data-action="joinRoom"]');
  if (await bJoin.count()) {
    loaded = b.page.waitForResponse((r) => /\/api\/rooms\/bmj\/posts$/.test(r.url()));
    await bJoin.click();
    await loaded;
  }
  await expect(roomB).toContainText(secret);
  await caption(b.page, tag('5 · man B joined: now he sees it'));
  await pause(b.page, 3);

  await openOnScreen(a.page, '?screen=composer');
  const gbv = "I think he hits my sister and I don't know what to do";
  await a.page.locator('textarea').first().fill(gbv);
  const screen = a.page.locator('[data-screen-label="A5 Composer + routing"]');
  await expect(screen).toContainText('If things are hard at home');
  await expect(screen).toContainText('Your post is going up either way');
  await expect(screen).not.toContainText(/flagged|tier/i);
  await pause(a.page, 3);
  await a.page.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click().catch(() => {});
  const posted = a.page.waitForResponse((r) => r.url().endsWith('/api/posts'));
  await a.page.locator('[data-action="share"]').click();
  expect((await posted).status()).toBe(200);
  await pause(a.page, 2);

  const m = await modWindow(browser, '5-review-mod-desktop', '5');
  await m.page.goto('/review');
  await pause(m.page);
  await m.page.fill('input[name="why"]', 'evidence recording: review the GBV-sorted post (synthetic)');
  await pause(m.page);
  await m.page.locator('form.why button').click();
  await expect(m.page.locator('body')).toContainText(gbv.slice(0, 20));
  await tour(m.page, 'body');
  await caption(m.page, tag('5 · /review: a word list sorted it; a person decides. No hide or remove button on this queue'));
  await pause(m.page, 3);
});

test('section 5b: the showcase documents and the empty directory', async ({ browser }) => {
  const r = await recorder(browser, '5b-showcase-desktop', 'desktop', tag('5b · documents read from the repo, as written; synthetic figures'));
  for (const f of ['docs/demo/monitoring-report.md', 'docs/demo/roster-optimisation.md']) {
    await showText(r.page, `${f} (as in the repo)`, fs.readFileSync(f, 'utf8'), 'doc');
  }
  await r.page.goto(ORIGIN + '/directory');
  await caption(r.page, tag('5b · /directory: empty on purpose until a person has dialled each number'));
  await tour(r.page, 'body');
});

test('section 5c: report, and the two queues', async ({ browser }) => {
  const b = await recorder(browser, '5c-report-manB-phone', 'phone', tag('5c · man B reports man A\'s real post'));
  await signIn(b.page, MEN.B);
  await openOnScreen(b.page, '?screen=home');
  const report = b.page.locator('[data-action="p.open"]', { hasText: A_POST }).locator('xpath=..').locator('[data-action="p.report"]');
  await report.click();
  await pause(b.page);
  await b.page.locator('[data-host-screen="report"] input').fill('evidence recording: synthetic report');
  await pause(b.page);
  await b.page.locator('[data-host-screen="report"] button.primary').click();
  await expect(b.page.locator('[data-host-screen="report"]')).toContainText('Received.');
  await pause(b.page, 2);
  const m = await modWindow(browser, '5c-moderate-mod-desktop', '5c');
  await m.page.goto('/moderate');
  await m.page.fill('input[name="why"]', 'evidence recording: report queue (synthetic)');
  await pause(m.page);
  await m.page.locator('form.why button').click();
  const item = m.page.locator('article.item', { hasText: A_POST });
  await expect(item).toBeVisible();
  await pause(m.page, 2);
  await item.locator('input[name="note"]').fill('evidence recording removal (synthetic)');
  await pause(m.page);
  await item.locator('button[value="removed"]').click();
  await expect(m.page.locator('body')).toContainText('Recorded: removed');
  await pause(m.page, 2);
  await openOnScreen(b.page, '?screen=home');
  await expect(b.page.locator('body')).not.toContainText(A_POST);
  await caption(b.page, tag('5c · the removed post is gone from his feed'));
  await pause(b.page, 3);
  await noFalseLine(m.page);
});

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 7)]);
async function newMember(p: Page, prefix: string, consents = [true, true, false, false]) {
  const handle = prefix + '_' + randomBytes(3).toString('hex');
  await p.goto('/help');
  const st = await p.evaluate(async ([h, c]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: c }) })).status, [handle, consents] as const);
  expect(st).toBe(200);
  return handle;
}

test('section 5d: an expert joins and is verified by a person; a booking; a rally; a message', async ({ browser }) => {
  const pro = await recorder(browser, '5d-expert-onboarding-phone', 'phone', tag('5d · a new professional (synthetic, made-up registration)'));
  const p = pro.page;
  const handle = 'ev_pro_' + randomBytes(3).toString('hex');
  await p.goto('/?screen=role');
  await p.locator('[data-action="goPopiaPro"]').click();
  for (const box of await p.locator('[data-action="pc.toggle"]').all()) await box.click();
  await p.getByRole('button', { name: /verify me/ }).click();
  await expect(p.locator('[data-screen-label="E1 Professional onboarding"]')).toBeVisible();
  await p.getByRole('button', { name: 'Psychologist' }).click();
  await p.getByRole('button', { name: '3–5' }).click();
  await p.getByPlaceholder('e.g. HPCSA PS 0123456').fill('SYNTHETIC 0000000');
  await pause(p);
  await p.getByRole('button', { name: 'Continue' }).click();
  await p.locator('input[name="handle"]').fill(handle);
  await p.locator('input[name="passphrase"]').fill('correct horse battery');
  await p.getByRole('button', { name: 'Create my handle' }).click();
  await p.locator('input[type="checkbox"]').check();
  await p.getByRole('button', { name: /Sharp\. Let's set you up/ }).click();
  await expect(p.locator('[data-screen-label="E2 Verify credentials"]')).toBeVisible({ timeout: 10_000 });
  for (const kind of ['Professional certificate', 'ID document', 'Proof of practice']) {
    const chooser = p.waitForEvent('filechooser');
    await p.getByRole('button', { name: new RegExp(kind) }).click();
    await (await chooser).setFiles({ name: `${kind.toLowerCase().replace(/ /g, '-')}.png`, mimeType: 'image/png', buffer: PNG });
    await expect(p.getByRole('button', { name: new RegExp(kind) })).toContainText('Attached', { timeout: 10_000 });
    await pause(p, 0.5);
  }
  await p.getByRole('button', { name: 'Submit for review' }).click();
  await expect(p.locator('[data-screen-label="E3 Verification status"]')).toBeVisible();
  await pause(p, 2);
  await p.goto('/expert');
  expect(p.url()).toContain('screen=pro3'); // the claim view is closed to a pending expert
  await caption(p, tag('5d · pending: /expert sends him back to the E3 wall'));
  await pause(p, 2);

  const m = await modWindow(browser, '5d-verify-mod-desktop', '5d');
  await m.page.goto('/verify');
  await m.page.fill('input[name="why"]', 'evidence recording: verify a synthetic professional');
  await m.page.locator('form.why button').click();
  const item = m.page.locator('li.item', { hasText: handle });
  await expect(item).toBeVisible();
  await expect(item.locator('a[href^="/api/verify/credentials/"]')).toHaveCount(3);
  await tour(m.page, 'body');
  await item.locator('input[name="note"]').fill('Evidence recording: synthetic, no council was called.');
  await pause(m.page);
  await item.getByRole('button', { name: /^Verify / }).click();
  await expect(m.page.getByRole('status')).toContainText('verified');
  await pause(m.page, 2);

  await p.goto('/signin');
  await p.locator('input[name="handle"]').fill(handle);
  await p.locator('input[name="passphrase"]').fill('correct horse battery');
  await p.locator('form button').first().click();
  await p.waitForURL(/\/mfa\/enrol/);
  await caption(p, tag('5d · verified: his sessions were signed out; now an authenticator is required for the role'));
  await pause(p, 2);
  const { enrolMfaIfAsked } = await import('../e2e/targets');
  expect(await enrolMfaIfAsked(p)).toBeTruthy();
  await p.waitForURL(/\/expert/);
  await pause(p, 2);

  // a member books him
  const mem = await recorder(browser, '5d-booking-rally-dm-member-phone', 'phone', tag('5d · a member (synthetic)'));
  const mp = mem.page;
  const member = await newMember(mp, 'ev_mem');
  await mp.goto('/?screen=experts');
  const card = mp.locator('[data-screen-label="A22 Find an expert"] button', { hasText: handle });
  await expect(card).toBeVisible({ timeout: 10_000 });
  await pause(mp);
  await card.click();
  await expect(mp.locator('[data-screen-label="A23 Expert profile"]')).not.toContainText(/SYNTHETIC 0000/);
  await pause(mp, 2);
  await mp.getByRole('button', { name: 'Book a session' }).click();
  await mp.getByRole('button', { name: 'Text' }).click();
  await mp.locator('[data-action="bd.pick"]').nth(3).click();
  await mp.getByRole('button', { name: '10:00' }).click();
  const sent = mp.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST');
  await mp.getByRole('button', { name: 'Confirm session' }).click();
  expect((await sent).status()).toBe(200);
  await pause(mp, 2);
  await p.goto('/expert');
  const row = p.locator('li.booking', { hasText: member });
  await expect(row).toBeVisible();
  await row.getByRole('button', { name: /^Confirm/ }).click();
  await expect(p.getByRole('status').first()).toContainText(/confirmed/i);
  await pause(p, 2);

  // a rally: the member asks, the moderator opens words, a brother's word is in review until shown
  const marker = 'Evidence run rally ' + randomBytes(2).toString('hex');
  await mp.goto('/?screen=composer');
  await mp.locator('textarea').first().fill(marker);
  await mp.locator('[data-action="toggleReqRally"]').click();
  await mp.locator('[data-action="r.pick"]').first().click().catch(() => {});
  const posted = mp.waitForResponse((r) => r.url().endsWith('/api/posts') && r.request().method() === 'POST');
  await mp.locator('[data-action="share"]').click();
  expect((await posted).status()).toBe(200);
  await pause(mp, 2);
  await m.page.goto('/moderate');
  await m.page.fill('input[name="why"]', 'evidence recording: rally request');
  await m.page.locator('form.why button').click();
  const rq = m.page.locator('article.rally', { hasText: marker });
  await expect(rq).toBeVisible();
  await pause(m.page);
  await rq.getByRole('button', { name: /^Open words/ }).click();
  await expect(m.page.getByRole('status').first()).toContainText(/opened/);
  await pause(m.page, 2);
  await openOnScreen(mp, '?screen=home');
  const rc = mp.locator('[data-screen-label^="A4"] [data-action="p.open"]', { hasText: marker }).first();
  await expect(rc).toBeVisible({ timeout: 10_000 });
  await rc.click();
  await expect(mp.locator('[data-screen-label="A12 Rally moment"]')).toContainText(marker);
  await pause(mp, 2);

  // a message: locked for a new man; after two room posts it opens; Report and Block on the thread
  await mp.goto('/?screen=dms');
  await expect(mp.locator('[data-screen-label="A21 DM locked"]')).toBeVisible();
  await caption(mp, tag('5d · messages: locked for a new man (A21), from the server'));
  await pause(mp, 2);
  for (const t of ['evidence two', 'evidence three']) {
    expect(await mp.evaluate(async (body) => (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body }) })).status, t)).toBe(200);
  }
  const opened = await (await mp.request.post('/api/dm', { headers: { origin: ORIGIN }, data: { handle: MEN.A } })).json();
  await mp.goto('/?screen=dms');
  await expect(mp.locator('[data-screen-label="A21 DM locked"]')).toHaveCount(0);
  if (opened.ok) {
    await mp.locator('[data-screen-label="A19 DM list"] button', { hasText: MEN.A }).click();
    const thread = mp.locator('[data-screen-label="A20 DM conversation"]');
    await expect(thread.getByRole('button', { name: 'Report' })).toBeVisible();
    await expect(thread.getByRole('button', { name: 'Block' })).toBeVisible();
    await mp.getByPlaceholder('Message').fill('howzit bra (evidence run, synthetic)');
    const dm = mp.waitForResponse((r) => /\/api\/dm\/[0-9a-f-]+$/.test(r.url()) && r.request().method() === 'POST');
    await mp.locator('[data-action="sendDm"]').click();
    expect((await dm).status()).toBe(200);
    await expect(thread).toContainText('howzit bra (evidence run, synthetic)');
  }
  fs.writeFileSync(path.join(BACKEND, 'section5d-dm-open.json'), JSON.stringify({ ok: opened.ok, reason: opened.reason ?? null, metIn: opened.metIn ?? null }, null, 2));
  await pause(mp, 3);
});

test('section 6: close — the honesty report, sections 0 and 1', async ({ browser }) => {
  const r = await recorder(browser, '6-close-desktop', 'desktop', tag('6 · docs/submission/HONESTY_REPORT.md as in the repo'));
  const text = fs.readFileSync('docs/submission/HONESTY_REPORT.md', 'utf8');
  const s2 = text.search(/^## 2\b/m);
  await showText(r.page, 'docs/submission/HONESTY_REPORT.md — sections 0 and 1', s2 > 0 ? text.slice(0, s2) : text, 'doc');
});
