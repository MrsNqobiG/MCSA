import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import net from 'node:net';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L1602, on the real built server. It is held still (SIGSTOP) while men send and their phones give up, then let go: what a crowd does to a slow server,
 * without depending on how fast this machine is. All they sent had arrived, so all of it must be done.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
const CAN = HAVE_DB && fs.existsSync('build/index.js') && process.platform !== 'win32';
if (!CAN) console.error('TIER-1 sent-is-finished SKIPPED: needs the database and `npm run build`. Not closable on a skip.');
if (process.env.CI && HAVE_DB && !CAN) throw new Error('sent-is-finished: CI must build before this suite');

describe.skipIf(!CAN)('what a man sent is finished (L1602, Tier 1)', () => {
  let child: ChildProcess, owner: pg.Pool, base = '', port = 0, out = '';
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  beforeAll(async () => {
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
    port = await new Promise<number>((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => r(p)); }); });
    base = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ['build/index.js'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ORIGIN: base, ALERT_SENDER: 'fake' }, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout!.on('data', (d) => { out += d; }); child.stderr!.on('data', (d) => { out += d; });
    for (let i = 0; i < 150 && (await fetch(base + '/help').catch(() => null))?.status !== 200; i++) await wait(100);
  }, 30_000);
  afterAll(async () => { if (child) { const gone = new Promise((r) => child.once('exit', r)); child.kill('SIGCONT'); child.kill('SIGKILL'); await gone; } await owner?.end(); });

  async function man() {
    const handle = 'gp_' + randomBytes(5).toString('hex');
    const r = await fetch(base + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
    expect(r.status, out).toBe(200);
    return { cookie: r.headers.get('set-cookie')!.split(';')[0], id: (await owner.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id as string };
  }
  /** all of these ask while the server is held; those that `leave` have closed before it looks */
  async function held(asks: { method?: string; path: string; body?: unknown; cookie?: string; leave: boolean }[]) {
    child.kill('SIGSTOP');
    const men = asks.map((a) => {
      const body = a.body === undefined ? '' : JSON.stringify(a.body), s = net.connect(port, '127.0.0.1'), m = { s, got: '' };
      s.on('error', () => {}); s.on('data', (d) => { m.got += d; });
      s.write(`${a.method ?? 'GET'} ${a.path} HTTP/1.1\r\nhost: 127.0.0.1:${port}\r\norigin: ${base}\r\naccept: text/html\r\ncontent-type: application/json\r\n${a.cookie ? `cookie: ${a.cookie}\r\n` : ''}content-length: ${Buffer.byteLength(body)}\r\nconnection: close\r\n\r\n${body}`);
      return m;
    });
    await wait(200);
    men.forEach((m, i) => { if (asks[i].leave) m.s.destroy(); });
    await wait(100);
    child.kill('SIGCONT');
    return men;
  }

  it('what he sent is finished though his phone has gone: "I\'m not safe" (signed in or not), a check-in, his words, a log-out', async () => {
    const a = await man(), b = await man(), ref = randomUUID(), his = randomUUID(), words = 'synthetic words ' + randomUUID();
    await held([
      { method: 'POST', path: '/api/crisis/tickets', body: { source: 'help', hint: 'not_safe', clientRef: ref }, leave: true },
      { method: 'POST', path: '/api/crisis/tickets', cookie: a.cookie, body: { source: 'help', hint: 'not_safe', clientRef: his }, leave: true },
      { method: 'POST', path: '/api/checkin', cookie: a.cookie, body: { moodId: 'okay' }, leave: true },
      { method: 'POST', path: '/api/posts', cookie: a.cookie, body: { roomId: 'father', body: words }, leave: true },
      { method: 'POST', path: '/api/auth/signout', cookie: b.cookie, body: {}, leave: true }
    ]);
    const n = async (sql: string, v: unknown) => (await owner.query(sql, [v])).rows[0].n as number;
    await expect.poll(async () => [
      await n('SELECT count(*)::int n FROM clinical.crisis_tickets WHERE client_ref = $1', ref),
      await n('SELECT count(*)::int n FROM clinical.crisis_tickets WHERE client_ref = $1', his),
      await n('SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1', a.id),
      await n('SELECT count(*)::int n FROM operational.posts WHERE body = $1', words),
      await n('SELECT count(*)::int n FROM operational.sessions WHERE account_id = $1', b.id)
    ], { timeout: 10_000 }).toEqual([1, 1, 1, 1, 0]);
  }, 40_000);

  it('a big text sent in many pieces arrives whole; one that is too big, or only half of it, is still refused', async () => {
    const a = await man(), big = ('synthetic ' + randomUUID() + ' ').repeat(100).trim();
    const post = (body: string) => fetch(base + '/api/posts', { method: 'POST', headers: { 'content-type': 'application/json', origin: base, cookie: a.cookie }, body });
    expect((await post(JSON.stringify({ roomId: 'father', body: big }))).status).toBe(200);
    expect((await owner.query('SELECT body FROM operational.posts WHERE account_id = $1', [a.id])).rows).toEqual([{ body: big }]);
    expect((await post(JSON.stringify({ roomId: 'father', body: 'x', more: 'y'.repeat(600_000) })).catch(() => ({ status: 413 }))).status).toBeGreaterThanOrEqual(400);
    const s = net.connect(port, '127.0.0.1');
    s.on('error', () => {});
    s.write(`POST /api/posts HTTP/1.1\r\nhost: 127.0.0.1:${port}\r\norigin: ${base}\r\ncontent-type: application/json\r\ncookie: ${a.cookie}\r\ncontent-length: 900\r\n\r\n{"roomId":"father","body":"half"}`);
    await wait(100); s.destroy(); await wait(300);
    expect((await owner.query('SELECT count(*)::int n FROM operational.posts WHERE account_id = $1', [a.id])).rows[0].n).toBe(1);
  }, 30_000);
});
