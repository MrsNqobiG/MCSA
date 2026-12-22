import { expect, devices, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { generate } from 'otplib';
import { cleanEnv, parseEnv, seedLogPath } from '../../tools/demo-db.mjs';
import { waitForServer } from '../../tools/demo-start.mjs';

/**
 * L430 — the evidence recordings (operator task, 11 Nov). Shared helpers: the recording server, the contexts that record
 * video, sign-in, and the caption bar. Synthetic data only, on its own database (mcsa_demo_evtest), never the demo's.
 * The server is the real production start command (`node build/index.js`) on plain http://localhost:4195.
 */
export const ENV = '.env.demo-evtest';
export const DB = 'mcsa_demo_evtest';
export const vars = parseEnv(fs.readFileSync(ENV, 'utf8'));
if (!vars.PG_URL_OWNER.endsWith(`/${DB}`)) throw new Error('REFUSED: the recordings run only on their own database');
export const ORIGIN = vars.ORIGIN;
if (ORIGIN !== 'http://localhost:4195') throw new Error('REFUSED: the recording server is http://localhost:4195 only (the demo link uses its own ports)');
export const OUT = path.resolve(process.env.EVIDENCE_OUT ?? 'docs/evidence/2026-11-11');
export const VIDEOS = path.join(OUT, 'videos');
export const PACE = Number(process.env.EVIDENCE_PACE ?? 900); // ms a viewer gets to read each step

let server: ChildProcess | null = null;
export async function startServer() {
  if (server) return;
  server = spawn(process.execPath, [`--env-file=${ENV}`, 'build/index.js'], { env: cleanEnv(vars), stdio: 'ignore' });
  await waitForServer(ORIGIN);
}
export async function stopServer() {
  const s = server;
  if (!s) return;
  const gone = new Promise((r) => s.once('exit', r));
  s.kill();
  await gone;
  server = null;
  await expect(fetch(`${ORIGIN}/api/health`, { signal: AbortSignal.timeout(2000) })).rejects.toThrow(); // proven, not assumed
}

export const creds = () => {
  const out: Record<string, string> = {};
  for (const m of fs.readFileSync(seedLogPath(DB), 'utf8').matchAll(/^(\S+) \(\w+\): passphrase (\S+)$/gm)) out[m[1]] = m[2];
  return out;
};

const PHONE = devices['Pixel 7'];
const DESKTOP = devices['Desktop Chrome'];
type Rec = { ctx: BrowserContext; page: Page; name: string };
const open: Rec[] = [];

/** A context that records its own video. `phone` for member screens, `desktop` for staff and documents. */
export async function recorder(browser: Browser, name: string, kind: 'phone' | 'desktop', caption: string): Promise<Rec> {
  const dev = kind === 'phone' ? PHONE : DESKTOP;
  const size = dev.viewport;
  const ctx = await browser.newContext({ ...dev, baseURL: ORIGIN, serviceWorkers: 'allow', acceptDownloads: true, recordVideo: { dir: path.join(OUT, '.raw'), size } });
  await ctx.addInitScript(captionScript, caption);
  const page = await ctx.newPage();
  const rec = { ctx, page, name };
  open.push(rec);
  return rec;
}

/** Close the context and keep its video under a readable name. */
export async function keep(rec: Rec) {
  const v = rec.page.video();
  await rec.ctx.close();
  const i = open.indexOf(rec);
  if (i >= 0) open.splice(i, 1);
  if (v) {
    fs.mkdirSync(VIDEOS, { recursive: true });
    await v.saveAs(path.join(VIDEOS, `${rec.name}.webm`));
    await v.delete();
  }
}
export async function keepAll() { for (const r of [...open]) await keep(r); }

/**
 * The caption bar: a thin strip across the very top of every recorded page, above the app's own DEMO DATA chip (which
 * sits 24 px down), fixed, with no pointer events and hidden from assistive technology. It says where the video was made; it
 * never says "real" or "demo" about a screen: that label is the app's own chip.
 */
function captionScript(text: string) {
  const put = () => {
    if (!document.body || document.getElementById('__evidence_caption')) return;
    const d = document.createElement('div');
    d.id = '__evidence_caption';
    d.setAttribute('aria-hidden', 'true');
    d.textContent = (sessionStorage.getItem('__evidence_caption') || text);
    d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;pointer-events:none;font:600 11px/1.3 system-ui,sans-serif;color:#fff;background:rgba(20,20,20,.82);padding:3px 6px;text-align:center';
    document.body.appendChild(d);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put); else put();
}
/** Change the caption for the rest of this page's life (and its reloads in this tab). */
export async function caption(page: Page, text: string) {
  await page.evaluate((t) => {
    try { sessionStorage.setItem('__evidence_caption', t); } catch { /* storage off: the bar still changes below */ }
    const d = document.getElementById('__evidence_caption');
    if (d) d.textContent = t;
  }, text).catch(() => {});
}

export const pause = (page: Page, n = 1) => page.waitForTimeout(PACE * n);

export async function submit(page: Page, button: ReturnType<Page['locator']>) {
  const loaded = page.waitForEvent('load', { timeout: 30_000 });
  await button.click();
  await loaded;
}

/** Sign in through the real /signin page; staff complete the real second factor (/mfa) with the seed's authenticator key. */
export async function signIn(page: Page, handle: string, passphrase = creds()[handle]) {
  await page.goto('/signin');
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', passphrase);
  await pause(page, 0.5);
  await submit(page, page.locator('form button').first());
  if (new URL(page.url()).pathname === '/mfa') {
    await pause(page, 0.5);
    await page.fill('input[name="code"]', await generate({ secret: vars.SEED_MFA_SECRET }));
    await pause(page, 0.5);
    await submit(page, page.locator('form button').first());
  }
  expect((await (await page.request.get('/api/me')).json()).signedIn, `${handle} signed in`).toBe(true);
}

export async function openOnScreen(page: Page, query: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/' + query)]);
  await page.waitForTimeout(400);
}

export async function workerReady(page: Page) {
  await page.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('no service worker')), 30_000))]));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true);
}

