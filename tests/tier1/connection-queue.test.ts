import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import { spawn, type ChildProcess } from 'node:child_process';

/**
 * L1600: more men than 511 reach the real built server in the same moment, and every one of them is let in the first time.
 * The server is held still while they knock (SIGSTOP), so the queue at its door must hold them all: nothing here depends on how
 * fast this machine is. A dropped first knock is tried again by the system after a second, so a man who was not let in at once shows.
 */
const BUILT = fs.existsSync('build/index.js');
const ALLOWED = Number(fs.existsSync('/proc/sys/net/core/somaxconn') ? fs.readFileSync('/proc/sys/net/core/somaxconn', 'utf8') : 0);
const CAN = BUILT && process.platform === 'linux' && ALLOWED >= 4096;
if (!CAN) console.error(`TIER-1 connection-queue SKIPPED: needs Linux, \`npm run build\` and net.core.somaxconn of 4096 or more (here ${ALLOWED}). Not closable on a skip.`);

describe.skipIf(!CAN)('a crowd at the door of the built server (L1600, Tier 1)', () => {
  let child: ChildProcess | null = null;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  afterEach(async () => { if (child && child.exitCode === null && child.signalCode === null) { child.kill('SIGCONT'); child.kill('SIGKILL'); await new Promise((r) => child!.once('exit', r)); } });
  async function start() {
    const port = await new Promise<number>((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => r(p)); }); });
    const p = child = spawn(process.execPath, ['build/index.js'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ORIGIN: `http://127.0.0.1:${port}`, ALERT_SENDER: 'fake' }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; p.stdout!.on('data', (d) => { out += d; }); p.stderr!.on('data', (d) => { out += d; });
    await expect.poll(async () => (await fetch(`http://127.0.0.1:${port}/help`, { headers: { connection: 'close' } }).catch(() => null))?.status ?? 0, { timeout: 15_000 }).toBe(200);
    return { p, port, out: () => out };
  }
  /** `n` men at once, each his own connection; `knocked` = when the system let him in, `status` = what he read */
  function crowd(port: number, n: number) {
    const men = Array.from({ length: n }, () => ({ knocked: NaN, status: 0 })), t0 = performance.now();
    const all = Promise.all(men.map((m) => new Promise<void>((done) => {
      const q = http.get({ host: '127.0.0.1', port, path: '/help', agent: false }, (a) => { a.resume(); a.on('end', () => { m.status = a.statusCode!; done(); }); });
      q.on('socket', (s) => s.once('connect', () => { m.knocked = performance.now() - t0; })); q.on('error', () => done());
    })));
    return { men, all, inside: () => men.filter((m) => !Number.isNaN(m.knocked)).length };
  }

  it('1,500 at once: all are let in while the app is busy, and all are answered', async () => {
    const s = await start();
    s.p.kill('SIGSTOP');
    const c = crowd(s.port, 1500);
    await wait(700); // before a dropped man's second try
    const inside = c.inside();
    s.p.kill('SIGCONT');
    await c.all;
    expect(inside, 'let in at the first knock').toBe(1500);
    expect(c.men.filter((m) => m.status === 200)).toHaveLength(1500);
    expect(s.out().split('\n').filter((l) => l.includes('"connection_queue"')).map((l) => JSON.parse(l))).toEqual([expect.objectContaining({ count: 4096, reason: `the system allows ${ALLOWED}` })]);
  }, 60_000);

  it('told to stop with a full line: it still ends by itself, well within its limit', async () => {
    const s = await start();
    s.p.kill('SIGSTOP'); const c = crowd(s.port, 1500); await wait(700);
    const t0 = performance.now(), gone = new Promise<number | null>((r) => s.p.once('exit', r));
    s.p.kill('SIGTERM'); s.p.kill('SIGCONT');
    expect(await Promise.race([gone, wait(14_000).then(() => 'still running')]), s.out()).toBe(0);
    expect(performance.now() - t0).toBeLessThan(14_000);
    await c.all;
  }, 60_000);
});
