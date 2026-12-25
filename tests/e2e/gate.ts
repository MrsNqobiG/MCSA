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

export async function openGate(): Promise<Gate> {
  const { key, cert } = ensureDevCert();
  const target = new URL(BASE);
  const answers = new Map<string, Answer>();
  const seen = new Map<string, number>();
  const sockets = new Set<Duplex>();
  let down = false;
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
      const up = https.request(
        { host: target.hostname, port: target.port, path: req.url, method: req.method, headers: req.headers, rejectUnauthorized: false }, // the throwaway test certificate
        (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); }
      );
      up.on('error', () => res.destroy());
      res.on('close', () => up.destroy());
      req.pipe(up);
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
  const cut = () => { down = true; for (const s of sockets) s.destroy(); };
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
