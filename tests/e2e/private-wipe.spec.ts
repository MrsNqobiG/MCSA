import { test, expect, type Page } from '@playwright/test';
import { NUMBERS, TELS } from './lines';
import { goTrulyOffline } from './offline';

/**
 * L630/L635 (operator 22 Nov, the supervisor's plan, "cool"): sign-out and account deletion really remove Better Man's
 * private stores (mcsa-journal, mcsa-goals) from this phone, checked in the browser itself. A delete another
 * connection blocks never hangs: within about 5 s he is told plainly that his private journal is still on this phone,
 * with a tap to clear it, and never told it was wiped. Replaces the source-text guard (tests/unit/wipe-private.test.ts).
 * Needs a database: skips loudly elsewhere.
 */
const STORES = ['mcsa-journal', 'mcsa-goals'];

const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'pw_' + Math.random().toString(36).slice(2, 10);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
}

/** make both private stores exist with one record each; keepOpen leaves a connection that ignores versionchange (blocks a delete) */
const seedStores = (page: Page, keepOpen = false, mark: string | null = null, only: string[] = STORES) =>
  page.evaluate(async ([names, hold, mk]) => {
    for (const name of names as string[]) {
      await new Promise<void>((resolve, reject) => {
        const r = indexedDB.open(name, 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); };
        r.onsuccess = () => {
          const db = r.result;
          const tx = db.transaction('entries', 'readwrite');
          tx.objectStore('entries').add({ synthetic: 'test entry' });
          if (mk) db.transaction('keys', 'readwrite').objectStore('keys').put(mk, 'mark');
          tx.oncomplete = () => {
            if (hold) ((window as unknown as { __held: IDBDatabase[] }).__held ??= []).push(db); else db.close();
            resolve();
          };
        };
        r.onerror = () => reject(r.error);
      });
    }
  }, [only, keepOpen, mark] as const);

const storesLeft = (page: Page) =>
  page.evaluate(async (names) => ((await indexedDB.databases()) ?? []).map((d) => d.name).filter((n) => (names as string[]).includes(n as string)), STORES);

/** close the held connections, then wait until the deletes they were blocking have finished (so a later retry is what clears) */
async function unblockAndSettle(page: Page) {
  await page.evaluate(() => { for (const db of (window as unknown as { __held?: IDBDatabase[] }).__held ?? []) db.close(); });
  await expect.poll(() => storesLeft(page), { timeout: 10_000 }).toEqual([]);
}

async function openScreen(page: Page, query: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/' + query)]);
}

test('sign-out removes both private stores from this phone', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=settings');
  await seedStores(page);
  expect((await storesLeft(page)).sort()).toEqual([...STORES].sort());
  await page.locator('[data-action="logOut"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await storesLeft(page)).toEqual([]);
});

test('account deletion removes both private stores, and says "Done" only then', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=privacy');
  await seedStores(page);
  await page.locator('[data-action="deleteData"]').click();
  await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
  await expect(page.locator('[data-host-screen="delete-done"]')).toBeVisible();
  expect(await storesLeft(page)).toEqual([]);
});

