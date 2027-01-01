import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import net from 'node:net';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { crews as CREWS } from '../../config/crews-community.v0.json';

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

  async function man(role: 'member' | 'expert' = 'member') {
    const handle = 'gp_' + randomBytes(5).toString('hex');
    const r = await fetch(base + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
    expect(r.status, out).toBe(200);
    const id = (await owner.query(`UPDATE operational.accounts SET role = $2, expert_status = $3, mfa_totp_enc = $4 WHERE handle = $1 RETURNING id`, [handle, role, role === 'expert' ? 'verified' : 'none', role === 'expert' ? Buffer.from('x') : null])).rows[0].id as string;
    return { cookie: r.headers.get('set-cookie')!.split(';')[0], id };
  }
  /** all of these ask while the server is held; those that `leave` have closed before it looks */
  type Ask = { method?: string; path: string; body?: unknown; form?: Record<string, string>; cookie?: string; leave: boolean };
  async function held(asks: Ask[]) {
    child.kill('SIGSTOP');
    const men = asks.map((a) => {
      const body = a.form ? new URLSearchParams(a.form).toString() : a.body === undefined ? '' : JSON.stringify(a.body), s = net.connect(port, '127.0.0.1'), m = { s, got: '' };
      s.on('error', () => {}); s.on('data', (d) => { m.got += d; });
      s.write(`${a.method ?? 'GET'} ${a.path} HTTP/1.1\r\nhost: 127.0.0.1:${port}\r\norigin: ${base}\r\naccept: text/html\r\ncontent-type: application/${a.form ? 'x-www-form-urlencoded' : 'json'}\r\n${a.cookie ? `cookie: ${a.cookie}\r\n` : ''}content-length: ${Buffer.byteLength(body)}\r\nconnection: close\r\n\r\n${body}`);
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

  const count = async (sql: string, ...v: unknown[]) => (await owner.query(sql, v)).rows[0].n as number;
  /** his own help request, as triage.ts writes it, so there is a care thread; `by`: the professional who has it */
  async function request(his: string, by: string | null = null) {
    const id = (await owner.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, severity_tier, status, claimed_by, claimed_at, lease_until, timeout_at)
      VALUES ($1, 'help', 1, CASE WHEN $2::uuid IS NULL THEN 'broadcast' ELSE 'claimed' END, $2, now(), now() + interval '10 minutes', now() + interval '10 minutes') RETURNING id`, [his, by])).rows[0].id as string;
    await owner.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', '{"source":"help","tier":1,"hint":"not_safe"}')`, [id]);
    return id;
  }

  it('form pages too: his message on /care, and a professional claiming his request', async () => {
    const a = await man(), pro = await man('expert'), mine = await request(a.id), other = await request(a.id);
    await held([
      { method: 'POST', path: '/care?/send', cookie: a.cookie, form: { id: mine, ref: randomUUID(), text: 'synthetic: are you there' }, leave: true },
      { method: 'POST', path: '/expert?/claim', cookie: pro.cookie, form: { ticketId: other }, leave: true }
    ]);
    await expect.poll(async () => [
      await count('SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1 AND sender_ref = $2', mine, a.id),
      await count(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE id = $1 AND status = 'claimed' AND claimed_by = $2`, other, pro.id)
    ], { timeout: 10_000 }).toEqual([1, 1]);
  }, 40_000);

  it('he heard nothing and presses again: each is there once, because the phone sends the same reference', async () => {
    const a = await man(), b = await man(), mine = await request(a.id), ref = () => randomUUID(), words = 'synthetic ' + randomUUID();
    const post = (await owner.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id`, [b.id])).rows[0].id;
    const thread = (await owner.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) RETURNING id`, [a.id, b.id])).rows[0].id;
    const asks = (leave: boolean): Ask[] => sent.map((x) => ({ method: 'POST', cookie: a.cookie, ...x, leave }));
    const sent = [
      { path: '/api/crisis/tickets', body: { source: 'help', hint: 'not_safe', clientRef: ref() } },
      { path: '/api/checkin', body: { moodId: 'okay', clientRef: ref() } },
      { path: '/api/posts', body: { roomId: 'father', body: words, clientRef: ref() } },
      { path: '/api/posts', body: { roomId: 'father', body: words + ' reply', parentId: post, clientRef: ref() } },
      { path: `/api/dm/${thread}`, body: { body: words, clientRef: ref() } },
      { path: '/care?/send', form: { id: mine, ref: ref(), text: words } }
    ];
    const there = () => Promise.all([
      count(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE client_ref = $1`, sent[0].body!.clientRef),
      count(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, a.id),
      count(`SELECT count(*)::int n FROM operational.posts WHERE account_id = $1 AND parent_id IS NULL`, a.id),
      count(`SELECT count(*)::int n FROM operational.posts WHERE account_id = $1 AND parent_id = $2`, a.id, post),
      count(`SELECT count(*)::int n FROM operational.dm_messages WHERE thread_id = $1`, thread),
      count(`SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1`, mine)
    ]);
    await held(asks(true));
    await expect.poll(there, { timeout: 10_000 }).toEqual([1, 1, 1, 1, 1, 1]);
    const again = await held(asks(false));
    await expect.poll(() => again.map((m) => m.got.slice(9, 12)), { timeout: 10_000 }).toEqual(['200', '200', '200', '200', '200', '200']);
    expect(await there()).toEqual([1, 1, 1, 1, 1, 1]);
  }, 60_000);

  it('asked twice without a reference: a talk request, a crew, a challenge, a booking, a new Fireside are there once, and he is told the truth', async () => {
    const a = await man(), b = await man(), pro = await man('expert'), x = randomBytes(4).toString('hex'), rooms = [`ta-${x}`, `tb-${x}`];
    const handle = async (id: string) => (await owner.query('SELECT handle FROM operational.accounts WHERE id = $1', [id])).rows[0].handle as string;
    const [theirs, pros] = [await handle(b.id), await handle(pro.id)];
    for (const r of rooms) await owner.query(`INSERT INTO operational.rooms (id, name, description, minors, tier) VALUES ($1, $1, 'synthetic', false, 'open')`, [r]);
    await owner.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2)`, [rooms[0], a.id]);
    const post = (await owner.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id`, [b.id])).rows[0].id;
    await owner.query(`INSERT INTO operational.posts (account_id, room_id, parent_id, body) VALUES ($1, 'father', $2, 'synthetic'), ($1, 'father', NULL, 'synthetic')`, [a.id, post]); // they have met, and he has written enough to ask
    const asks = (leave: boolean): Ask[] => [
      { path: '/api/dm/requests', body: { handle: theirs, note: 'synthetic' } },
      { path: '/api/crews', body: { name: `Crew ${x}`, theme: CREWS.themes[0].id, language: CREWS.languages[0], time: CREWS.times[0], province: null, agreed: true } },
      { path: '/api/challenges', body: { from: rooms[0], to: rooms[1], theme: 'soccer' } },
      { path: '/api/bookings', body: { expertHandle: pros, mode: 'Call', day: 'Wed', time: '10:00' } },
      { path: '/api/firesides/requests', body: { name: `Room ${x}`, purpose: 'synthetic', language: 'English' } }
    ].map((q) => ({ method: 'POST', cookie: a.cookie, leave, ...q }));
    const there = () => Promise.all([
      count('SELECT count(*)::int n FROM operational.talk_requests WHERE from_id = $1', a.id),
      count('SELECT count(*)::int n FROM operational.crews WHERE requested_by = $1', a.id),
      count('SELECT count(*)::int n FROM operational.fireside_challenges WHERE sent_by = $1', a.id),
      count('SELECT count(*)::int n FROM operational.bookings WHERE member_account_id = $1', a.id),
      count('SELECT count(*)::int n FROM operational.fireside_requests WHERE account_id = $1', a.id)
    ]);
    await held(asks(true));
    await expect.poll(there, { timeout: 10_000 }).toEqual([1, 1, 1, 1, 1]);
    const again = await held(asks(false));
    const said = () => again.map((m) => { const j = /\{.*\}/.exec(m.got)?.[0]; return j ? (({ ok, reason }) => (ok ? 'ok' : reason))(JSON.parse(j)) : ''; });
    await expect.poll(said, { timeout: 10_000 }).toEqual(['ok', 'too_many_open', 'ok', 'ok', 'ok']);
    expect(await there()).toEqual([1, 1, 1, 1, 1]);
    expect(await count(`SELECT count(*)::int n FROM operational.notifications WHERE account_id = $1`, pro.id)).toBe(1); // the professional is told once
  }, 60_000);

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
