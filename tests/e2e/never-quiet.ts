import fs from 'node:fs';
import { chromium, type BrowserType, type Page, type Request } from '@playwright/test';

/**
 * L781: in Firefox (F66; PRs 103 and 101) /directory was drawn and "the network goes quiet" never came in 120 s, and nothing said what
 * was still open. So while such a wait is still going after 30 s, and again after 90 s, the log says what the page
 * itself still has open, whether the server ever got it, and how its service worker is. It changes no result and no limit.
 * Said during the wait, not after: once a test has timed out its page is being closed. Paths only, never a query.
 * Not known from here: which fetch the worker itself holds. An open request the server never got is the sign of it.
 * L1016: "quiet" can also be lost by the tool itself: see quietButNotSaid.
 * Loaded once by playwright.config.ts, which every worker reads.
 */
export const sayAfter = { ms: [30_000, 90_000] };

const within = <T>(p: Promise<T>, ms: number): Promise<T | 'no answer'> => {
  let t: NodeJS.Timeout | undefined;
  return Promise.race([p, new Promise<'no answer'>((ok) => { t = setTimeout(ok, ms, 'no answer'); })]).finally(() => clearTimeout(t));
};
const pathOf = (url: string) => { try { const u = new URL(url); return u.protocol.startsWith('http') ? u.pathname : u.protocol; } catch { return '?'; } };

async function openState(r: Request): Promise<string | null> {
  const res = await within(r.response().catch(() => null), 1000);
  if (res === 'no answer') return 'no answer yet';
  if (!res) return null; // it failed: over
  // not res.finished(): that settles only while something listens to the page's requests, so it called every file open
  return (await within(res.body().catch(() => null), 1000)) === 'no answer' ? `answered ${res.status()}, still arriving` : null;
}

/** The last time the test server got this path, from any worker (tools/vite/request-lines.mjs; CI only). */
function serverGot(text: string | null, path: string): string {
  if (text === null) return '';
  const l = text.split('\n').filter((x) => x.endsWith(' arrived') && x.split(' ')[3] === path).at(-1);
  return l ? `; the server last got this path at ${l.split(' ')[0]} (any worker)` : '; the server never got this path';
}

export async function whatIsOpen(page: Page): Promise<string[]> {
  const file = process.env.E2E_REQUEST_LINES, text = file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  const asked = await within(page.requests().catch(() => [] as Request[]), 5000);
  const open = asked === 'no answer' ? ['the browser did not list them in 5 s'] : (await Promise.all(asked.map(async (r) => {
    const s = await openState(r);
    return s && `${r.method()} ${pathOf(r.url())} (${r.resourceType()}): ${s}${serverGot(text, pathOf(r.url()))}`;
  }))).filter((x): x is string => !!x);
  const inside = await within(page.evaluate(async () => {
    const soon = <T>(p: Promise<T>) => Promise.race([p, new Promise<'no answer in 2 s'>((ok) => setTimeout(ok, 2000, 'no answer in 2 s'))]);
    const out = [`page: ${document.readyState}`];
    if (!navigator.serviceWorker) return [...out, 'service worker: not available here'];
    const reg = await soon(navigator.serviceWorker.getRegistration());
    out.push(typeof reg === 'string' ? `service worker: ${reg}` : !reg ? 'service worker: none registered'
      : `service worker: installing=${reg.installing?.state ?? 'none'} waiting=${reg.waiting?.state ?? 'none'} active=${reg.active?.state ?? 'none'}; in charge of this page: ${navigator.serviceWorker.controller ? 'yes' : 'no'}`);
    const kept = await soon(caches.keys());
    return [...out, `kept files: ${typeof kept === 'string' ? kept : `${kept.length} stores`}`];
  }).catch((e: Error) => [`the page could not be asked: ${e.message.split('\n')[0]}`]), 6000);
  return [`still open, of the last ${asked === 'no answer' ? '?' : asked.length} requests: ${open.length || 'none'}`, ...open.map((l) => `  ${l}`), ...(inside === 'no answer' ? ['the page did not answer in 6 s'] : inside)];
}

/**
 * L1016: Playwright (1.66.1) can say "quiet" before the page has loaded, take it back when the page loads, and never say it
 * again: a request came and went in between, and that does not start its clock a second time. Seen with no app at all
 * (never-quiet.spec.ts). So a wait still going after `from` ms also ends here, on what the tool itself means by quiet: the page has
 * loaded, nothing is open, and nothing was asked for 500 ms. Anything open, or a page that cannot answer, keeps it waiting.
 */
async function quietButNotSaid(page: Page, over: () => boolean, from = 2000): Promise<void> {
  const rest = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
  const look = async () => {
    const asked = await within(page.requests().catch(() => null), 5000);
    const state = await within(page.evaluate(() => `${document.readyState} ${performance.timeOrigin}`).catch(() => ''), 5000);
    return asked === 'no answer' || !asked || !state.startsWith('complete ') ? null : { asked, state, last: asked.at(-1) };
  };
  for (await rest(from); !over(); await rest(500)) {
    const a = await look(); if (!a) continue;
    await rest(500);
    if ((await Promise.all(a.asked.map(openState))).some(Boolean)) continue;
    const b = await look();
    if (b && b.last === a.last && b.state === a.state && !over()) return console.log(`\nQUIET, BUT NEVER SAID — ${pathOf(page.url())}: loaded, nothing open, nothing asked for 500 ms (L1016)`);
  }
  await new Promise(() => {}); // the other wait has ended
}

const proto = Object.getPrototypeOf(chromium) as BrowserType, launch = proto.launch;
let patched = false;
proto.launch = async function (this: BrowserType, ...args) {
  const browser = await launch.apply(this, args);
  if (!patched) browser.on('context', (c) => c.on('page', (p) => {
    if (patched) return;
    patched = true;
    const P = Object.getPrototypeOf(p) as Page, wait = P.waitForLoadState;
    P.waitForLoadState = async function (this: Page, state, options) {
      if (state !== 'networkidle') return wait.call(this, state, options);
      const from = Date.now();
      const timers = sayAfter.ms.map((ms) => setTimeout(async () => {
        const lines = await whatIsOpen(this).catch((e: Error) => [e.message.split('\n')[0]]);
        console.log(`\nNEVER QUIET — ${pathOf(this.url())}, ${Math.round((Date.now() - from) / 1000)} s into the wait, ${new Date().toISOString()}\n${lines.map((l) => `    ${l}`).join('\n')}`);
      }, ms));
      let over = false;
      const said = wait.call(this, state, options);
      said.catch(() => {}); // it may still fail after this wait has ended: the test is done with it
      try { return await Promise.race([said, quietButNotSaid(this, () => over)]); } finally { over = true; timers.forEach(clearTimeout); }
    };
  }));
  return browser;
};
