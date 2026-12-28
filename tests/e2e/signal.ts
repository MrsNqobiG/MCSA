import { test as base, expect, type Page } from '@playwright/test';
import net from 'node:net';
import type { AddressInfo } from 'node:net';
import { BASE } from './base';

/**
 * GC17: "no signal" that is real in every engine. The browser reaches the app through a plain TCP relay owned by the
 * test (the TLS passes through untouched), and the test cuts it: the listener closes and every open connection is
 * destroyed, so the page AND the service worker find no server. The browser tool's own offline switch is never used:
 * under it WebKit completes no navigation at all, and Firefox's worker still reaches the server, so offline tests on
 * those engines skipped or passed without checking anything.
 */
export type Signal = { url: string; cut: (page: Page) => Promise<void> };

export const test = base.extend<{ signal: Signal }>({
  signal: async ({}, use) => {
    const app = new URL(BASE);
    const open = new Set<net.Socket>();
    // noDelay (L889): passed on at once. Without it small pieces waited for the ones before, and a worker's install took four times as long
    const relay = net.createServer({ noDelay: true }, (phone) => {
      const server = net.connect({ port: Number(app.port), host: app.hostname, noDelay: true });
      for (const [a, b] of [[phone, server], [server, phone]]) {
        open.add(a);
        a.on('error', () => {}); // a cut connection is the point
        a.on('close', () => { open.delete(a); b.destroy(); });
        a.pipe(b);
      }
    });
    await new Promise<void>((r) => relay.listen(0, 'localhost', r));
    const stop = () => { if (relay.listening) relay.close(); for (const s of open) s.destroy(); };
    await use({
      url: `https://localhost:${(relay.address() as AddressInfo).port}`,
      cut: async (page) => {
        expect(new URL(page.url()).origin, 'the page must be on the relay, or cutting it proves nothing').toBe(`https://localhost:${(relay.address() as AddressInfo).port}`);
        stop();
        // proof: an address no cache holds must fail
        const reached = await page.evaluate(async () => {
          try { return (await fetch('/api/health?offline-proof=' + Date.now(), { cache: 'no-store' })).status; } catch { return null; }
        });
        if (reached !== null) throw new Error(`not offline: an uncached request still reached the server (HTTP ${reached})`);
      }
    });
    stop();
  },
  baseURL: async ({ signal }, use) => { await use(signal.url); }
});
export { expect };

/** Navigate as his browser does (from the page) and wait for a NEW document: the old one is marked, so an unchanged screen never passes. */
export async function openFresh(page: Page, url: string): Promise<void> {
  await page.evaluate((u) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = u; }, 0); }, url);
  await expect.poll(() => page.evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading').catch(() => false),
    { message: `${url}: a new page opened`, timeout: 15_000 }).toBe(true);
}