test.describe('L647: deletion keeps the crisis card and the app shell (operator, 28 Nov)', () => {
  test.use({ serviceWorkers: 'allow' });
  test('after account deletion the help card is still on this phone and opens with no signal; his other caches are gone', async ({ page, context, browserName }) => {
    await join(page);
    const swReady = await page.evaluate(async () => { try { return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))])); } catch { return false; } });
    test.skip(!swReady, 'NO SERVICE WORKER — this test DID NOT RUN');
    await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/help'))), { timeout: 15_000 }).toBe(true);
    // something user-linked in a cache of its own (the art cache keeps the faces he picked)
    await page.evaluate(async () => { await (await caches.open('mcsa-art-v1')).put('/avatars/x.png', new Response('x')); });
    await openScreen(page, '?screen=privacy');
    await page.locator('[data-action="deleteData"]').click();
    await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
    await expect(page.locator('[data-host-screen="delete-done"]')).toBeVisible();
    const after = await page.evaluate(async () => ({
      keys: await caches.keys(),
      help: (await (await caches.match('/help'))?.text()) ?? '',
      workers: (await navigator.serviceWorker.getRegistrations()).length
    }));
    expect(after.keys).not.toContain('mcsa-art-v1');
    expect(after.keys).toContain('mcsa-help-v1');
    expect(after.keys.some((k: string) => k.startsWith('mcsa-shell-'))).toBe(true);
    expect(after.workers, 'the worker that serves the card offline stays').toBeGreaterThan(0);
    for (const href of TELS) expect(after.help, href).toContain(`href="${href}"`); // the numbers are never typed here
    // and with no signal the card really opens (Chromium and Firefox; WebKit completes no offline navigation here: L77)
    if (browserName === 'webkit') return;
    await goTrulyOffline(context, page, browserName);
    try {
      await page.evaluate(() => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = '/help?offline=1'; }, 0); });
      await expect.poll(() => page.evaluate(() => !(window as unknown as { __old?: boolean }).__old && location.search === '?offline=1').catch(() => false), { timeout: 10_000 }).toBe(true);
      await expect(page.locator(NUMBERS)).toBeVisible();
    } finally { await context.setOffline(false); }
  });
});

test('a blocked wipe never hangs and never claims "wiped": he is told, and "Clear them now" clears them', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=settings');
  await seedStores(page, true); // a connection that will not close: the delete is blocked
  const t0 = Date.now();
  await page.locator('[data-action="logOut"]').click();
  const panel = page.locator('[data-host-screen="signout-private-left"]');
  await expect(panel).toBeVisible({ timeout: 12_000 });
  expect(Date.now() - t0).toBeLessThan(12_000); // about 5 s, never a hang
  await expect(panel).toContainText('still on this phone');
  await expect(panel).not.toContainText(/wiped|cleared/i);
  expect((await call(page, '/api/me')).json.signedIn).toBe(false); // signed out either way
  // L639 (gate): the blocker goes away and its queued deletes finish; the stores are put back, so ONLY his tap can clear them
  await unblockAndSettle(page);
  await seedStores(page);
  expect((await storesLeft(page)).sort()).toEqual([...STORES].sort());
  await panel.locator('[data-action="clearPrivateNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search); // L647: path '/' alone matched the page he was already on (/?screen=settings), so the next read raced the move
  expect(await storesLeft(page)).toEqual([]);
});

test('L638: a log-out that finishes while he is on help never moves him off the numbers; the start waits until he leaves', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=settings');
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  let signouts = 0;
  await page.route('**/api/auth/signout', async (r) => { signouts++; await held; await r.continue(); });
  await page.locator('[data-action="logOut"]').click();
  await page.locator('[data-action="logOut"]').click(); // a second tap starts nothing new (asserted below)
  await page.locator('[data-action="goHelp"]').first().click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect(page.locator('[data-host="help-not-safe"] button'), 'signed in and on help: he can still ask for a person').toBeVisible();
  const url = page.url();
  const out = page.waitForResponse((r) => r.url().endsWith('/api/auth/signout'));
  release();
  await out; // L402 gate 8 (#52): evidence the sign-out finished, never a fixed sleep
  await expect.poll(() => storesLeft(page), { timeout: 10_000 }).toEqual([]); // and the wipe
  await expect(page.locator('[data-host="help-not-safe"] button')).toHaveCount(0); // the signed-out help is drawn: all done
  expect(page.url()).toBe(url); // never moved
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  expect(signouts, 'one log-out at a time').toBe(1);
  // gate 3: he is signed out now, so help is the honest signed-out one: numbers only, no "I'm not safe" that could reach nobody
  await expect(page.locator('[data-host="help-not-safe"] button')).toHaveCount(0);
  expect(page.url(), 'still never moved').toBe(url);
  await page.locator('[data-action="back"]').first().click(); // he leaves help: now he goes to the start
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect((await call(page, '/api/me')).json.signedIn).toBe(false);
});

