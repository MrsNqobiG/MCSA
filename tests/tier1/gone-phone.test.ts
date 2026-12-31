import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import net from 'node:net';
import { spawn, type ChildProcess } from 'node:child_process';

/**
 * L1603, on the real built server. The server is held still (SIGSTOP) while phones ask and leave, then let go, so nothing here
 * depends on how fast this machine is. /help is worked out as before; only a page for a phone that has left is not. What he SENT: tests/tier1/sent-is-finished.test.ts.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
const CAN = HAVE_DB && fs.existsSync('build/index.js') && process.platform !== 'win32';
if (!CAN) console.error('TIER-1 gone-phone SKIPPED: needs the database and `npm run build`. Not closable on a skip.');
if (process.env.CI && HAVE_DB && !CAN) throw new Error('gone-phone: CI must build before this suite');

/** loaded into the server: says each address whose answer was begun */
const WATCH = `data:text/javascript,import http from 'node:http';const s=http.ServerResponse.prototype.setHeader;http.ServerResponse.prototype.setHeader=function(...a){if(!this.said){this.said=1;console.log('WORKED '+this.req.method+' '+this.req.url)}return s.apply(this,a)}`;

describe.skipIf(!CAN)('a phone that has gone (L1603, Tier 1)', () => {
  let child: ChildProcess, base = '', port = 0, out = '';
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  beforeAll(async () => {
    port = await new Promise<number>((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => r(p)); }); });
    base = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ['--import', WATCH, 'build/index.js'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ORIGIN: base, ALERT_SENDER: 'fake' }, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout!.on('data', (d) => { out += d; }); child.stderr!.on('data', (d) => { out += d; });
    for (let i = 0; i < 150 && (await fetch(base + '/help').catch(() => null))?.status !== 200; i++) await wait(100);
  }, 30_000);
  afterAll(async () => { if (child) { const gone = new Promise((r) => child.once('exit', r)); child.kill('SIGCONT'); child.kill('SIGKILL'); await gone; } });

  /** all of these ask while the server is held; those that `leave` have closed before it looks */
  async function held(asks: { path: string; leave: boolean }[]) {
    child.kill('SIGSTOP');
    const men = asks.map((a) => {
      const s = net.connect(port, '127.0.0.1'), m = { s, got: '' };
      s.on('error', () => {}); s.on('data', (d) => { m.got += d; });
      s.write(`GET ${a.path} HTTP/1.1\r\nhost: 127.0.0.1:${port}\r\naccept: text/html\r\nconnection: close\r\n\r\n`);
      return m;
    });
    await wait(200);
    men.forEach((m, i) => { if (asks[i].leave) m.s.destroy(); });
    await wait(100);
    child.kill('SIGCONT');
    return men;
  }

  it('a page for a phone that has gone is not worked out; /help is, and those who stayed all get theirs', async () => {
    const men = await held([...Array.from({ length: 20 }, (_, i) => ({ path: `/?gone=${i}`, leave: true })), ...Array.from({ length: 5 }, (_, i) => ({ path: `/help?gone=${i}`, leave: true })), ...Array.from({ length: 20 }, (_, i) => ({ path: `/?here=${i}`, leave: false }))]);
    await expect.poll(() => men.slice(25).filter((m) => m.got.startsWith('HTTP/1.1 200') && m.got.includes('</html>')).length, { timeout: 10_000 }).toBe(20);
    const worked = (what: string) => out.split('\n').filter((l) => l.startsWith('WORKED GET ' + what)).length;
    expect([worked('/?here='), worked('/help?gone='), worked('/?gone=')]).toEqual([20, 5, 0]);
  }, 30_000);
});
