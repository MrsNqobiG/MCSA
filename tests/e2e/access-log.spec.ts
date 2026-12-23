import { test, expect, type Page } from '@playwright/test';
import { signInAsDemoModerator } from './targets';

/**
 * L350 — N33 "Who has seen my record", as a man meets it. A moderator opens the distress queue while his post is on
 * it; the man then opens /privacy/access and sees the line: the role, the purpose and the time. The moderator's
 * handle and typed reason never reach him, in the page or in the page's data. The page works with JavaScript off.
 * Needs the database and SEED_MOD_PASSPHRASE (CI and local regressions; run with one worker, as regress.sh does).
 */
const MOD_PASS = process.env.SEED_MOD_PASSPHRASE ?? '';
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => {
  const r = await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return { status: r.status };
}, [path, body] as const);

test('signed out, the page asks him to sign in, keeps the help route first, and is never cached', async ({ page }) => {
  const res = await page.goto('/privacy/access');
  expect(res?.status()).toBe(200);
  expect(res?.headers()['cache-control']).toContain('no-store');
  await expect(page.locator('main')).toContainText('Sign in to see who has seen your record.');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
});

test('a moderator reads his post on the distress queue: he sees the role, why and when, never who', async ({ browser }) => {
  const mctx = await browser.newContext();
  const sctx = await browser.newContext();
  try {
    const m = await mctx.newPage();
    const health = await (await m.request.get('/api/health')).json();
    test.skip(!health.accounts || !MOD_PASS, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');

    await m.goto('/');
    const handle = 'al_man_' + Math.random().toString(36).slice(2, 8);
    expect((await post(m, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
    await m.goto('/privacy/access');
    await expect(m.locator('main')).toContainText('Nothing is listed yet.');
    const body = "Honestly I'm tired of everything. " + Math.random().toString(36).slice(2, 8);
    expect((await post(m, '/api/posts', { roomId: 'mind', body })).status).toBe(200);

    const why = 'e2e access log ' + Math.random().toString(36).slice(2, 8);
    const mod = await sctx.newPage();
    expect(await signInAsDemoModerator(mod)).toBe(true);
    await mod.goto('/review?why=' + encodeURIComponent(why));
    // his post must be on the moderator's screen for a read to exist (the queue shows 50, oldest first)
    await expect(mod.locator('body'), 'his post is on the distress queue page (lexicon routing, or 50 older items ahead of it)').toContainText(body);

    const res = await m.goto('/privacy/access');
    expect(res?.headers()['cache-control']).toContain('no-store');
    const line = m.locator('li.line', { hasText: 'A moderator read something of yours, while checking posts and profiles.' });
    await expect(line).toHaveCount(1);
    await expect(line.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/);
    // nothing names the reader or repeats his reason: not on screen, not in the markup, not in the page's data
    const data = await (await m.request.get('/privacy/access/__data.json')).text();
    for (const [where, text] of [['the whole page', await m.content()], ['the page data', data]] as const) {
      expect(text, where).not.toContain('Mod_demo');
      expect(text, where).not.toContain(why);
    }
    // the words never say a post was held for a distress check or that someone reported him (shared phones)
    for (const [where, text] of [['his list', await m.locator('main').innerHTML()], ['the page data', data]] as const) {
      const hit = /distress|held for|reported/i.exec(text);
      expect(hit?.[0] ?? null, `${where}: ${hit ? text.slice(Math.max(0, hit.index - 60), hit.index + 60) : ''}`).toBeNull();
    }

    // with JavaScript off, the same signed-in page still lists the read, help first
    // (his cookies only: Playwright fills localStorage with a script, and Firefox waits for ever on one with JavaScript off)
    const nojs = await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await mctx.cookies(), origins: [] } });
    try {
      const p = await nojs.newPage();
      await p.goto('/privacy/access');
      await expect(p.locator('li.line', { hasText: 'A moderator read something of yours' })).toHaveCount(1);
      await expect(p.locator('a').first()).toHaveAttribute('href', '/help');
    } finally {
      await nojs.close();
    }
  } finally {
    await sctx.close();
    await mctx.close();
  }
});
