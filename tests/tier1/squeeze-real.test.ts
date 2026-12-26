import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import { gunzipSync } from 'node:zlib';
import { spawn, type ChildProcess } from 'node:child_process';

/** L841, on the REAL built server: `vite preview`, which the browser tests use, packs answers itself and so hid that this one did not. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
const BUILT = fs.existsSync('build/index.js');
if (!HAVE_DB || !BUILT) console.error('TIER-1 squeeze-real SKIPPED: needs the database and `npm run build`. Not closable on a skip.');
if (process.env.CI && HAVE_DB && !BUILT) throw new Error('squeeze-real: CI must build before this suite');

describe.skipIf(!HAVE_DB || !BUILT)('what the built server really sends (L841)', () => {
  let child: ChildProcess, base = '', cookie = '';
  const words = (b: Buffer) => b.toString().replace(/nonce(=|-)["']?[\w+/=]+/g, ''); // a new nonce each time
  type Got = { status: number; headers: http.IncomingHttpHeaders; body: Buffer };
  // node:http and not fetch: fetch unpacks on its own and would hide the size
  const get = (path: string, headers: Record<string, string> = {}) => new Promise<Got>((ok, no) => {
    http.get(base + path, { agent: false, headers: { 'accept-encoding': 'gzip, br', ...headers } }, (r) => {
      const parts: Buffer[] = []; r.on('data', (d) => parts.push(d)); r.on('end', () => ok({ status: r.statusCode!, headers: r.headers, body: Buffer.concat(parts) }));
    }).on('error', no);
  });
  beforeAll(async () => {
    const port = await new Promise<number>((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => r(p)); }); });
    base = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ['build/index.js'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ORIGIN: base, ALERT_SENDER: 'fake' }, stdio: 'ignore' });
    for (let n = 0; !(await get('/api/health').catch(() => null)); n++) { if (n > 75) throw new Error('the built server did not start'); await new Promise((r) => setTimeout(r, 200)); }
    const r = await fetch(base + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ handle: 'sq_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [false, false, false, false] }) });
    cookie = (r.headers.get('set-cookie') ?? '').split(';')[0];
    expect(r.status, await r.text()).toBeLessThan(300);
  }, 30_000);
  afterAll(async () => { if (child && child.exitCode === null) { child.kill('SIGKILL'); await new Promise((r) => child.once('exit', r)); } });

  for (const p of ['/?screen=home', '/signin', '/directory']) it(`${p} signed out: packed, and the same page`, async () => {
    const packed = await get(p), plain = await get(p, { 'accept-encoding': 'identity' });
    expect([packed.status, packed.headers['content-encoding'], plain.headers['content-encoding']]).toEqual([200, 'gzip', undefined]);
    expect(words(gunzipSync(packed.body))).toBe(words(plain.body));
    expect(packed.body.length).toBeLessThan(plain.body.length / 2);
    expect(packed.headers['content-security-policy']).toContain('nonce-');
  });
  it('the help page goes out plain', async () => {
    const r = await get('/help');
    expect([r.status, r.headers['content-encoding']]).toEqual([200, undefined]); expect(r.body.toString()).toContain('tel:');
  });
  it('a signed-in man: pages that hold nothing of his come packed, and are word for word what a stranger gets', async () => {
    for (const p of ['/?screen=home', '/journal']) {
      const his = await get(p, { cookie }), out = await get(p, { 'accept-encoding': 'identity' });
      expect(his.headers['content-encoding'], p).toBe('gzip'); expect(words(gunzipSync(his.body)), p).toBe(words(out.body));
    }
  });
  it('his data and the pages that load something for him go out plain, and he really is signed in', async () => {
    const me = await get('/api/me', { cookie }), goals = await get('/goals', { cookie }), plans = await get('/better-man/plans', { cookie });
    expect(me.body.toString()).toContain('sq_');
    expect([me, goals, plans].map((r) => [r.status, r.headers['content-encoding']])).toEqual([[200, undefined], [200, undefined], [200, undefined]]);
  });
});
