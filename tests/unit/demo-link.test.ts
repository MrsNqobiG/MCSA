import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { authorised, failLimiter, linkEnv, LOCAL_ADDRESS_HEADER, gate, gateDecision, parseTunnelUrl, tunnelConnected, awaitTunnel, watchLink, REFUSED_PAGE, LIMITED_PAGE } from '../../tools/demo-link.mjs';
import { ensureMen, MEN } from '../../tools/demo-start.mjs';

/** L148 — the gate in front of the demo link. It is the only thing between a stranger and an unverified help card. */
const basic = (s: string) => 'Basic ' + Buffer.from(s).toString('base64');

describe('the gate lets in only the password', () => {
  it('accepts the password with any username', () => {
    expect(authorised(basic('anyone:right-pass'), 'right-pass')).toBe(true);
    expect(authorised(basic(':right-pass'), 'right-pass')).toBe(true);
  });
  it('keeps a colon inside a password intact', () => { expect(authorised(basic('a:b:c'), 'b:c')).toBe(true); });
  for (const [why, header] of [['a wrong password', basic('a:wrong')], ['an empty password', basic('a:')], ['no colon', basic('right-pass')], ['no header', undefined], ['another scheme', 'Bearer right-pass'], ['bad base64', 'Basic !!!'], ['a prefix of it', basic('a:right')]] as const) {
    it(`refuses ${why}`, () => { expect(authorised(header, 'right-pass')).toBe(false); });
  }
  it('never opens when no password is set', () => {
    expect(authorised(basic('a:'), '')).toBe(false);
    expect(authorised(basic('a:'), undefined as unknown as string)).toBe(false);
  });
});

describe('repeated wrong passwords are refused', () => {
  it('blocks one address after the limit, leaves others alone, and clears after the window', () => {
    let t = 0;
    const l = failLimiter(3, 1000, () => t);
    l.fail('a'); l.fail('a');
    expect(l.blocked('a')).toBe(false);
    l.fail('a');
    expect(l.blocked('a')).toBe(true);
    expect(l.blocked('b')).toBe(false);
    t = 1001;
    expect(l.blocked('a')).toBe(false);
  });
});

