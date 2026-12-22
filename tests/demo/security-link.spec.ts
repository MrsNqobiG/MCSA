import { test, expect, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L186 — the security moment, proved OVER THE DEMO LINK (operator, 9 Nov): (3) a wrong passphrase hits the limit
 * (member locked, staff delayed); (5) the link refuses anyone without the password while /help stays open.
 * (1), (2) and (4) are read from the demo database and the logs by scripts/dev/security-proof.mjs.
 * Writes synthetic rows (one new member, failed-attempt counters on him and on Mod_demo): reset the database after.
 */
const DRY = process.env.LINK_DRYRUN === '1';
const URL_OK = DRY || /^https:\/\/[a-z0-9-]+\.trycloudflare\.com\/?$/.test(process.env.LINK_URL ?? '');
const results: Record<string, { passed: boolean; detail: string; where: string }> = {};
const record = (name: string, passed: boolean, detail: string) => { results[name] = { passed, detail, where: DRY ? 'local dry run' : 'the demo link' }; };
test.afterAll(() => {
  fs.mkdirSync('test-results', { recursive: true });
  fs.writeFileSync(path.resolve('test-results', 'security-link.json'), JSON.stringify(results, null, 2));
});
test.beforeAll(() => { if (!URL_OK) throw new Error('LINK_URL must be the trycloudflare.com address demo-link.mjs printed (or set LINK_DRYRUN=1)'); });

/** A form post to /signin as the browser's own enhanced form does; returns the action's status and the time it took. */
async function signIn(api: APIRequestContext, base: string, handle: string, passphrase: string) {
  const t0 = Date.now();
  const r = await api.post('/signin', { form: { handle, passphrase }, headers: { origin: base.replace(/\/$/, ''), accept: 'application/json', 'x-sveltekit-action': 'true' }, maxRedirects: 0 });
  const json = await r.json().catch(() => null);
  return { ms: Date.now() - t0, status: (json?.status as number) ?? r.status(), type: json?.type as string | undefined };
}

test('5 · the link refuses anyone without the password, while /help stays open', async ({ baseURL }) => {
  test.skip(DRY, 'the local dry run has no gate');
  let ok = false, detail = '';
  try {
    // a true stranger: Node's own fetch, with no Playwright context (a context inherits the config's password)
    const get = async (p: string) => { const r = await fetch(new URL(p, baseURL), { redirect: 'manual' }); return { status: r.status, auth: r.headers.get('www-authenticate') ?? '', text: await r.text() }; };
    const home = await get('/'), api = await get('/api/me'), help = await get('/help');
    detail = `/ → ${home.status}, /api/me → ${api.status}, /help → ${help.status} with ${(help.text.match(/href="tel:/g) ?? []).length} phone links`;
    expect(home.status).toBe(401);
    expect(home.auth).toMatch(/^Basic/); // the gate's own challenge, not some other 401
    expect(api.status).toBe(401);
    expect(help.status).toBe(200);
    expect(help.text).toMatch(/href="tel:/);
    ok = true;
  } finally { record('linkRefusesWithoutPassword', ok, detail); }
});

test('3a · a member: five wrong passphrases, then even the right one is refused for a while', async ({ page, baseURL }) => {
  let ok = false, detail = '';
  try {
    await page.goto('/help'); // any page on the origin, so fetch carries the gate's password
    const handle = 'sec_' + Math.random().toString(36).slice(2, 9), right = 'correct horse battery';
    const su = await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [false, false, false, false] }) })).status, [handle, right]);
    expect(su).toBe(200);
    const api = page.request;
    const tries: number[] = [];
    let limitedAt = 0;
    for (let i = 1; i <= (DRY ? 60 : 8); i++) { // the local test server scales limits (RATE_LIMIT_MULTIPLIER); the link does not
      const r = await signIn(api, baseURL ?? '', handle, 'wrong passphrase ' + i);
      tries.push(r.status);
      if (r.status === 429) { limitedAt = i; break; }
    }
    const after = await signIn(api, baseURL ?? '', handle, right);
    detail = `wrong passphrases answered ${tries.join(',')}; limited at attempt ${limitedAt}; the right passphrase then → ${after.status}`;
    if (!DRY) expect(limitedAt).toBe(6); // five failures allowed, the sixth refused (src/lib/server/auth.ts MEMBER_PASSPHRASE_TRIES)
    else expect(limitedAt).toBeGreaterThan(0);
    expect(after.status).toBe(429);
    ok = true;
  } finally { record('memberLocked', ok, detail); }
});

test('3b · staff: wrong passphrases are never locked out, only slowed, each wait longer than the last', async ({ page, baseURL }) => {
  // a moderator WITHOUT a second factor is treated as a member and would be locked for 15 minutes: run this only after
  // scripts/dev/security-proof.mjs printed "PASS (3pre)", once, then reset the database (failures stay counted 15 minutes)
  test.skip(process.env.STAFF_MFA_CONFIRMED !== '1', 'STAFF_MFA_CONFIRMED=1 not set: run security-proof.mjs first');
  let ok = false, detail = '';
  try {
    await page.goto('/help');
    const api = page.request;
    const runs: { ms: number; status: number }[] = [];
    for (let i = 1; i <= 6; i++) runs.push(await signIn(api, baseURL ?? '', 'Mod_demo', 'not the passphrase ' + i));
    detail = `Mod_demo, six wrong passphrases: ${runs.map((r) => `${r.status} in ${r.ms} ms`).join('; ')}`;
    for (const r of runs) expect(r.status, 'never locked out').toBe(400);
    expect(runs[5].ms - runs[0].ms, 'the sixth waits seconds longer than the first').toBeGreaterThan(2500); // 0,250,500,1000,2000,4000 ms by design
    ok = true;
  } finally { record('staffDelayed', ok, detail); }
});
