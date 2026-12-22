import { test, expect, type APIRequestContext } from '@playwright/test';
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
  { path: '/api/wins', body: (h) => ({ body: h, theme: h, othersCanTry: h, clientRef: h }) },
  { path: '/api/wins/not-a-uuid/try', body: (h) => h, expect: [404] },
  { path: '/api/pass-it-down', body: (h) => ({ body: h, clientRef: h }) },
  { path: '/api/pass-it-down/not-a-uuid/helpful', body: (h) => ({ on: h }) },
  { path: '/api/rally/not-a-uuid/answer', body: (h) => ({ yes: h }) },
  { path: '/api/crews', body: (h) => ({ name: h, theme: h, language: h, time: h, province: h, extraLine: h }) },
  { path: '/api/crews/match', body: (h) => ({ theme: h, language: h, time: h, province: h }) },
  { path: '/api/crews/k-0123456789/member', body: (h) => ({ agreed: h }) },
  { path: '/api/crews/k-0123456789/messages', body: (h) => ({ body: { h } }) },
  { path: '/api/crews/k-0123456789/goal', body: (h) => ({ goal: h }) },
  { path: '/api/challenges', body: (h) => ({ from: h, to: h, theme: h }) },
  { path: '/api/challenges/ch-0123456789', body: (h) => ({ act: h }) },
  { path: '/api/crews/k-0123456789/huddle', body: (h) => ({ act: h }) },
  { path: '/api/crews/k-0123456789/awards', body: (h) => ({ picks: [{ handle: h, name: h }] }) },
  { path: '/api/crews/k-0123456789/merge', body: (h) => ({ to: h, agreed: true }) },
  { path: '/api/crews/k-0123456789/nudge', body: (h) => ({ handle: { h } }) },
  { path: '/api/shoutouts', body: (h) => ({ to: h, line: h, reason: h }) },
  { path: '/api/welcome', body: (h) => ({ welcome: h }) },
  { path: '/api/welcome', body: (h) => ({ share: h, rooms: h }) },
  { path: '/api/notices/not-a-uuid/second-look', body: (h) => ({ answers: [h], note: h }) },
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
