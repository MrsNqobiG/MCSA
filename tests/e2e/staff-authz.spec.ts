import { test, expect } from '@playwright/test';
import pg from 'pg';

/**
 * M3.0 — through the real server: an account created with role 'expert' (pending) cannot reach
 * the Tier-1 claim view, cannot claim, and cannot open the distress queue; it is sent to the
 * design's E3 wall instead. Synthetic account; nothing clinical is created.
 */
test('a pending expert is walled off from every staff surface', async ({ page, request, context }) => {
  const handle = 'pend_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => {
    const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }) });
    return r.status;
  }, handle);
  expect(status).toBe(200);

  // the claim view redirects to the wall — no ticket list, no Claim button
  const res = await page.goto('/expert');
  expect(page.url()).toContain('screen=pro3');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('button', { name: /^Claim/ })).toHaveCount(0);

  // the actions refuse outright
  const cookies = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
  const origin = new URL(page.url()).origin;
  const claim = await request.post('/expert?/claim', { headers: { cookie: cookies, origin }, form: { ticketId: '00000000-0000-0000-0000-000000000000' } });
  expect(claim.status()).toBe(403);
  const view = await request.post('/expert?/view', { headers: { cookie: cookies, origin }, form: { ticketId: '00000000-0000-0000-0000-000000000000', why: 'test' } });
  expect(view.status()).toBe(403);

  // the distress queue and the enforcement queue refuse
  const review = await request.get('/review?why=test', { headers: { cookie: cookies } });
  expect([review.status(), review.headers()['x-mcsa-gate']], 'refused at the hook (L377)').toEqual([403, 'review']);
  const moderate = await request.get('/moderate?why=test', { headers: { cookie: cookies } });
  expect([moderate.status(), moderate.headers()['x-mcsa-gate']]).toEqual([403, 'moderate']);
  expect([claim.headers()['x-mcsa-gate'], view.headers()['x-mcsa-gate']], 'his writes to /expert are refused at the hook').toEqual(['expert', 'expert']);

  // and the help route is still one link away on the wall
  await expect(page.locator('a[href="/help"]').first()).toBeAttached();
});

/**
 * L377 (operator, 26 Nov: "Yes, all staff areas"): the hook refuses the wrong role on /verify, /expert, /moderate and
 * /review as it does on /admin: the page, its page data (JSON, never HTML into the client router), a write, and a page
 * under the area that is not built yet. The refusal is the same page: help link first, one next step, plain words.
 */
const AREAS = ['verify', 'expert', 'moderate', 'review'] as const;
for (const who of ['signed out', 'a member'] as const) {
  test(`${who}: refused at the hook on every staff area, including a page not built yet`, async ({ page, request, context }) => {
    await page.goto('/help');
    const handle = 'mem_' + Math.random().toString(36).slice(2, 10);
    if (who === 'a member') {
      const status = await page.evaluate(async (h) => {
        const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
        return r.status;
      }, handle);
      expect(status, 'the member signs up').toBe(200);
    }
    const cookie = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    const origin = new URL(page.url()).origin;
    for (const a of AREAS) {
      for (const url of [`/${a}`, `/${a}/zz-not-built-yet/deep`]) {
        const get = await request.get(url, { headers: { cookie }, maxRedirects: 0 });
        expect([get.status(), get.headers()['x-mcsa-gate'], get.headers()['cache-control']], `GET ${url}`).toEqual([403, a, 'private, no-store']);
        const data = await request.get(`${url}/__data.json`, { headers: { cookie }, maxRedirects: 0 });
        expect([data.status(), data.headers()['x-mcsa-gate'], data.headers()['content-type']], `page data of ${url}`).toEqual([403, a, 'application/json']);
        const post = await request.post(`${url}?/anything`, { headers: { cookie, origin }, form: { x: '1' }, maxRedirects: 0 });
        expect([post.status(), post.headers()['x-mcsa-gate']], `POST ${url}`).toEqual([403, a]);
        expect(await post.text()).toContain('Nothing was done. What you sent was not saved.');
      }
    }
    // the page as he sees it: help first, then the reason, then one next step
    const res = await page.goto('/expert');
    expect(res?.status()).toBe(403);
    await expect(page.getByRole('heading', { name: 'This page is for verified experts only' })).toBeVisible();
    expect(await page.locator('a').first().getAttribute('href')).toBe('/help');
    await expect(page.locator('a').first()).toHaveText('I need help now');
    await expect(page.getByRole('link', { name: who === 'a member' ? 'Back to the start' : 'Sign in' })).toBeVisible();
    // the hook itself wrote the audit entries (L377 gate: nothing else drives the hook's wiring): for the member, one per
    // refused request, holding the route pattern and method only; for a signed-out visitor, none
    if (who === 'a member') {
      expect(process.env.PG_URL_OWNER, 'the audit log can be read (scripts/dev/e2e.sh or CI)').toBeTruthy();
      const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
      await db.connect();
      try {
        const id = (await db.query(`SELECT id FROM operational.accounts WHERE handle = $1`, [handle])).rows[0]?.id;
        expect(id, 'the member has an account').toBeTruthy();
        // every refused request is one entry (operator 29 Nov): per area the page, its page data and a write, on the
        // built route and on an unbuilt path (which keeps its area), plus the one page view of /expert below
        const want = AREAS.flatMap((a) => [`GET /${a}`, `GET /${a}`, `POST /${a}`, `GET /${a}/(unmatched)`, `GET /${a}/(unmatched)`, `POST /${a}/(unmatched)`]).concat('GET /expert').sort();
        const read = async () => (await db.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'staff.area_refused' ORDER BY id`, [id])).rows.map((r) => `${r.meta.method} ${r.meta.route}`).sort();
        await expect.poll(read, { timeout: 10_000 }).toEqual(want);
        expect(JSON.stringify(await read())).not.toContain('zz-not-built-yet');
      } finally { await db.end(); }
    }
    // his own pages and the help card are never gated
    for (const open of ['/help', '/', '/directory']) expect((await request.get(open, { headers: { cookie } })).headers()['x-mcsa-gate'], open).toBeUndefined();
  });
}
