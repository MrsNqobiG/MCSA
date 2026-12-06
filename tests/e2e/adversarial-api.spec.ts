import { test, expect, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import { BASE } from './base';

/**
 * RS3 (resilience addendum v1.1) — hostile and malformed payloads at every endpoint's boundary,
 * hand-written (no property-testing dependency: §12.3). What must hold for every case:
 *   · the answer is a 4xx, never a 5xx and never a hang;
 *   · the payload is never echoed back;
 *   · the server is still healthy afterwards;
 *   · a cross-site POST is refused (CSRF), a signed-out replay is refused.
 * Every string here is synthetic. Fixes for anything this finds get a guard (RT).
 */
const HOSTILE = [
  "' OR 1=1 --", '<script>alert(1)</script>', '{{constructor.constructor("return 1")()}}', '\u0000nul', '../../etc/passwd',
  'x'.repeat(50_000), '𝕳𝖊𝖑𝖑𝖔'.repeat(200), '\r\nSet-Cookie: evil=1', '${jndi:ldap://x}', '%00%0d%0a', JSON.stringify({ a: { b: { c: { d: 1 } } } })
];
const WRONG_TYPES: unknown[] = [null, 0, -1, 1e308, true, [], [[]], {}, { __proto__: { admin: true } }, 'string-where-object-expected', [1, 2, 3]];
const ENDPOINTS: { path: string; body: (h: unknown) => unknown; expect?: number[] }[] = [
  { path: '/api/auth/signup', body: (h) => ({ handle: h, passphrase: h, role: h, acks: h, consents: h }) },
  { path: '/api/auth/recover', body: (h) => ({ handle: h, code: h, newPassphrase: h }) },
  { path: '/api/consent', body: (h) => ({ purpose: h, granted: h }) },
  { path: '/api/checkin', body: (h) => ({ moodId: h }) },
  { path: '/api/posts', body: (h) => ({ roomId: h, body: h, parentId: h }) },
  { path: '/api/posts/not-a-uuid/react', body: (h) => ({ kind: h, on: h }) },
  { path: '/api/rooms/join', body: (h) => ({ roomId: h }) },
  { path: '/api/rooms/leave', body: (h) => ({ roomId: h }) },
  { path: '/api/reports', body: (h) => ({ kind: h, ref: h, roomId: h, reason: h }) },
  { path: '/api/crisis/tickets', body: (h) => ({ source: h, hint: h, text: h }) },
  { path: '/api/telemetry/net', body: (h) => ({ event: h, deviceClass: h }) },
  { path: '/api/profile/avatar', body: (h) => ({ recipe: h }) },
  { path: '/api/me/delete', body: (h) => ({ confirm: h }) }
];
const okStatus = (s: number) => s >= 400 && s < 500;

async function healthy(request: APIRequestContext) {
  const r = await request.get('/api/health');
  return r.status() === 200;
}

test('hostile strings and wrong types at every endpoint: 4xx, nothing echoed, server still up', async ({ request }) => {
  test.setTimeout(300_000);
  const problems: string[] = [];
  let sent = 0;
  for (const ep of ENDPOINTS) {
    for (const h of [...HOSTILE, ...WRONG_TYPES]) {
      sent++;
      const label = `${ep.path} ← ${typeof h === 'string' ? JSON.stringify(h.slice(0, 24)) : JSON.stringify(h)?.slice(0, 30)}`;
      try {
        const r = await request.post(ep.path, { data: ep.body(h), timeout: 15_000, headers: { origin: BASE } });
        const text = await r.text();
        if (!okStatus(r.status())) problems.push(`${label}: status ${r.status()}`);
        if (typeof h === 'string' && h.length >= 8 && h.length < 1000 && text.includes(h)) problems.push(`${label}: payload echoed in the response`);
        if (text.length > 20_000) problems.push(`${label}: response ${text.length} bytes`);
      } catch (e) {
        problems.push(`${label}: ${(e as Error).message.slice(0, 80)}`);
      }
    }
    // raw non-JSON and empty bodies too
    for (const raw of ['', 'not json', '[', '{"a":' + '{"a":'.repeat(500)]) {
      sent++;
      const r = await request.post(ep.path, { data: raw, headers: { 'content-type': 'application/json', origin: BASE }, timeout: 15_000 });
      if (!okStatus(r.status())) problems.push(`${ep.path} ← raw ${JSON.stringify(raw.slice(0, 12))}: status ${r.status()}`);
    }
    if (!(await healthy(request))) problems.push(`${ep.path}: server unhealthy afterwards`);
  }
  console.log(`RS3: ${sent} hostile requests across ${ENDPOINTS.length} endpoints; problems: ${problems.length}`);
  expect(problems).toEqual([]);
});

test('cross-site POST is refused and a signed-out session cannot be replayed', async ({ request, browser }) => {
  // CSRF: a state-changing POST from a foreign origin
  const csrf = await request.post('/api/posts', { data: { roomId: 'father', body: 'synthetic' }, headers: { origin: 'https://evil.example' } });
  expect([403, 401]).toContain(csrf.status());
  // replay: sign up, capture the cookie, sign out, replay the cookie
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/');
  const handle = 'rs3_' + Math.random().toString(36).slice(2, 8);
  // L52: both writes carry the app's own origin — without it the CSRF check refused the sign-up and this leg skipped as 'no database' on every run
  const origin = new URL(page.url()).origin;
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  const su = await page.request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }, headers: { origin } });
  expect(su.status()).toBe(200);
  const cookies = await ctx.cookies();
  const session = cookies.find((c) => /session/i.test(c.name));
  expect(session).toBeTruthy();
  expect(session!.httpOnly).toBe(true);
  expect((await page.request.post('/api/auth/signout', { data: {}, headers: { origin } })).status()).toBe(200);
  const replay = await request.post('/api/consent', { data: { purpose: 'app_experience', granted: true }, headers: { cookie: `${session!.name}=${session!.value}`, origin: BASE } });
  expect(replay.status()).toBe(401);
  await ctx.close();
});

