import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';

/** L884, on the REAL built server with the image's own body limit: the browser tests' server has a different one, so they could not see that a paper
 *  over 1 MB was refused where it counts, while the app told him 5 MB is fine. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
const BUILT = fs.existsSync('build/index.js');
if (!HAVE_DB || !BUILT) console.error('TIER-1 upload-size-real SKIPPED: needs the database and `npm run build`. Not closable on a skip.');
if (process.env.CI && HAVE_DB && !BUILT) throw new Error('upload-size-real: CI must build before this suite');
const LIMIT = /\bBODY_SIZE_LIMIT=(\w+)/.exec(fs.readFileSync('Dockerfile', 'utf8'))![1], MB = 1024 * 1024;

describe.skipIf(!HAVE_DB || !BUILT)('how much the built server takes', () => {
  let child: ChildProcess, base = '', cookie = ''; const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'papers-'));
  const send = (url: string, type: string, body: Buffer, o: { cookie?: string; chunked?: boolean } = {}) => new Promise<{ status: number; body: string }>((ok, no) => {
    const r = http.request(base + url, { method: 'POST', agent: false, headers: { 'content-type': type, origin: base, ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.chunked ? {} : { 'content-length': body.length }) } }, (a) => {
      const parts: Buffer[] = []; a.on('data', (d) => parts.push(d)); a.on('end', () => ok({ status: a.statusCode!, body: Buffer.concat(parts).toString() }));
    });
    r.on('error', no); if (o.chunked) for (let i = 0; i < body.length; i += 65536) r.write(body.subarray(i, i + 65536)); r.end(o.chunked ? undefined : body);
  });
  const paper = (bytes: number) => {
    const png = Buffer.alloc(bytes, 1); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png);
    return Buffer.concat([Buffer.from('--b\r\ncontent-disposition: form-data; name="kind"\r\n\r\ncertificate\r\n--b\r\ncontent-disposition: form-data; name="file"; filename="c.png"\r\ncontent-type: image/png\r\n\r\n'), png, Buffer.from('\r\n--b--\r\n')]);
  };
  const FORM = 'multipart/form-data; boundary=b', JSN = 'application/json';
  const words = (bytes: number) => Buffer.from(JSON.stringify({ handle: 'x'.repeat(bytes), passphrase: 'correct horse battery' }));
  beforeAll(async () => {
    const port = await new Promise<number>((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => r(p)); }); });
    base = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ['build/index.js'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ORIGIN: base, ALERT_SENDER: 'fake', BODY_SIZE_LIMIT: LIMIT, CREDENTIAL_DIR: dir }, stdio: 'ignore' });
    for (let n = 0; !(await fetch(base + '/api/health').catch(() => null)); n++) { if (n > 75) throw new Error('the built server did not start'); await new Promise((r) => setTimeout(r, 200)); }
    const r = await fetch(base + '/api/auth/signup', { method: 'POST', headers: { 'content-type': JSN, origin: base }, body: JSON.stringify({ handle: 'up_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }) });
    cookie = (r.headers.get('set-cookie') ?? '').split(';')[0];
    expect(r.status, await r.text()).toBeLessThan(300);
  }, 30_000);
  afterAll(async () => { if (child && child.exitCode === null) { child.kill('SIGKILL'); await new Promise((r) => child.once('exit', r)); } fs.rmSync(dir, { recursive: true, force: true }); });

  it('a paper of 4 MB, and one of exactly 5 MB, is attached', async () => {
    for (const size of [4 * MB, 5 * MB]) expect(await send('/api/expert/credentials', FORM, paper(size), { cookie })).toEqual({ status: 200, body: '{"ok":true,"kind":"certificate"}' });
  });
  it('a byte over 5 MB: refused, and he is told it is the size', async () => {
    const r = await send('/api/expert/credentials', FORM, paper(5 * MB + 1), { cookie }); expect([r.status, JSON.parse(r.body).reason]).toEqual([413, 'bad_size']);
  });
  it('anything else over 1 MB is refused as before, with or without its size in front, and the way to help stays on it', async () => {
    for (const chunked of [false, true]) for (const url of ['/api/auth/signin', '/api/nowhere']) {
      const r = await send(url, JSN, words(2 * MB), { chunked }); expect([url, chunked, r.status, JSON.parse(r.body)]).toEqual([url, chunked, 413, { ok: false, reason: 'too_big', helpUrl: '/help' }]);
    }
  });
  it('a small request that does not say its size still arrives whole', async () => {
    const body = Buffer.from(JSON.stringify({ handle: 'uc_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', acks: [true, true, true], consents: [true, true, false, false] }));
    const r = await send('/api/auth/signup', JSN, body, { chunked: true }); expect([r.status, JSON.parse(r.body).ok], r.body).toEqual([200, true]);
  });
  it('a stranger cannot send a big paper', async () => { expect((await send('/api/expert/credentials', FORM, paper(4 * MB))).status).toBe(401); });
});
