import http2 from 'node:http2';
import https from 'node:https';
import type { AddressInfo } from 'node:net';
import type { Duplex } from 'node:stream';
import fs from 'node:fs';
import { test as base } from '@playwright/test';
import { ensureDevCert } from '../../tools/dev-cert.mjs';
import { BASE } from './base';

/**
 * G23: a real gateway between the test browser and the app, on its own port, which a test can cut, slow down or make
 * answer like a broken proxy.
 *
 * Why: Playwright only hands a service worker's own requests to context.route in Chromium. In Firefox the worker went
 * straight past the route to the live server (CI, 21 Dec: 21 "the route fired" checks at 0 hits, and two "no signal"
 * tests shown the live page), and WebKit sees none of a controlled page's requests. Here the connection itself is cut,
 * so no engine and no worker can get round it.
 */
/** HTTP/1.1 only: what these say is about one connection, not the request */
const PER_CONNECTION = new Set(['host', 'connection', 'keep-alive', 'proxy-connection', 'transfer-encoding', 'upgrade', 'http2-settings']);
export type Answer = 'pass' | 'cut' | { status: number; body: string } | { delay: number };
export type Gate = {
  url: string;
  /** Requests that reached the gate, by path (what the browser or its worker really sent). */
  hits: (path: string) => number;
  on: (path: string, answer: Answer) => void;
  /** No signal: every open connection is dropped and every new one refused. */
  cut: () => void;
  /** Signal is back. */
  restore: () => void;
  close: () => Promise<void>;
};

export async function openGate(to = BASE): Promise<Gate> {
  const { key, cert } = ensureDevCert();
  const target = new URL(to);
  const answers = new Map<string, Answer>();
  const seen = new Map<string, number>();
  const sockets = new Set<Duplex>();
  let down = false;
  // One HTTP/2 connection to the app, as a browser's own is. Over HTTP/1.1 each small file waited about 40 ms, and a worker's install
  // (484 files) took 4.7 s where a browser needs 1.4: on a busy machine that passed the 8 s these tests wait, and they did not run.
  let session: http2.ClientHttp2Session | null = null;
  const app = () => {
    if (!session || session.closed || session.destroyed) { session = http2.connect(to, { rejectUnauthorized: false }); session.on('error', () => {}); } // the throwaway test certificate
    return session;
  };
  const server = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
    const path = new URL(req.url ?? '/', BASE).pathname;
    seen.set(path, (seen.get(path) ?? 0) + 1);
    const answer = answers.get(path) ?? 'pass';
    if (down || answer === 'cut') { req.socket.destroy(); return; }
    if (typeof answer === 'object' && 'status' in answer) {
      res.writeHead(answer.status, { 'content-type': 'text/html; charset=utf-8' }).end(answer.body);
      return;
    }
    const forward = () => {
      if (down || res.destroyed) return; // held back, and the signal went meanwhile: it never gets through, not later either
      const own = Object.fromEntries(Object.entries(req.headers).filter(([h]) => !PER_CONNECTION.has(h)));
      const up = app().request({ ...own, ':method': req.method, ':path': req.url, ':authority': req.headers.host }, { endStream: req.method === 'GET' || req.method === 'HEAD' });
      up.on('response', (h) => {
        res.writeHead(h[':status'] ?? 502, Object.fromEntries(Object.entries(h).filter(([k]) => !k.startsWith(':'))));
        up.pipe(res);
      });
      up.on('error', () => res.destroy());
      up.on('close', () => { if (!res.writableEnded) res.destroy(); }); // the app went away half-way: he sees it broken off, not waiting for ever
      res.on('close', () => up.close(http2.constants.NGHTTP2_CANCEL));
      if (!up.writableEnded) req.pipe(up);
    };
    if (typeof answer === 'object') setTimeout(forward, answer.delay);
    else forward();
  });
  server.on('connection', (s) => {
    if (down) { s.destroy(); return; }
    sockets.add(s);
    s.on('close', () => sockets.delete(s));
  });
  await new Promise<void>((ok, bad) => { server.once('error', bad); server.listen(0, target.hostname, ok); });
  const cut = () => { down = true; for (const s of sockets) s.destroy(); session?.destroy(); };
  return {
    url: `https://${target.hostname}:${(server.address() as AddressInfo).port}`,
    hits: (path) => seen.get(path) ?? 0,
    on: (path, answer) => { answers.set(path, answer); },
    cut,
    restore: () => { down = false; },
    close: () => new Promise((ok) => { cut(); server.close(() => ok()); })
  };
}

let current: Gate | null = null;
/** The gate of the test running now, or null where a spec goes straight to the app. */
export const currentGate = () => current;

/** Playwright's test, with every relative address going through the gate. */
export const test = base.extend<{ gate: Gate }>({
  gate: async ({}, use) => {
    const gate = await openGate();
    current = gate;
    await use(gate);
    current = null;
    await gate.close();
  },
  baseURL: async ({ gate }, use) => { await use(gate.url); }
});