/** The phone loses its network: the browser's offline switch AND every request refused (as tests/demo/offline-link.spec.ts). */
export async function cutNetwork(context: BrowserContext, page: Page) {
  await context.setOffline(true);
  await context.route('**/*', (r) => r.abort('internetdisconnected'));
  const reached = await page.evaluate(async () => { try { const r = await fetch('/api/health?cut=' + Date.now(), { cache: 'no-store' }); return r.status; } catch { return null; } });
  if (reached !== null) throw new Error(`network not cut: the server answered (HTTP ${reached})`);
}
export async function restoreNetwork(context: BrowserContext) {
  await context.unroute('**/*');
  await context.setOffline(false);
}

/** Slowly scroll the whole screen so a viewer sees all of it, then back to the top. */
export async function tour(page: Page, scroller = '.phone') {
  await pause(page);
  const el = page.locator(scroller).first();
  const h = await el.evaluate((e) => {
    const all = [e, ...Array.from(e.querySelectorAll('*'))] as HTMLElement[];
    const s = all.find((x) => x.scrollHeight > x.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(x).overflowY));
    if (!s) return 0;
    s.setAttribute('data-evidence-scroll', '1');
    return s.scrollHeight - s.clientHeight;
  }).catch(() => 0);
  if (h > 0) {
    const s = page.locator('[data-evidence-scroll]').first();
    for (let y = 0; y < h; y += 260) { await s.evaluate((e, yy) => e.scrollTo({ top: yy, behavior: 'smooth' }), y + 260); await page.waitForTimeout(PACE * 0.7); }
    await pause(page);
    await s.evaluate((e) => e.scrollTo({ top: 0, behavior: 'smooth' }));
  }
  await pause(page);
}

/** Render text (a command's output, a document) in a desktop page, as a terminal or a reading view, for the video. */
export async function showText(page: Page, title: string, text: string, mode: 'terminal' | 'doc' = 'terminal') {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const css = mode === 'terminal'
    ? 'body{margin:0;background:#0c0c0c;color:#d7d7d7;font:13px/1.45 Consolas,monospace}h1{font:600 13px system-ui;color:#9cdcfe;margin:0;padding:8px 12px;background:#1e1e1e}pre{margin:0;padding:12px;white-space:pre-wrap}'
    : 'body{margin:0;background:#fff;color:#111;font:15px/1.5 system-ui,sans-serif}h1{font:600 14px system-ui;margin:0;padding:8px 16px;background:#eee}pre{margin:0;padding:16px 24px;white-space:pre-wrap;font:14px/1.5 system-ui,sans-serif;max-width:900px}';
  await page.goto('about:blank');
  await page.setContent(`<!doctype html><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style><h1>${esc(title)}</h1><pre>${esc(text)}</pre>`);
  await pause(page, 2);
  const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let y = 0; y < h; y += 300) { await page.evaluate((yy) => scrollTo({ top: yy, behavior: 'smooth' }), y + 300); await page.waitForTimeout(PACE * 1.2); }
  await pause(page, 2);
}