// L909g (L909 review-mode gate, security): SvelteKit 3 reimplemented the CSRF check that guards every FORM action
// (sign-in, recovery, MFA, and clinical decryption). A form POST from a foreign origin must be refused with 403 — the
// framework's check, not ours (the hook's own origin check covers /api/* only).
test('cross-site FORM posts to form actions are refused by the framework (Kit 3)', async ({ request }) => {
  // L909k: Kit 3 skips this check in dev (respond.js: !__SVELTEKIT_DEV__); it is proven on the production build only
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build (CI, or E2E_PREVIEW=1)').toBe(true);
  for (const path of ['/signin', '/admin/decrypt', '/recover', '/mfa']) {
    const r = await request.post(path, { form: { handle: 'x', passphrase: 'y' }, headers: { origin: 'https://evil.example' }, maxRedirects: 0 });
    expect(r.status(), `${path}: a foreign-origin form post`).toBe(403);
  }
  // the other form encodings a browser can send cross-site without a preflight
  const plain = await request.post('/signin', { data: 'handle=x', headers: { origin: 'https://evil.example', 'content-type': 'text/plain' }, maxRedirects: 0 });
  expect(plain.status(), '/signin: a foreign-origin text/plain post').toBe(403);
  const multi = await request.post('/signin', { multipart: { handle: 'x' }, headers: { origin: 'https://evil.example' }, maxRedirects: 0 });
  expect(multi.status(), '/signin: a foreign-origin multipart post').toBe(403);
  // L909p: positive control — the SAME post from the app's own origin is not refused by the CSRF check, so the 403s above
  // come from the origin check and not from something else (a bad body, a route that always refuses)
  const own = await request.post('/signin', { form: { handle: 'x', passphrase: 'y' }, headers: { origin: BASE }, maxRedirects: 0 });
  expect(own.status(), '/signin from our own origin').not.toBe(403);
  expect(await own.text()).not.toContain('Cross-site POST form submissions are forbidden');
  // and no trusted origin was configured that would let one through
  expect(fs.readFileSync('vite.config.ts', 'utf8')).not.toMatch(/trustedOrigins/);
});
