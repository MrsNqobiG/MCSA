# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: just-joined-hint.spec.ts >> the first man left a journal entry and a post that waits, and the second has only just signed in: with no signal every place takes the phone for the second man's, and he neither sees the first man's things nor adds to them
- Location: tests/e2e/just-joined-hint.spec.ts:100:1

# Error details

```
Error: one answer in both

expect(received).toBe(expected) // Object.is equality

Expected: "55607a09cbd3e9aa"
Received: undefined
```

# Page snapshot

```yaml
- main [ref=f6e3]:
  - link "I need help now" [ref=f6e5] [cursor=pointer]:
    - /url: /help
  - generic [ref=f6e6]:
    - generic [ref=f6e8]:
      - generic [ref=f6e9]:
        - img "MCSA" [ref=f6e10]:
          - generic [aria-hidden] [ref=f6e11]: MCSA
        - button "Search" [ref=f6e12] [cursor=pointer]
        - button "Notifications" [ref=f6e16] [cursor=pointer]
        - button "+" [ref=f6e20] [cursor=pointer]
      - generic [ref=f6e24]:
        - heading "Majita" [level=1] [ref=f6e25]
        - paragraph [ref=f6e26]: Check in first, then the rooms
      - region "Today" [ref=f6e27]:
        - heading "Today" [level=2] [ref=f6e28]
        - list [ref=f6e29]:
          - listitem [ref=f6e30]:
            - link "Your welcome card is ready. Share it, or not" [ref=f6e31] [cursor=pointer]:
              - /url: /welcome/card
      - button "Howzit today, mfethu? No streaks here." [ref=f6e34] [cursor=pointer]:
        - generic [ref=f6e39]:
          - generic [ref=f6e40]: Howzit today, mfethu?
          - generic [ref=f6e41]: No streaks here.
      - button "Learn · 3 minutes Sleep first" [ref=f6e43] [cursor=pointer]:
        - generic [ref=f6e48]:
          - generic [ref=f6e49]: Learn · 3 minutes
          - generic [ref=f6e50]: Sleep first
      - navigation "More in Majita" [ref=f6e56]:
        - link "Your week" [ref=f6e57] [cursor=pointer]:
          - /url: /majita/week
        - link "Wins wall" [ref=f6e58] [cursor=pointer]:
          - /url: /wins
        - link "Pass it down" [ref=f6e59] [cursor=pointer]:
          - /url: /pass-it-down
        - link "New majita" [ref=f6e60] [cursor=pointer]:
          - /url: /majita/new-brothers
        - link "Crews" [ref=f6e61] [cursor=pointer]:
          - /url: /crews
        - link "Challenges" [ref=f6e62] [cursor=pointer]:
          - /url: /challenges
      - list [ref=f6e63]
      - status [ref=f6e64]:
        - paragraph [ref=f6e65]: Getting the posts…
      - paragraph [ref=f6e66]: Your rooms first, newest first. Nothing here is ranked.
    - generic [ref=f6e67]:
      - paragraph [ref=f6e68]: Best experience · photos on
      - navigation [ref=f6e70]:
        - button "Majita" [ref=f6e71] [cursor=pointer]
        - button "Rooms" [ref=f6e77] [cursor=pointer]
        - button "Inbox" [ref=f6e85] [cursor=pointer]
        - button "You" [ref=f6e90] [cursor=pointer]
        - button "HELP Help" [ref=f6e94] [cursor=pointer]:
          - generic [ref=f6e95]: HELP
          - generic [ref=f6e97]: Help
  - status
```

# Test source

