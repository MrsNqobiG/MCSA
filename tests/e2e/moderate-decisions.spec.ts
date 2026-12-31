import { test, expect, type Page } from '@playwright/test';
import { signInAsDemoModerator } from './targets';

/**
 * GH2 — the moderators' decision log, as staff and members meet it. A member is refused (server-side, 403);
 * a moderator must give a reason first; a decision he makes on /moderate appears in the log, newest first,
 * with his note; the reporter's handle never reaches the page or its data; a bad cursor is honest; never cached.
 * Needs the database and SEED_MOD_PASSPHRASE (run with one worker, as regress.sh does).
 */
const MOD_PASS = process.env.SEED_MOD_PASSPHRASE ?? '';
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => {
  const r = await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return { status: r.status };
}, [path, body] as const);

test('signed out or a member: refused by the server', async ({ page, request }) => {
  expect((await page.goto('/moderate/decisions'))?.status()).toBe(403);
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — the member half DID NOT RUN');
  await page.goto('/');
  const handle = 'md_man_' + Math.random().toString(36).slice(2, 8);
  expect((await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  expect((await page.goto('/moderate/decisions?why=curious'))?.status()).toBe(403);
  // L822: the staff gate refuses the page's data request itself. One message and nothing else, so no decision, handle or note
  for (const who of [page.request, request]) {
    const data = await who.get('/moderate/decisions/__data.json?why=curious');
    expect(data.status()).toBe(403);
    const raw = await data.text();
    expect(Object.keys(JSON.parse(raw)), raw).toEqual(['message']);
    for (const word of ['decidedAt', 'decision', 'note', handle]) expect(raw).not.toContain(word);
  }
});

test('a moderator: asks why; his decision shows in the log with his note; no reporter; bad cursor is honest', async ({ browser }) => {
  const rctx = await browser.newContext();
  const mctx = await browser.newContext();
  try {
    const r = await rctx.newPage();
    const health = await (await r.request.get('/api/health')).json();
    test.skip(!health.accounts || !MOD_PASS, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await r.goto('/');
    const reporter = 'md_rep_' + Math.random().toString(36).slice(2, 8);
    expect((await post(r, '/api/auth/signup', { handle: reporter, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
    const reason = 'gh2 e2e reason ' + Math.random().toString(36).slice(2, 8);
    expect((await post(r, '/api/reports', { kind: 'member', ref: 'gh2_demo_' + Math.random().toString(36).slice(2, 8), reason })).status).toBe(200);

    const m = await mctx.newPage();
    expect(await signInAsDemoModerator(m)).toBe(true);
    const first = await m.goto('/moderate/decisions');
    expect(first?.status()).toBe(200);
    expect(first?.headers()['cache-control']).toContain('no-store');
    await expect(m.locator('label[for="why"]')).toContainText('Why are you opening the decision log?');

    await m.goto('/moderate?why=' + encodeURIComponent('e2e decision log'));
    const card = m.locator('article.item', { hasText: reason });
    await expect(card, 'the report is on the queue (oldest 50 first)').toHaveCount(1);
    const note = 'gh2 note ' + Math.random().toString(36).slice(2, 8);
    await card.locator('input[name="note"]').fill(note);
    await card.getByRole('button', { name: 'Close this report' }).click(); // F17: nothing here takes a man away, so there is no "Remove" for a profile
    await expect(m.locator('p.ok[role="status"]')).toContainText('Recorded: kept.');

    await m.goto('/moderate/decisions?why=' + encodeURIComponent('e2e decision log'));
    const top = m.locator('li.line').first();
    await expect(top).toContainText(note);
    await expect(top).toContainText('Kept');
    await expect(top).toContainText('Decided by Mod_demo');
    await expect(top).toContainText(reason);
    const data = await (await m.request.get('/moderate/decisions/__data.json?why=e2e')).text();
    for (const [where, text] of [['the page', await m.content()], ['the page data', data]] as const) expect(text, where).not.toContain(reporter);
    const his = await r.request.get('/moderate/decisions/__data.json?why=e2e'); // the man who reported it asks for the same data
    expect(his.status()).toBe(403);
    const refused = await his.text();
    for (const word of [note, reason, 'Mod_demo']) expect(refused).not.toContain(word);

    // F179: a post removed in one room is in that room's log, with the room's name
    await r.goto('/'); const words = 'f179 words ' + Math.random().toString(36).slice(2, 8), made = await r.evaluate(async (body) => (await (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body }) })).json()).postId as string, words);
    expect((await post(r, '/api/reports', { kind: 'post', ref: made, reason: words })).status).toBe(200);
    await m.goto('/moderate?why=e2e'); const second = m.locator('article.item', { hasText: words }); await second.locator('input[name="note"]').fill(note + ' two'); await second.getByRole('button', { name: /^(Close|Keep)/ }).first().click(); await expect(m.locator('p.ok[role="status"]')).toContainText('Recorded: kept.');
    await m.goto('/moderate/decisions?why=e2e'); await m.getByLabel('Room').selectOption('Fatherhood'); await m.getByRole('button', { name: 'Show', exact: true }).click();
    await expect(m.locator('li.line').first()).toContainText('in Fatherhood'); await expect(m.locator('main')).toContainText(note + ' two'); await expect(m.locator('main')).not.toContainText(reason); await m.getByRole('link', { name: 'Clear filters' }).click(); await expect(m.locator('main')).toContainText(reason);

    await m.goto("/moderate/decisions?why=e2e&before=" + encodeURIComponent("d1.' OR 1=1 --"));
    await expect(m.locator('[role="alert"]')).toContainText('That page of decisions could not be found.');
  } finally {
    await rctx.close();
    await mctx.close();
  }
});
