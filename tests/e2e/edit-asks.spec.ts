import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticExpert } from './targets';

/** F227 (PR-31, MD-16, PR-32) — a man changes his post; a professional asks what it said; a moderator reads and sends it; the man sees it in his log. Real screens and database, 320 px. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); // the page he came from can still be on its way out
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('the earlier versions of a post: asked for, read by a moderator, sent, and in the man\'s own log', async ({ browser, baseURL }) => {
  test.setTimeout(150_000); const origin = baseURL!, all = await Promise.all([0, 1, 2].map(() => browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }))), [mc, pc, sc] = all;
  try {
    const m = await mc.newPage(), p = await pc.newPage(), s = await sc.newPage(), pro = await signInAsSyntheticExpert(p), mod = await signInAsDemoModerator(s); test.skip(!pro || !mod, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'ed_' + Math.random().toString(36).slice(2, 10), first = `The first words of ${man}`;
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const made = await mc.request.post('/api/posts', { headers: { origin }, data: { roomId: 'father', body: first } }); expect(made.ok(), await made.text()).toBeTruthy(); const id = (await made.json()).postId as string;
    await p.goto(`/posts/${id}`); await expect(p.getByText(first)).toBeVisible(); await expect(p.getByRole('link', { name: 'Ask for the earlier versions' })).toHaveCount(0);
    expect((await mc.request.patch(`/api/posts/${id}`, { headers: { origin }, data: { body: 'Changed words' } })).ok()).toBeTruthy(); expect((await mc.request.get('/expert/edits')).status()).toBe(403);
    await m.goto(`/posts/${id}`); await expect(m.getByText('Changed words')).toBeVisible(); await expect(m.getByRole('link', { name: 'Ask for the earlier versions' })).toHaveCount(0);

    await p.goto(`/posts/${id}`); await p.getByRole('link', { name: 'Ask for the earlier versions' }).click(); await p.waitForURL(/\/expert\/edits/); await expect(p.locator('main')).toContainText('Changed words'); await expect(p.locator('main')).not.toContainText(first); await clean(p);
    await p.getByLabel(/^Why you need it/).fill('He asked me about this post.'); await p.getByRole('button', { name: 'Ask the moderators' }).click(); await expect(p.getByRole('status')).toContainText('Asked.'); await expect(p.locator('[data-state="waiting"]')).toContainText(man);

    await s.goto('/moderate?why=a%20synthetic%20check'); await s.getByRole('link', { name: /^Professionals who ask for earlier versions/ }).click(); await expect(s.locator('main')).not.toContainText(man); await s.getByRole('link', { name: new RegExp(`^${pro}`) }).last().click();
    await expect(s.locator('[data-version]')).toContainText(first); await expect(s.locator('main')).toContainText('He asked me about this post.'); await clean(s);
    await s.getByLabel('Your reason').fill('It helps the session.'); await s.getByRole('button', { name: `Send this version to ${pro}` }).click(); await expect(s.getByRole('status')).toContainText('Sent.'); await clean(s);

    await p.goto('/?screen=notifs'); await expect(p.locator('main')).toContainText('The team has answered you about the earlier versions'); await p.goto('/expert/edits');
    await p.getByRole('link', { name: /^Read them, until/ }).first().click(); await expect(p.locator('[data-version]')).toContainText(first); await expect(p.locator('main')).not.toContainText('It helps the session'); await clean(p);
    const url = p.url(); expect((await sc.request.get(url)).status()).toBe(403); await m.goto('/privacy/access'); await expect(m.locator('main')).toContainText('A verified professional read something of yours');
    expect((await mc.request.delete(`/api/posts/${id}`, { headers: { origin } })).ok()).toBeTruthy(); await p.goto(url); await expect(p.locator('main')).toContainText('There is nothing to read here.'); await expect(p.locator('main')).not.toContainText(first);
  } finally { await Promise.all(all.map((x) => x.close())); }
});