describe('preparing the men when the app reads addresses from Cloudflare', () => {
  // the operator's first run (before L930): a request without the header answered 500. Since L930c it would share the 'unknown' bucket; the header keeps one bucket per man
  it('sends the header on direct local requests, so the sign-up and the post are answered', async () => {
    const seen: (string | undefined)[] = [];
    const server = http.createServer((req, res) => {
      seen.push(req.headers['cf-connecting-ip'] as string | undefined);
      res.writeHead(req.headers['cf-connecting-ip'] ? 200 : 500, { 'set-cookie': 's=1; Path=/' });
      res.end('{}');
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    const log = path.join(os.tmpdir(), `demo-link-men-${process.pid}.log`);
    try {
      expect(await ensureMen('https://x.trycloudflare.com', log, base, LOCAL_ADDRESS_HEADER)).toEqual([MEN.A, MEN.B]);
      expect(seen.length).toBe(3); // two sign-ups and man A's post
      expect(seen.every(Boolean)).toBe(true);
    } finally { server.close(); fs.rmSync(log, { force: true }); }
  });
});

describe('the settings a link needs', () => {
  const out = linkEnv('AGE_POLICY=18_PLUS\nORIGIN=http://localhost:3000\nPORT=3000\nHOST=0.0.0.0\n', 'https://x.trycloudflare.com', 3001);
  it('sets the public address, or every form is refused as cross-site', () => { expect(out).toContain('ORIGIN=https://x.trycloudflare.com\n'); expect(out).not.toContain('localhost:3000'); });
  it('listens on this laptop only, so nothing can reach the app without passing the gate', () => { expect(out).toContain('HOST=127.0.0.1\n'); expect(out).not.toContain('0.0.0.0'); });
  it('counts each man by his own address, not all as one', () => { expect(out).toContain('ADDRESS_HEADER=CF-Connecting-IP\n'); });
  it('keeps the other settings, once each', () => { expect(out.match(/^PORT=/gm)).toHaveLength(1); expect(out).toContain('AGE_POLICY=18_PLUS\n'); });
});

describe('what the gate lets through (operator, 9 Nov: "Yes, open /help")', () => {
  const ok = basic('demo:right-pass');
  const go = (method: string, url: string, auth?: string, blocked = false) => gateDecision({ method, url, auth, blocked }, 'right-pass');
  it('the help card opens with no password: the numbers need no account', () => {
    expect(go('GET', '/help')).toBe('pass');
    expect(go('HEAD', '/help')).toBe('pass');
    expect(go('GET', '/help?x=1')).toBe('pass');
    expect(go('GET', '/help', undefined, true)).toBe('pass'); // nor can a lockout stand in front of it
  });
  for (const url of ['/', '/signin', '/expert', '/api/health', '/api/crisis/tickets', '/help/', '/help/x', '/helpx', '/help/../api/me', '//help', '/%68elp', '/HELP']) {
    it(`${url} still needs the password`, () => { expect(go('GET', url)).toBe('ask'); });
  }
  it('only reading is open: nothing can be sent to /help without the password', () => {
    for (const m of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'TRACE', 'get']) expect(go(m, '/help'), m).toBe('ask');
  });
  it('a locked-out address with no password is still asked for it: others share mobile addresses, and the prompt is the only way in', () => {
    expect(go('GET', '/', undefined, true)).toBe('ask');
  });
  it('the right password always gets in, even from a locked-out address', () => {
    expect(go('GET', '/', ok)).toBe('pass');
    expect(go('GET', '/', ok, true)).toBe('pass');
  });
  it('a wrong password is refused, and counts; a locked-out address is told so', () => {
    expect(go('GET', '/', basic('demo:wrong'))).toBe('wrong');
    expect(go('GET', '/', basic('demo:wrong'), true)).toBe('limited');
  });
});

describe('what a refused person sees', () => {
  it('always points to the numbers', () => {
    for (const page of [REFUSED_PAGE, LIMITED_PAGE]) {
      expect(page).toContain('href="/help"');
      expect(page).toMatch(/help/i);
      expect(page).not.toMatch(/<script/i);
    }
  });
});

describe('reading the tunnel\'s address', () => {
  const banner = '2026-11-09T10:00:00Z INF |  https://ceo-labs-can-diverse.trycloudflare.com  |';
  it('takes the address from the real banner', () => { expect(parseTunnelUrl(banner)).toBe('https://ceo-labs-can-diverse.trycloudflare.com'); });
  it('never takes cloudflared\'s own service address: a failed tunnel must not say READY', () => {
    expect(parseTunnelUrl('ERR failed to request quick Tunnel: Post "https://api.trycloudflare.com/tunnel": dial tcp: i/o timeout')).toBeNull();
    expect(parseTunnelUrl('nothing here')).toBeNull();
  });
  it('knows when the tunnel is really up', () => {
    expect(tunnelConnected('INF Registered tunnel connection connIndex=0 location=jnb01')).toBe(true);
    expect(tunnelConnected(banner)).toBe(false);
    expect(tunnelConnected('INF Unregistered tunnel connection connIndex=0')).toBe(false); // printed while it shuts down
  });
  it('a chunk carrying the service address first and then the banner gives the address from the banner', () => {
    expect(parseTunnelUrl('see https://api.trycloudflare.com/tunnel then ' + banner)).toBe('https://ceo-labs-can-diverse.trycloudflare.com');
  });
});

/** A fake cloudflared: no network, just its output lines and its exit. */
function fakeTunnel() {
  const child = Object.assign(new EventEmitter(), { stdout: new PassThrough(), stderr: new PassThrough() });
  return child;
}
const tick = () => new Promise((r) => setImmediate(r));

describe('READY waits for a real connection (the tunnel half, with a fake cloudflared)', () => {
  const banner = 'INF |  https://ceo-labs-can-diverse.trycloudflare.com  |\n';
  const conn = 'INF Registered tunnel connection connIndex=0 location=jnb01\n';
  it('the address alone is not enough: still waiting', async () => {
    const c = fakeTunnel(); let done = false;
    awaitTunnel(c, 5000).then(() => { done = true; }, () => { done = true; });
    c.stderr.write(banner); await tick(); await tick();
    expect(done).toBe(false);
    c.emit('exit', 0); // tidy up
  });
  it('the address and then the connection: READY with that address', async () => {
    const c = fakeTunnel(); const p = awaitTunnel(c, 5000);
    c.stderr.write(banner); await tick(); c.stderr.write(conn);
    await expect(p).resolves.toBe('https://ceo-labs-can-diverse.trycloudflare.com');
  });
  it('either order, either stream, and a line split across two chunks', async () => {
    const c = fakeTunnel(); const p = awaitTunnel(c, 5000);
    c.stdout.write(conn); await tick(); c.stderr.write('INF |  https://ceo-labs-can-'); await tick(); c.stderr.write('diverse.trycloudflare.com  |\n');
    await expect(p).resolves.toBe('https://ceo-labs-can-diverse.trycloudflare.com');
  });
  it('cloudflared stops before it connects: no READY, an error', async () => {
    const c = fakeTunnel(); const p = awaitTunnel(c, 5000);
    c.stderr.write(banner); await tick(); c.emit('exit', 1);
    await expect(p).rejects.toThrow(/stopped before it connected/);
  });
  it('it never connects: an error after the wait, never READY', async () => {
    vi.useFakeTimers();
    try {
      const c = fakeTunnel(); const p = awaitTunnel(c, 90_000);
      const seen = expect(p).rejects.toThrow(/did not connect in 90 s/);
      vi.advanceTimersByTime(90_001);
      await seen;
    } finally { vi.useRealTimers(); }
  });
  it('after READY, the tunnel dying says LINK DOWN once; stopping it ourselves says nothing', () => {
    const c = fakeTunnel(); const down: (number | null)[] = []; let stopping = false;
    watchLink(c, () => stopping, (code) => { down.push(code); });
    c.emit('exit', 1);
    expect(down).toEqual([1]);
    const d = fakeTunnel(); const quiet: (number | null)[] = [];
    watchLink(d, () => true, (code) => { quiet.push(code); });
    d.emit('exit', 0);
    expect(quiet).toEqual([]);
    stopping = true; expect(stopping).toBe(true);
  });
  it('after READY, a lost connection with cloudflared still running says LINK DOWN, then LINK BACK when it reconnects', () => {
    const c = fakeTunnel(); const said: string[] = [];
    watchLink(c, () => false, () => {}, (l) => said.push(l));
    c.stderr.emit('data', 'INF Unregistered tunnel connection connIndex=0');
    c.stderr.emit('data', 'ERR failed to serve tunnel connection');
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^LINK DOWN/);
    c.stderr.emit('data', 'INF Registered tunnel connection connIndex=0');
    expect(said[1]).toMatch(/^LINK BACK/);
  });
  it('cloudflared missing (a spawn error, not an exit): an error, never READY', async () => {
    const c = fakeTunnel(); const p = awaitTunnel(c, 5000);
    c.emit('error', new Error('spawn cloudflared ENOENT'));
    await expect(p).rejects.toThrow(/could not start/);
  });
});