```ts
  6   | /**
  7   |  * F310: he has just joined, or just signed in, and the app is closed before the phone has written down "someone was signed in here" (L309).
  8   |  * Then there is no signal, and he presses "I'm not safe": the app did not know him, asked nothing and kept nothing. The server's sign-in answer
  9   |  * leaves a short hash of his handle on the phone in the same step, so the phone does know. The hash decides, never the last man's note.
  10  |  * `neverWritten` holds that writing back on purpose, so nothing here depends on timing; the first test is the plain case, for repeating.
  11  |  */
  12  | test.use({ serviceWorkers: 'block', actionTimeout: 20_000 });
  13  | test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
  14  | const PASS = 'correct horse battery', name = () => 'jj_' + Math.random().toString(36).slice(2, 10);
  15  | 
  16  | const neverWritten = (c: BrowserContext | Page) => c.addInitScript(() => {
  17  |   const real = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v: unknown, k?: IDBValidKey) { if (k === 'hint') { this.transaction.abort(); throw new Error('the app was closed'); } return k === undefined ? real.call(this, v) : real.call(this, v, k); };
  18  | });
  19  | /** the real form, up to the codes */
  20  | async function join(page: Page, handle: string): Promise<string[]> {
  21  |   await page.goto('/?screen=popia'); const ticks = page.locator('[data-action="pc.toggle"]'); await expect(ticks).toHaveCount(3); for (let i = 0; i < 3; i++) await ticks.nth(i).click();
  22  |   await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  23  |   await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await page.locator('[data-host-screen="join"] button.primary').click();
  24  |   const codes = page.locator('[data-host-screen="codes"] .codes li'); await expect(codes).toHaveCount(5); return codes.allInnerTexts();
  25  | }
  26  | /** the sign-in form, and not a step further: the page that follows never gets to run */
  27  | async function signInOnly(page: Page, handle: string) {
  28  |   await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button'));
  29  |   await expect.poll(async () => (await page.context().cookies()).some((c) => c.name === 'mcsa_session')).toBe(true); await page.waitForURL(/screen=home/, { waitUntil: 'commit' });
  30  | }
  31  | /** the app is closed, the signal goes, and it is opened again at HELP */
  32  | async function againNoSignal(page: Page, context: BrowserContext): Promise<Page> {
  33  |   await context.route('**/api/**', (r) => r.abort()); const next = await context.newPage(); await page.close({ runBeforeUnload: false });
  34  |   await next.goto('/?screen=help'); await expect(next.locator(NUMBERS).first()).toBeVisible(); return next;
  35  | }
  36  | const press = (page: Page) => page.locator('[data-action="helpNotSafeTap"]').first().click();
  37  | const yes = (page: Page) => page.locator('[data-action="askNowYes"]');
  38  | const kept = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; }; }));
  39  | async function askedAndKept(page: Page) { await press(page); await yes(page).click(); await expect.poll(() => kept(page)).toBe(1); await expect(page.locator(NUMBERS).first()).toBeVisible(); }
  40  | /** nobody is asked, and nothing is kept: the numbers are there */
  41  | async function notAsked(page: Page) {
  42  |   await page.waitForTimeout(2000); // longer than the app waits for the phone's own note (1.5 s)
  43  |   await expect(page.locator('[data-action="helpNotSafeTap"]')).toHaveCount(0); await expect(yes(page)).toHaveCount(0); expect(await kept(page)).toBe(0); await expect(page.locator(NUMBERS).first()).toBeVisible();
  44  | }
  45  | /** how many requests MCSA has under this man's name */
  46  | async function under(handle: string): Promise<number> {
  47  |   const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  48  |   try { return (await db.query('SELECT 1 FROM clinical.crisis_tickets t JOIN operational.accounts a ON a.id = t.raised_by WHERE a.handle = $1', [handle])).rowCount ?? 0; } finally { await db.end(); }
  49  | }
  50  | const signal = (context: BrowserContext) => context.unroute('**/api/**');
  51  | 
  52  | test('he joins through the form, the signal goes, the app is opened again at HELP, and he presses "I\'m not safe": he is asked, and it is kept', async ({ page, context }) => {
  53  |   await join(page, name()); await askedAndKept(await againNoSignal(page, context));
  54  | });
  55  | for (const way of ['joined', 'signed in', 'came back with a recovery code']) test(`he ${way} a moment ago and the phone wrote nothing down: he is asked, it is kept, and it goes once, as his, when signal is back`, async ({ page, context }) => {
  56  |   const him = name(); if (way === 'joined') await neverWritten(context);
  57  |   const codes = await join(page, him);
  58  |   if (way !== 'joined') {
  59  |     const first = await context.newPage(); await page.close(); page = first; await page.goto('/works-offline.html'); await context.clearCookies();
  60  |     await page.evaluate(async () => { localStorage.clear(); await Promise.all((await indexedDB.databases()).map((d) => new Promise((ok) => { const r = indexedDB.deleteDatabase(d.name!); r.onsuccess = r.onerror = r.onblocked = ok; }))); });
  61  |   }
  62  |   if (way !== 'joined') await neverWritten(context);
  63  |   if (way === 'signed in') await signInOnly(page, him);
  64  |   if (way.includes('code')) { await page.goto('/recover'); await page.fill('input[name="handle"]', him); await page.fill('input[name="code"]', codes[0].trim()); for (const p of await page.locator('input[type="password"]').all()) await p.fill(PASS + ' two'); await submitForm(page, page.locator('form button').last()); await expect.poll(async () => (await context.cookies()).some((c) => c.name === 'mcsa_session')).toBe(true); }
  65  |   const next = await againNoSignal(page, context); await askedAndKept(next); expect(await under(him)).toBe(0);
  66  |   await signal(context); await next.goto('/?screen=home'); await expect.poll(() => under(him), { timeout: 20_000 }).toBe(1); await expect.poll(() => kept(next)).toBe(0);
  67  | });
  68  | test('the last man\'s note is still on the phone, his sign-in has ended, and another man has just signed in: the request is the second man\'s, never the first\'s', async ({ page, context }) => {
  69  |   const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  70  |   await join(page, a); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await context.clearCookies(); await page.goto('/works-offline.html');
  71  |   await neverWritten(context); await signInOnly(page, b);
  72  |   const next = await againNoSignal(page, context); await askedAndKept(next); await signal(context);
  73  |   await next.goto('/?screen=home'); await expect.poll(() => under(b), { timeout: 20_000 }).toBe(1); expect(await under(a)).toBe(0);
  74  | });
  75  | test('kept for a man who has just joined, and then somebody else signs in: it is not sent as his', async ({ page, context }) => {
  76  |   const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  77  |   await neverWritten(context); await join(page, a); const next = await againNoSignal(page, context); await askedAndKept(next); await signal(context); await context.clearCookies();
  78  |   const third = await context.newPage(); await next.close(); await signInOnly(third, b); await third.goto('/?screen=home'); await expect.poll(() => kept(third), { timeout: 20_000 }).toBe(0); expect(await under(b)).toBe(0);
  79  | });
  80  | for (const how of ['the log-out went through', 'the log-out could not reach MCSA and is still owed']) test(`he has logged out, and ${how}: nobody is asked, and nothing is kept`, async ({ page, context }) => {
  81  |   await neverWritten(context); await join(page, name()); await page.goto('/?screen=settings'); await page.waitForLoadState('networkidle');
  82  |   if (how.includes('owed')) await context.route('**/api/auth/signout', (r) => r.abort());
  83  |   await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForTimeout(1500);
  84  |   await notAsked(await againNoSignal(page, context));
  85  | });
  86  | test('MCSA has said that nobody is signed in here: with no signal after that, nobody is asked', async ({ page, context }) => {
  87  |   await neverWritten(context); await join(page, name()); await context.clearCookies({ name: 'mcsa_session' });
  88  |   const p = await context.newPage(); await page.close({ runBeforeUnload: false }); await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/me')), p.goto('/?screen=help')]); await p.waitForTimeout(500);
  89  |   await notAsked(await againNoSignal(p, context));
  90  | });
  91  | 
  92  | const marks = async (c: BrowserContext) => { const all = await c.cookies(), of = (n: string) => all.find((x) => x.name === n); return { here: of('mcsa_here')?.value, named: of('mcsa_named')?.value, hours: ((of('mcsa_here')?.expires ?? 0) * 1000 - Date.now()) / 3_600_000, session: ((of('mcsa_session')?.expires ?? 0) * 1000 - Date.now()) / 3_600_000 }; };
  93  | const journal = async (page: Page, words: string) => { await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.'); };
  94  | /** he shares a post with no signal: it waits on this phone, and shows on his Home */
  95  | async function post(page: Page, words: string) {
  96  |   const home = page.locator('[data-screen-label="A4 Home feed"]'), box = page.locator('[data-screen-label="A5 Composer + routing"]');
  97  |   await home.locator('[data-action="goComposer"]').click(); await box.getByRole('textbox').fill(words); await box.locator('[data-action="r.pick"]').first().click(); await box.locator('[data-action="v.pick"]', { hasText: 'Trusted' }).click();
  98  |   await box.locator('[data-action="share"]').click(); await expect(page.locator('[data-host-screen="queued"]')).toContainText('Saved on this phone, not sent yet'); await page.getByRole('button', { name: 'Sharp', exact: true }).click(); await expect(home).toContainText(words);
  99  | }
  100 | test('the first man left a journal entry and a post that waits, and the second has only just signed in: with no signal every place takes the phone for the second man\'s, and he neither sees the first man\'s things nor adds to them', async ({ page, context }) => {
  101 |   const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  102 |   await join(page, a); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await journal(page, 'journal of the first man');
  103 |   await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await context.route('**/api/**', (r) => r.abort()); await post(page, 'post of the first man'); await context.unroute('**/api/**');
  104 |   await page.goto('/works-offline.html'); await context.clearCookies(); // his sign-in ended by itself
  105 |   await neverWritten(context); await signInOnly(page, b); const m = await marks(context);
> 106 |   expect(m.here).toMatch(/^[0-9a-f]{16}$/); expect(m.named, 'one answer in both').toBe(m.here); expect(m.hours, 'never longer than the sign-in').toBeLessThanOrEqual(m.session + 0.01);
      |                                                                                   ^ Error: one answer in both
  107 |   const next = await againNoSignal(page, context); await askedAndKept(next);
  108 |   for (const at of ['/?screen=home', '/messages', '/journal']) { await next.goto(at); await next.waitForTimeout(2500); await expect(next.locator('body')).not.toContainText('of the first man'); }
  109 |   await journal(next, 'journal of the second man'); const now = await marks(context); if (now.named) expect(now.named).toBe(m.here); expect(now.here).toBe(m.here);
  110 |   await context.clearCookies(); await signal(context); await signInOnly(next, a); await next.goto('/journal'); await expect(next.locator('main')).toContainText('journal of the first man'); await expect(next.locator('main')).not.toContainText('of the second man');
  111 |   expect(await under(a), 'the second man\'s request is never sent as the first man\'s').toBe(0);
  112 | });
  113 | for (const mark of ['the new mark', 'only the note this phone had before (as it was without the new mark)']) test(`staff ended his sign-in while the app was closed, and the next man opens it with no signal, with ${mark}: he is asked, and what he keeps is never sent as his own`, async ({ page, context }) => {
  114 |   const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  115 |   if (mark === 'the new mark') await neverWritten(context);
  116 |   await join(page, a); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); expect(Boolean((await marks(context)).here)).toBe(mark === 'the new mark');
  117 |   const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { await db.query('DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [a]); } finally { await db.end(); }
  118 |   const next = await againNoSignal(page, context); await askedAndKept(next); await signal(context);
  119 |   // the first page with signal says nobody is signed in: the mark is gone, nothing has gone to MCSA under any name, and with no signal nobody is asked any more
  120 |   await Promise.all([next.waitForResponse((r) => r.url().endsWith('/api/me')), next.goto('/?screen=help')]); await expect.poll(async () => (await marks(context)).here).toBeUndefined(); expect(await under(a)).toBe(0);
  121 |   const after = await againNoSignal(next, context); await after.waitForTimeout(2000); await expect(after.locator('[data-action="helpNotSafeTap"]')).toHaveCount(0); await signal(context);
  122 |   await signInOnly(after, b); await after.goto('/?screen=home'); await expect.poll(() => kept(after), { timeout: 20_000 }).toBe(0); expect([await under(a), await under(b)]).toEqual([0, 0]);
  123 | });
  124 | 
```