# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: access-settings.spec.ts >> no request ever carries a setting (D4), page or service worker
- Location: tests/e2e/access-settings.spec.ts:93:1

# Error details

```
Test timeout of 120000ms exceeded.
```

```
Error: page.call: Test timeout of 120000ms exceeded.
```

# Page snapshot

```yaml
- main [ref=f1e3]:
  - link "I need help now" [ref=f1e5] [cursor=pointer]:
    - /url: /help
  - generic [ref=f1e6]:
    - generic [ref=f1e8]:
      - generic [ref=f1e9]:
        - img "MCSA" [ref=f1e10]:
          - generic [aria-hidden] [ref=f1e11]: MCSA
        - button "Search" [ref=f1e12] [cursor=pointer]
        - button "Notifications" [ref=f1e16] [cursor=pointer]
        - button "+" [ref=f1e20] [cursor=pointer]
      - generic [ref=f1e24]:
        - heading "Majita" [level=1] [ref=f1e25]
        - paragraph [ref=f1e26]: Check in first, then the rooms
      - button "Howzit today, mfethu? No streaks here. Okay" [ref=f1e27] [cursor=pointer]:
        - generic [ref=f1e30]:
          - generic [ref=f1e32]:
            - generic [ref=f1e33]: Howzit today, mfethu?
            - generic [ref=f1e34]: No streaks here.
          - generic [ref=f1e36]: Okay
      - button "Learn · 3 minutes Sleep first" [ref=f1e39] [cursor=pointer]:
        - generic [ref=f1e44]:
          - generic [ref=f1e45]: Learn · 3 minutes
          - generic [ref=f1e46]: Sleep first
      - navigation "More in Majita" [ref=f1e52]:
        - link "Your week" [ref=f1e53] [cursor=pointer]:
          - /url: /majita/week
        - link "Wins wall" [ref=f1e54] [cursor=pointer]:
          - /url: /wins
        - link "Pass it down" [ref=f1e55] [cursor=pointer]:
          - /url: /pass-it-down
        - link "New majita" [ref=f1e56] [cursor=pointer]:
          - /url: /majita/new-brothers
        - link "Crews" [ref=f1e57] [cursor=pointer]:
          - /url: /crews
        - link "Challenges" [ref=f1e58] [cursor=pointer]:
          - /url: /challenges
      - list [ref=f1e59]:
        - listitem [ref=f1e60]:
          - generic [ref=f1e62]:
            - generic [ref=f1e63]:
              - button "Thabo_Rise" [ref=f1e64] [cursor=pointer]
              - generic [aria-hidden] [ref=f1e65]: ·
              - button "Fatherhood" [ref=f1e66] [cursor=pointer]
              - generic [aria-hidden] [ref=f1e67]: ·
              - generic [ref=f1e68]: 2h
            - button "Three weeks sober today. My daughter noticed before I said anything." [ref=f1e69] [cursor=pointer]
            - generic [ref=f1e70]:
              - button "Respect 47" [ref=f1e71] [cursor=pointer]:
                - generic [ref=f1e72]: Respect
                - generic [ref=f1e73]: "47"
              - button "Solidarity 12" [ref=f1e75] [cursor=pointer]:
                - generic [ref=f1e76]: Solidarity
                - generic [ref=f1e77]: "12"
              - button "Report" [ref=f1e79] [cursor=pointer]
            - button "Sticker" [ref=f1e84] [cursor=pointer]
            - button "Ask for a rally" [ref=f1e85] [cursor=pointer]
        - listitem [ref=f1e91]:
          - generic [ref=f1e93]:
            - generic [ref=f1e94]:
              - button "Zakes" [ref=f1e95] [cursor=pointer]
              - generic [aria-hidden] [ref=f1e96]: ·
              - button "Mental Health" [ref=f1e97] [cursor=pointer]
              - generic [aria-hidden] [ref=f1e98]: ·
              - generic [ref=f1e99]: 4h
            - button "My son asked me why I never smile. Didn’t have an answer for him." [ref=f1e100] [cursor=pointer]
            - button "42 majita have his back Words open here ›" [ref=f1e101] [cursor=pointer]:
              - generic [ref=f1e103]: 42 majita have his back
              - generic [ref=f1e104]: Words open here ›
            - generic [ref=f1e105]:
              - button "Respect 3" [ref=f1e106] [cursor=pointer]:
                - generic [ref=f1e107]: Respect
                - generic [ref=f1e108]: "3"
              - button "Solidarity 42" [ref=f1e110] [cursor=pointer]:
                - generic [ref=f1e111]: Solidarity
                - generic [ref=f1e112]: "42"
              - button "Report" [ref=f1e114] [cursor=pointer]
            - button "Sticker" [ref=f1e119] [cursor=pointer]
        - listitem [ref=f1e120]:
          - generic [ref=f1e122]:
            - generic [ref=f1e123]:
              - button "Dr Mokoena" [ref=f1e124] [cursor=pointer]
              - generic [ref=f1e125]: Verified
              - generic [aria-hidden] [ref=f1e126]: ·
              - button "Mental Health" [ref=f1e127] [cursor=pointer]
              - generic [aria-hidden] [ref=f1e128]: ·
              - generic [ref=f1e129]: 6h
            - button "Sleep is the first thing to go and the first thing to fix. If you’re reading this at 2am, that isn’t a character flaw. It’s a signal." [ref=f1e130] [cursor=pointer]
            - generic [ref=f1e131]:
              - button "Respect 88" [ref=f1e132] [cursor=pointer]:
                - generic [ref=f1e133]: Respect
                - generic [ref=f1e134]: "88"
              - button "Solidarity 5" [ref=f1e136] [cursor=pointer]:
                - generic [ref=f1e137]: Solidarity
                - generic [ref=f1e138]: "5"
              - button "Report" [ref=f1e140] [cursor=pointer]
            - button "Sticker" [ref=f1e145] [cursor=pointer]
            - button "Ask for a rally" [ref=f1e146] [cursor=pointer]
            - generic [ref=f1e152]: 2 majita asked for a rally for him · moderator reviewing
        - listitem [ref=f1e154]:
          - generic [ref=f1e156]:
            - generic [ref=f1e157]:
              - button "Lebo_Dad" [ref=f1e158] [cursor=pointer]
              - generic [aria-hidden] [ref=f1e159]: ·
              - button "Purpose & Growth" [ref=f1e160] [cursor=pointer]
              - generic [aria-hidden] [ref=f1e161]: ·
              - generic [ref=f1e162]: 9h
            - button "Got the job. Start Monday. Bus leaves at 5:10 so I’m going to be that guy in the room at 4am." [ref=f1e163] [cursor=pointer]
            - generic [ref=f1e164]:
              - button "Respect 61" [ref=f1e165] [cursor=pointer]:
                - generic [ref=f1e166]: Respect
                - generic [ref=f1e167]: "61"
              - button "Solidarity 0" [ref=f1e169] [cursor=pointer]:
                - generic [ref=f1e170]: Solidarity
                - generic [ref=f1e171]: "0"
              - button "Report" [ref=f1e172] [cursor=pointer]
            - button "Sticker" [ref=f1e177] [cursor=pointer]
            - button "Ask for a rally" [ref=f1e178] [cursor=pointer]
      - status
      - paragraph [ref=f1e184]: Your rooms first, newest first. Nothing here is ranked.
    - generic [ref=f1e185]:
      - paragraph [ref=f1e186]: Best experience · photos on
      - navigation [ref=f1e188]:
        - button "Majita" [ref=f1e189] [cursor=pointer]
        - button "Rooms" [ref=f1e195] [cursor=pointer]
        - button "Inbox" [ref=f1e203] [cursor=pointer]
        - button "You" [ref=f1e208] [cursor=pointer]
        - button "HELP Help" [ref=f1e212] [cursor=pointer]:
          - generic [ref=f1e213]: HELP
          - generic [ref=f1e215]: Help
  - status
  - generic "This screen shows demo data": DEMO DATA
```