describe('the gate itself, over real HTTP', () => {
  it('only the help card and the right password reach the app, and the app never sees the password', async () => {
    const seen: { url?: string; auth?: string; method?: string }[] = [];
    const app = http.createServer((req, res) => { seen.push({ url: req.url, auth: req.headers.authorization, method: req.method }); res.end('from the app'); });
    await new Promise<void>((r) => app.listen(0, '127.0.0.1', () => r()));
    const appPort = (app.address() as { port: number }).port;
    const server = gate(0, appPort, 'right-pass');
    await new Promise<void>((r) => server.once('listening', () => r()));
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    try {
      const help = await fetch(base + '/help');
      expect(help.status).toBe(200);
      expect(await help.text()).toBe('from the app');
      const home = await fetch(base + '/');
      expect(home.status).toBe(401);
      expect(await home.text()).toContain('href="/help"');
      expect(home.headers.get('www-authenticate')).toContain('Basic');
      expect((await fetch(base + '/help', { method: 'POST' })).status).toBe(401);
      expect((await fetch(base + '/help', { method: 'HEAD' })).status).toBe(200);
      expect(seen.map((s) => s.method)).toEqual(['GET', 'HEAD']);
      seen.pop();
      expect((await fetch(base + '/api/health')).status).toBe(401);
      expect(seen.map((s) => s.url)).toEqual(['/help']); // nothing else got through
      const inside = await fetch(base + '/', { headers: { authorization: basic('demo:right-pass') } });
      expect(inside.status).toBe(200);
      expect(seen[1].url).toBe('/');
      expect(seen[1].auth).toBeUndefined();
      for (let i = 0; i < 25; i++) await fetch(base + '/'); // visits with no password are not wrong passwords
      expect((await fetch(base + '/', { headers: { authorization: basic('demo:wrong') } })).status).toBe(401);
      for (let i = 0; i < 19; i++) await fetch(base + '/', { headers: { authorization: basic('demo:wrong') } });
      const locked = await fetch(base + '/', { headers: { authorization: basic('demo:wrong') } });
      expect(locked.status).toBe(429);
      expect(await locked.text()).toContain('href="/help"');
      expect((await fetch(base + '/help')).status).toBe(200); // the lockout never stands in front of the numbers
      expect((await fetch(base + '/', { headers: { authorization: basic('demo:right-pass') } })).status).toBe(200);
    } finally { server.close(); app.close(); }
  });
});