test('L639: deletion while the wipe is blocked: "Deletion started." (never "Done.", never "Account deleted": it is only scheduled), and "Clear them now" then shows "Done."', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=privacy');
  await seedStores(page, true);
  await page.locator('[data-action="deleteData"]').click();
  await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
  const left = page.locator('[data-host-screen="delete-done-private-left"]');
  await expect(left).toBeVisible({ timeout: 12_000 });
  await expect(page.locator('[data-host-screen="delete-done"]')).toHaveCount(0);
  await expect(left).toContainText('still on this phone');
  await expect(left.getByRole('heading')).toHaveText('Deletion started.');
  await expect(left).not.toContainText(/Account deleted/i); // the server removes it after the 30 days; he can still cancel
  await expect(left.locator('a[href="/help"]')).toBeVisible();
  expect((await call(page, '/api/me')).json.signedIn).toBe(false); // signed out; the deletion is requested either way (s24)
  await unblockAndSettle(page);
  await seedStores(page);
  await left.locator('[data-action="clearPrivateNow"]').click();
  await expect(page.locator('[data-host-screen="delete-done"]')).toBeVisible();
  expect(await storesLeft(page)).toEqual([]);
});

test('L639: a retry while still blocked says "Still not cleared" and never moves on', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=settings');
  await seedStores(page, true);
  await page.locator('[data-action="logOut"]').click();
  const panel = page.locator('[data-host-screen="signout-private-left"]');
  await expect(panel).toBeVisible({ timeout: 12_000 });
  await panel.locator('[data-action="clearPrivateNow"]').click();
  await expect(panel).toContainText('Still not cleared', { timeout: 12_000 });
  await expect(panel).toBeVisible();
});

test('L639: the next open retries a wipe left pending, but only an earlier life\'s stores: a new journal is kept', async ({ page }) => {
  // L650: wait until the app has mounted (its start-up /api/me has answered) before setting the pending flag. With a bare
  // goto the app could mount AFTER the flag was set and run its own retry against the stores being seeded: the seed then
  // met a store with no tables and never resolved (1 in 40 runs timed out; this was L639's "cause not found").
  await openScreen(page, '');
  // an earlier life left mcsa-journal (no mark / an old mark); this life (mark NEW) has written mcsa-goals
  await page.evaluate(() => { localStorage.setItem('mcsa.journal.mark.v1', 'NEW'); localStorage.setItem('mcsa.private.wipe-pending.v1', '1'); });
  await seedStores(page, false, 'OLD', ['mcsa-journal']);
  await seedStores(page, false, 'NEW', ['mcsa-goals']);
  await page.reload();
  await expect.poll(() => storesLeft(page), { timeout: 10_000 }).toEqual(['mcsa-goals']);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.private.wipe-pending.v1'))).toBe(null);
});

test('gate 3: a deletion that finishes while he is on help never opens over the numbers; its result waits until he leaves', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=privacy');
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  await page.route('**/api/me/delete', async (r) => { await held; await r.continue(); });
  await page.locator('[data-action="deleteData"]').click();
  const confirm = page.locator('[data-host-screen="delete-confirm"]');
  await expect(confirm).toContainText(/journal and goals/i); // he is told before, not after, what leaves this phone
  await confirm.locator('button.primary').click();
  await page.locator('.help-badge').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  const gone = page.waitForResponse((r) => r.url().endsWith('/api/me/delete'));
  const url = page.url();
  release();
  await gone; // L402 gate 8 (#52): evidence the delete call finished, never a fixed sleep
  await expect.poll(() => storesLeft(page), { timeout: 10_000 }).toEqual([]); // and the wipe
  await expect(page.locator('[data-host="help-not-safe"] button')).toHaveCount(0); // signed out now: the wipe has run
  expect(page.url()).toBe(url); // never moved
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect(page.locator('[data-host-screen^="delete-"]')).toHaveCount(0); // nothing on top of the numbers
  await page.locator('[data-action="back"]').first().click();
  await expect(page.locator('[data-host-screen="delete-done"]')).toBeVisible(); // now he is told
});

