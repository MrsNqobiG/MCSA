import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import pg from 'pg';
// @ts-expect-error plain JS module
import { presortWith } from '../../src/lib/lexicon.js';
import { signInAsDemoModerator } from './targets';

/**
 * L75 — the moderator assistant through the real /moderate page, with the CI test provider (AI_MODE=synthetic,
 * AI_PROVIDER=fake: deterministic, not a model, no network). It shows: the button is there only for post
 * reports; the answer is labelled as AI and the decision stays the moderator's; a REAL (non-demo) post is not
 * sent in synthetic mode. Needs the database, the seeded moderator and AI_MODE != off — skips loudly otherwise.
 */
const lexicon = JSON.parse(fs.readFileSync(new URL('../../config/lexicon.v1.json', import.meta.url), 'utf8'));
const post = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const r = await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b ?? {}) });
    return { status: r.status, json: await r.json().catch(() => null) };
  }, [path, body] as const);

test('a moderator asks for an AI suggestion on a reported demo post; it is labelled, and he decides', async ({ browser }) => {
  test.setTimeout(180_000);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE || !process.env.PG_URL_OPERATIONAL, 'NO DATABASE / moderator — this test DID NOT RUN');
  test.skip(!process.env.AI_MODE || process.env.AI_MODE === 'off', 'AI_MODE is off — this test DID NOT RUN');

  // a man signs up; a SYNTHETIC post marked as demo content is made for him (the seed has no unflagged demo post:
  // the mock-up's feed lives in the browser). It carries a link, so the test provider suggests "remove".
  await page.goto('/');
  const h = 'ai_rep_' + Math.random().toString(36).slice(2, 8);
  expect((await post(page, '/api/auth/signup', { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  const demoBody = 'SYNTHETIC demo ad, buy now at www.example.test ' + Math.random().toString(36).slice(2, 8);
  expect(presortWith(lexicon, demoBody).categories).toEqual([]); // not a distress post (those are never sent)
  const db = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL });
  await db.connect();
  const author = (await db.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [h])).rows[0].id;
  const demo = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body, is_demo, source) VALUES ($1, 'father', $2, true, 'e2e-synthetic') RETURNING id, body`, [author, demoBody])).rows[0];
  await db.end();

  // he reports it, and also reports a REAL post (his own words, not demo content)
  const realBody = 'a real (non-demo) post for the AI test ' + Math.random().toString(36).slice(2, 8);
  const made = await post(page, '/api/posts', { roomId: 'father', body: realBody });
  expect(made.status).toBe(200);
  expect((await post(page, '/api/reports', { kind: 'post', ref: demo.id, reason: 'synthetic AI test' })).status).toBe(200);
  expect((await post(page, '/api/reports', { kind: 'post', ref: made.json.postId, reason: 'synthetic AI test' })).status).toBe(200);
  await ctx.close();

  const mctx = await browser.newContext();
  const mod = await mctx.newPage();
  try {
    expect(await signInAsDemoModerator(mod)).toBe(true);
    await mod.goto('/moderate?why=e2e%20ai%20assistant%20test');

    // the demo post: ask, and the answer is labelled as AI; nothing is decided for him
    const item = mod.locator('article.item', { hasText: demo.body.slice(0, 40) }).first();
    await item.locator('[data-ai-suggest]').click();
    const again = mod.locator('article.item', { hasText: demo.body.slice(0, 40) }).first();
    await expect(again.locator('.ai')).toContainText('AI suggestion — check it. You decide.');
    await expect(again.locator('.ai')).toContainText('TEST PROVIDER, not a model');
    await expect(again.locator('.ai')).toContainText('It would remove the post');
    await expect(again.locator('button[value="removed"]')).toBeVisible(); // the decision is still his to make

    // the real post: not sent in synthetic mode, and he is told why
    const real = mod.locator('article.item', { hasText: realBody });
    await real.locator('[data-ai-suggest]').click();
    await expect(mod.locator('article.item', { hasText: realBody }).locator('.ai')).toContainText('only looks at demo content');

    // he decides as always
    const r2 = mod.locator('article.item', { hasText: realBody });
    await r2.locator('input[name="note"]').fill('synthetic: kept after review');
    await r2.locator('button[value="kept"]').click();
    await expect(mod.locator('body')).toContainText('Recorded: kept');
  } finally {
    await mctx.close();
  }
});
