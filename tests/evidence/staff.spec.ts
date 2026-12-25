import { test, expect, type Browser } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { NUMBERS } from '../e2e/lines';
import { A_POST, MEN, ensureMen } from '../../tools/demo-start.mjs';
import { seedLogPath } from '../../tools/demo-db.mjs';
import { DB, ORIGIN, caption, keepAll, pause, recorder, signIn, startServer, stopServer, submit, tour } from './rec';

/**
 * L430 (c) — the staff side, desktop-sized, each signed in through /signin and the real second factor (/mfa, a TOTP
 * code from the seed's authenticator key): the expert claim view, the moderator's queues (/moderate, /review) and expert
 * verification (/verify). The work in each queue is made first by synthetic members in windows that are not recorded.
 */
const tag = (s: string) => `MCSA evidence · staff · ${s} · test server, synthetic data`;
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 7)]);

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => { await startServer(); await ensureMen(ORIGIN, seedLogPath(DB)); });
test.afterEach(async () => { await keepAll(); });
test.afterAll(async () => { await stopServer().catch(() => {}); });

async function quiet(browser: Browser) {
  const c = await browser.newContext({ baseURL: ORIGIN });
  return { c, p: await c.newPage() };
}

test('staff: the expert claim view — sign-in with second factor, a Tier-1 ticket claimed, a claimed ticket read with a reason', async ({ browser }) => {
  // the work: man A raises "I'm not safe" (unrecorded window)
  const { c, p } = await quiet(browser);
  await signIn(p, MEN.A);
  await p.goto('/?screen=crisis');
  await p.locator('[data-action="crisisNotSafe"]').click();
  await expect(p.locator(NUMBERS).first()).toBeVisible();
  await expect(p.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 20_000 });
  await c.close();

  const ex = await recorder(browser, 'staff-expert-claim-view-desktop', 'desktop', tag('expert claim view · Dr_Mokoena_demo (seeded demo expert)'));
  await signIn(ex.page, 'Dr_Mokoena_demo');
  await ex.page.goto('/expert');
  await tour(ex.page, 'body');
  const t = ex.page.locator('li.ticket.tier1').first();
  await expect(t).toBeVisible();
  await submit(ex.page, t.getByRole('button', { name: /^Claim/ }));
  const mine = ex.page.locator('li.ticket.mine').first();
  await expect(mine).toBeVisible();
  await pause(ex.page, 2);
  const why = mine.locator('input[name="why"]');
  if (await why.count()) {
    await why.fill('evidence recording: read a claimed synthetic ticket');
    await caption(ex.page, tag('expert claim view · reading his words needs a reason, which is logged'));
    await pause(ex.page);
    await submit(ex.page, mine.getByRole('button', { name: /^View|Read|Show/ }).first());
    await pause(ex.page, 2);
  }
  await submit(ex.page, ex.page.locator('li.ticket.mine').first().getByRole('button', { name: /First contact made/ }));
  await expect(ex.page.getByRole('status').first()).toContainText('first contact');
  await tour(ex.page, 'body');
});

test('staff: the moderator queue (/moderate) and the distress review queue (/review)', async ({ browser }) => {
  const { c, p } = await quiet(browser);
  await signIn(p, MEN.B);
  await p.goto('/?screen=home');
  const report = p.locator('[data-action="p.open"]', { hasText: A_POST }).locator('xpath=..').locator('[data-action="p.report"]');
  if (await report.count()) {
    await report.click();
    await p.locator('[data-host-screen="report"] input').fill('staff evidence: synthetic report');
    await p.locator('[data-host-screen="report"] button.primary').click();
    await expect(p.locator('[data-host-screen="report"]')).toContainText('Received.');
  }
  await c.close();

  const m = await recorder(browser, 'staff-moderator-queues-desktop', 'desktop', tag('moderator · Mod_demo (seeded demo moderator)'));
  await signIn(m.page, 'Mod_demo');
  await m.page.goto('/moderate');
  await expect(m.page.locator('input[name="why"]')).toBeVisible(); // it asks why before it opens
  await pause(m.page);
  await m.page.fill('input[name="why"]', 'evidence recording: the report queue (synthetic)');
  await m.page.locator('form.why button').click();
  await expect(m.page.locator('article.item').first()).toBeVisible();
  await tour(m.page, 'body');
  await caption(m.page, tag('moderator · /review, the distress queue: a separate store; it cannot hide or remove'));
  await m.page.goto('/review');
  await m.page.fill('input[name="why"]', 'evidence recording: the review queue (synthetic)');
  await pause(m.page);
  await m.page.locator('form.why button').click();
  await tour(m.page, 'body');
});

test('staff: expert verification (/verify) — the documents, a human decision with a note', async ({ browser }) => {
  const { c, p } = await quiet(browser);
  const handle = 'ev_vpro_' + randomBytes(3).toString('hex');
  await p.goto('/help');
  const st = await p.evaluate(async ([h, png]) => {
    const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }) });
    if (r.status !== 200) return r.status;
    const words = await (await fetch('/api/expert/notice')).json(); await fetch('/api/expert/notice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ wording: words.wording }) }); // PR-01
    const pr = await fetch('/api/expert/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profession: 'Counsellor', years: '3–5', registration: 'SYNTHETIC 0000', languages: ['English'] }) });
    if (pr.status !== 200) return pr.status;
    for (const kind of ['certificate', 'id_document', 'proof_of_practice']) {
      const fd = new FormData(); fd.append('kind', kind); fd.append('file', new File([new Uint8Array(png)], kind + '.png', { type: 'image/png' }));
      const u = await fetch('/api/expert/credentials', { method: 'POST', body: fd });
      if (u.status !== 200) return u.status;
    }
    const words42 = /name="wording" value="([0-9a-f]{64})"/.exec(await (await fetch('/expert/agreement')).text())![1]; await fetch('/expert/agreement?/sign', { method: 'POST', body: new URLSearchParams({ wording: words42 }) }); // N42
    return (await fetch('/api/expert/status', { method: 'POST' })).status;
  }, [handle, [...PNG]] as const);
  expect(st).toBe(200);
  await c.close();

  const m = await recorder(browser, 'staff-expert-verification-desktop', 'desktop', tag('expert verification · Mod_demo (seeded demo moderator)'));
  await signIn(m.page, 'Mod_demo');
  await m.page.goto('/verify');
  await pause(m.page);
  await m.page.fill('input[name="why"]', 'evidence recording: verify a synthetic professional');
  await m.page.locator('form.why button').click();
  const item = m.page.locator('li.item', { hasText: handle });
  await expect(item).toBeVisible();
  await expect(item.locator('a[href^="/api/verify/credentials/"]')).toHaveCount(3);
  await tour(m.page, 'body');
  await item.locator('input[name="note"]').fill('Evidence recording: synthetic; no council was called.');
  await pause(m.page);
  await item.getByRole('button', { name: /^Verify / }).click();
  await expect(m.page.getByRole('status')).toContainText('verified');
  await pause(m.page, 3);
});