# Test source

```ts
  1  | import fs from 'node:fs';
  2  | import { chromium, type BrowserType, type Page, type Request } from '@playwright/test';
  3  | 
  4  | /**
  5  |  * L781: in Firefox (F66; PRs 103 and 101) /directory was drawn and "the network goes quiet" never came in 120 s, and nothing said what
  6  |  * was still open. So while such a wait is still going after 30 s, and again after 90 s, the log says what the page
  7  |  * itself still has open, whether the server ever got it, and how its service worker is. It changes no result and no limit.
  8  |  * Said during the wait, not after: once a test has timed out its page is being closed. Paths only, never a query.
  9  |  * Not known from here: which fetch the worker itself holds. An open request the server never got is the sign of it.
  10 |  * Loaded once by playwright.config.ts, which every worker reads.
  11 |  */
  12 | export const sayAfter = { ms: [30_000, 90_000] };
  13 | 
  14 | const within = <T>(p: Promise<T>, ms: number): Promise<T | 'no answer'> => {
  15 |   let t: NodeJS.Timeout | undefined;
  16 |   return Promise.race([p, new Promise<'no answer'>((ok) => { t = setTimeout(ok, ms, 'no answer'); })]).finally(() => clearTimeout(t));
  17 | };
  18 | const pathOf = (url: string) => { try { const u = new URL(url); return u.protocol.startsWith('http') ? u.pathname : u.protocol; } catch { return '?'; } };
  19 | 
  20 | async function openState(r: Request): Promise<string | null> {
  21 |   const res = await within(r.response().catch(() => null), 1000);
  22 |   if (res === 'no answer') return 'no answer yet';
  23 |   if (!res) return null; // it failed: over
  24 |   // not res.finished(): that settles only while something listens to the page's requests, so it called every file open
  25 |   return (await within(res.body().catch(() => null), 1000)) === 'no answer' ? `answered ${res.status()}, still arriving` : null;
  26 | }
  27 | 
  28 | /** The last time the test server got this path, from any worker (tools/vite/request-lines.mjs; CI only). */
  29 | function serverGot(text: string | null, path: string): string {
  30 |   if (text === null) return '';
  31 |   const l = text.split('\n').filter((x) => x.endsWith(' arrived') && x.split(' ')[3] === path).at(-1);
  32 |   return l ? `; the server last got this path at ${l.split(' ')[0]} (any worker)` : '; the server never got this path';
  33 | }
  34 | 
  35 | export async function whatIsOpen(page: Page): Promise<string[]> {
  36 |   const file = process.env.E2E_REQUEST_LINES, text = file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  37 |   const asked = await within(page.requests().catch(() => [] as Request[]), 5000);
  38 |   const open = asked === 'no answer' ? ['the browser did not list them in 5 s'] : (await Promise.all(asked.map(async (r) => {
  39 |     const s = await openState(r);
  40 |     return s && `${r.method()} ${pathOf(r.url())} (${r.resourceType()}): ${s}${serverGot(text, pathOf(r.url()))}`;
  41 |   }))).filter((x): x is string => !!x);
  42 |   const inside = await within(page.evaluate(async () => {
  43 |     const soon = <T>(p: Promise<T>) => Promise.race([p, new Promise<'no answer in 2 s'>((ok) => setTimeout(ok, 2000, 'no answer in 2 s'))]);
  44 |     const out = [`page: ${document.readyState}`];
  45 |     if (!navigator.serviceWorker) return [...out, 'service worker: not available here'];
  46 |     const reg = await soon(navigator.serviceWorker.getRegistration());
  47 |     out.push(typeof reg === 'string' ? `service worker: ${reg}` : !reg ? 'service worker: none registered'
  48 |       : `service worker: installing=${reg.installing?.state ?? 'none'} waiting=${reg.waiting?.state ?? 'none'} active=${reg.active?.state ?? 'none'}; in charge of this page: ${navigator.serviceWorker.controller ? 'yes' : 'no'}`);
  49 |     const kept = await soon(caches.keys());
  50 |     return [...out, `kept files: ${typeof kept === 'string' ? kept : `${kept.length} stores`}`];
  51 |   }).catch((e: Error) => [`the page could not be asked: ${e.message.split('\n')[0]}`]), 6000);
  52 |   return [`still open, of the last ${asked === 'no answer' ? '?' : asked.length} requests: ${open.length || 'none'}`, ...open.map((l) => `  ${l}`), ...(inside === 'no answer' ? ['the page did not answer in 6 s'] : inside)];
  53 | }
  54 | 
  55 | const proto = Object.getPrototypeOf(chromium) as BrowserType, launch = proto.launch;
  56 | let patched = false;
  57 | proto.launch = async function (this: BrowserType, ...args) {
  58 |   const browser = await launch.apply(this, args);
  59 |   if (!patched) browser.on('context', (c) => c.on('page', (p) => {
  60 |     if (patched) return;
  61 |     patched = true;
  62 |     const P = Object.getPrototypeOf(p) as Page, wait = P.waitForLoadState;
  63 |     P.waitForLoadState = async function (this: Page, state, options) {
  64 |       if (state !== 'networkidle') return wait.call(this, state, options);
  65 |       const from = Date.now();
  66 |       const timers = sayAfter.ms.map((ms) => setTimeout(async () => {
  67 |         const lines = await whatIsOpen(this).catch((e: Error) => [e.message.split('\n')[0]]);
  68 |         console.log(`\nNEVER QUIET — ${pathOf(this.url())}, ${Math.round((Date.now() - from) / 1000)} s into the wait, ${new Date().toISOString()}\n${lines.map((l) => `    ${l}`).join('\n')}`);
  69 |       }, ms));
> 70 |       try { return await wait.call(this, state, options); } finally { timers.forEach(clearTimeout); }
     |                               ^ Error: page.call: Test timeout of 120000ms exceeded.
  71 |     };
  72 |   }));
  73 |   return browser;
  74 | };
  75 | 
```