test('gate 3: the sign-out call does not reach the server: never "Signed out."; he is told plainly, the phone is still cleared, and Try again works', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=settings');
  await expect(page.locator('[data-logout-note]')).toContainText(/journal and goals/i); // told before the one-tap log-out
  await expect(page.locator('[data-logout-note]')).not.toContainText(/nowhere else/i); // a shared goal has a copy with his grootman
  await seedStores(page);
  await page.route('**/api/auth/signout', (r) => r.abort('internetdisconnected'));
  await page.locator('[data-action="logOut"]').click();
  const panel = page.locator('[data-host-screen="signout-failed"]');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await expect(panel).not.toContainText('Signed out');
  await expect(panel).toContainText('no answer from our server'); // L655: said only what is known (no answer), never a cause
  await expect(panel.locator('a[href="/help"]')).toBeVisible();
  expect(await storesLeft(page)).toEqual([]); // his private journal and goals left this phone all the same
  expect((await call(page, '/api/me')).json.signedIn).toBe(true); // the truth: the server still holds his session
  await page.unroute('**/api/auth/signout');
  await panel.locator('[data-action="logOutAgain"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect((await call(page, '/api/me')).json.signedIn).toBe(false);
});

test('L654 (gate 4): an older shell cache that still holds /goals with his words loses that page at log-out; the shell and the card stay', async ({ page }) => {
  await join(page);
  await openScreen(page, '?screen=settings');
  await page.evaluate(async () => {
    const old = await caches.open('mcsa-shell-1700000000000'); // as a pre-L436 build left it
    await old.put('/goals', new Response('<p>Walk every morning</p><p>shared with grootman_x</p>', { headers: { 'content-type': 'text/html' } }));
    await old.put('/access', new Response('<p>access page</p>', { headers: { 'content-type': 'text/html' } }));
  });
  await page.locator('[data-action="logOut"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  const left = await page.evaluate(async () => {
    const c = await caches.open('mcsa-shell-1700000000000');
    return { goals: Boolean(await c.match('/goals')), journal: Boolean(await c.match('/journal')), access: Boolean(await c.match('/access')), keys: await caches.keys() };
  });
  expect(left.goals, 'his words are gone from the old shell').toBe(false);
  expect(left.journal).toBe(false);
  expect(left.access, 'the rest of the shell stays (no personal data)').toBe(true);
  expect(left.keys, 'the shell cache itself is kept').toContain('mcsa-shell-1700000000000');
});

test('L654/L655: a second tab showing his journal reloads when he logs out in the first, and shows nothing of his', async ({ page, context }) => {
  await join(page);
  const second = await context.newPage();
  await second.goto('/journal');
  await seedStores(second); // one entry in each private store, so "nothing of his" can fail
  await second.evaluate(() => { (window as unknown as { __before: boolean }).__before = true; });
  await openScreen(page, '?screen=settings');
  await page.locator('[data-action="logOut"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  // the second tab reloaded (the marker set before is gone), and is no longer his: the journal stores are gone
  await expect.poll(() => second.evaluate(() => (window as unknown as { __before?: boolean }).__before === true).catch(() => false), { timeout: 10_000 }).toBe(false);
  // whatever the reloaded page opens is empty: none of his entries survive
  const entries = await second.evaluate(async () => {
    let n = 0;
    for (const name of ['mcsa-journal', 'mcsa-goals']) {
      n += await new Promise<number>((res) => { const r = indexedDB.open(name); r.onupgradeneeded = () => { r.transaction?.abort(); }; r.onerror = () => res(0); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('entries')) { db.close(); res(0); return; } const c = db.transaction('entries').objectStore('entries').count(); c.onsuccess = () => { db.close(); res(c.result); }; }; });
    }
    return n;
  });
  expect(entries).toBe(0);
});
