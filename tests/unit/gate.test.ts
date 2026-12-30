import fs from 'node:fs';
import http2 from 'node:http2';
import https from 'node:https';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ensureDevCert } from '../../tools/dev-cert.mjs';
import { openGate, type Gate } from '../e2e/gate';

/** L889: every "no signal" browser test rests on this gateway. Shut, it must let nothing through; and one held request must not hold the others. */
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
let gate: Gate, app: http2.Http2SecureServer, came: string[], dropped: string[], browser: https.Agent;
const ask = (path: string, opt: https.RequestOptions = {}, body?: string) => new Promise<{ status: number; text: string; headers: Record<string, unknown> }>((ok, no) => {
  const r = https.request(gate.url + path, { agent: browser, rejectUnauthorized: false, ...opt }, (res) => {
    let text = ''; res.on('data', (d) => { text += d; }); res.on('end', () => ok({ status: res.statusCode!, text, headers: res.headers })); res.on('error', no);
  });
  r.on('error', no); r.end(body);
});

beforeEach(async () => {
  const { key, cert } = ensureDevCert();
  came = []; dropped = [];
  app = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert), allowHTTP1: true });
  app.on('sessionError', () => {});
  app.on('stream', (s, h) => {
    const path = String(h[':path']); came.push(path);
    s.on('error', () => {}); s.on('aborted', () => dropped.push(path));
    if (path === '/never') return;
    let body = ''; s.on('data', (d) => { body += d; }); s.on('end', () => {
      if (path === '/half') { s.respond({ ':status': 200 }); s.write('first half'); return; }
      s.respond({ ':status': path === '/made' ? 201 : 200, 'set-cookie': ['a=1', 'b=2'] }); s.end(JSON.stringify({ method: h[':method'], host: h[':authority'], origin: h.origin, cookie: h.cookie, body }));
    });
  });
  await new Promise<void>((ok) => app.listen(0, 'localhost', ok));
  gate = await openGate(`https://localhost:${(app.address() as AddressInfo).port}`);
  browser = new https.Agent({ keepAlive: true });
});
afterEach(async () => { browser.destroy(); await gate.close(); app.close(); });

describe('the gateway the "no signal" tests go through', () => {
  it('open: the request and the answer arrive as they were sent', async () => {
    const r = await ask('/made', { method: 'POST', headers: { origin: gate.url, cookie: 'sid=x', 'content-type': 'text/plain' } }, 'his words');
    expect(r.status).toBe(201);
    expect(JSON.parse(r.text)).toEqual({ method: 'POST', host: new URL(gate.url).host, origin: gate.url, cookie: 'sid=x', body: 'his words' });
    expect(r.headers['set-cookie']).toEqual(['a=1', 'b=2']);
  });

  it('shut: nothing gets through, not on a connection that was open before either', async () => {
    await ask('/before'); gate.cut();
    await expect(ask('/after')).rejects.toThrow();
    await expect(ask('/after', { agent: new https.Agent() })).rejects.toThrow();
    await wait(100); expect(came).toEqual(['/before']);
    gate.restore(); expect((await ask('/back')).status).toBe(200);
  });

  it('shut while a request is on its way: he gets no answer, and it is ended at the app too', async () => {
    const never = ask('/never').then(() => 'answered', () => 'lost'), half = ask('/half').then(() => 'answered', () => 'lost');
    await expect.poll(() => came.length).toBe(2);
    gate.cut();
    expect(await Promise.all([never, half])).toEqual(['lost', 'lost']);
    await expect.poll(() => [...dropped].sort()).toEqual(['/half', '/never']);
  });

  it('shut while a request is held back: it never reaches the app, not when signal is back either', async () => {
    gate.on('/held', { delay: 300 });
    const held = ask('/held').then(() => 'answered', () => 'lost');
    await expect.poll(() => gate.hits('/held')).toBe(1);
    gate.cut(); expect(await held).toBe('lost'); gate.restore();
    await wait(500); expect(came).toEqual([]);
  });

  it('one held or unanswered request does not hold the others', async () => {
    gate.on('/held', { delay: 1500 });
    let heldDone = false; const held = ask('/held').then(() => { heldDone = true; }); void ask('/never').catch(() => {});
    const from = Date.now(); for (let i = 0; i < 20; i++) expect((await ask('/quick' + i)).status).toBe(200);
    expect(heldDone).toBe(false); expect(Date.now() - from).toBeLessThan(1500);
    await held; expect(came).toContain('/held');
  });
});
