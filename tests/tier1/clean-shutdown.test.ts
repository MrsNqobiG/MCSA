import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import net from 'node:net';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';

/**
 * F42 (supervisor, 23 Dec) — SIGTERM on the REAL built server. Before this it never ended: its 10-second alert tick kept the
 * database pools busy for ever, so a stopped server went on sending alerts beside its replacement (GC16, GC18).
 *   - the alert being delivered is finished and recorded; no new one is started;
 *   - a push service that never answers cannot hold the exit, and that alert stays waiting for the next server;
 *   - an open live stream does not hold it either.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
const BUILT = fs.existsSync('build/index.js');
if (!HAVE_DB || !BUILT) console.error('TIER-1 clean-shutdown SKIPPED: needs the database and `npm run build`. Not closable on a skip.');
if (process.env.CI && HAVE_DB && !BUILT) throw new Error('clean-shutdown: CI must build before this suite');

describe.skipIf(!HAVE_DB || !BUILT)('SIGTERM on the built server (F42, Tier 1)', () => {
  let owner: pg.Client, cl: pg.Pool;
  let expert = '';
  let child: ChildProcess | null = null;
  beforeAll(async () => {
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    // only this file's request and this file's expert are in play; the rest is put back afterwards
    const waiting = (await cl.query(`WITH w AS (SELECT id, status FROM clinical.crisis_tickets WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback') FOR UPDATE)
      UPDATE clinical.crisis_tickets t SET status = 'closed' FROM w WHERE t.id = w.id RETURNING t.id, w.status AS was`)).rows as { id: string; was: string }[];
    const seeded = (await owner.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id as string);
    expert = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash, mfa_totp_enc) VALUES ($1, 'expert', 'verified', 'x', $2) RETURNING id`, ['sd_' + randomBytes(5).toString('hex'), randomBytes(40)])).rows[0].id;
    await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [expert]);
    return async () => {
      await owner.query(`DELETE FROM operational.on_call WHERE account_id = $1`, [expert]);
      await owner.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [seeded]);
      for (const was of ['broadcast', 'fallback']) await cl.query(`UPDATE clinical.crisis_tickets SET status = $1 WHERE id = ANY($2::uuid[])`, [was, waiting.filter((w) => w.was === was).map((w) => w.id)]);
      await owner.end(); await cl.end();
    };
  });
  afterEach(async () => {
    if (child && child.exitCode === null && child.signalCode === null) { child.kill('SIGKILL'); await new Promise((r) => child!.once('exit', r)); }
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback')`);
  });

  /** The built server, started and asked once for a page (its background work starts with the first request). */
  async function start(env: Record<string, string>) {
    const port = await new Promise<number>((r) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => r(p)); }); });
    const base = `http://127.0.0.1:${port}`;
    const p = child = spawn(process.execPath, ['build/index.js'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ORIGIN: base, ALERT_SENDER: 'fake', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout!.on('data', (d) => { out += d; }); p.stderr!.on('data', (d) => { out += d; });
    await expect.poll(async () => (await fetch(base + '/api/health', { headers: { connection: 'close' } }).catch(() => null))?.status ?? 0, { timeout: 15_000 }).toBeGreaterThan(0);
    const exited = new Promise<number | null>((r) => p.once('exit', (code) => r(code)));
    /** SIGTERM; how long it took, or 'still running' */
    const stop = async (within: number) => {
      const t0 = Date.now();
      p.kill('SIGTERM');
      const code = await Promise.race([exited, new Promise<'still running'>((r) => setTimeout(() => r('still running'), within))]);
      return { code, ms: Date.now() - t0 };
    };
    return { base, stop, out: () => out };
  }
  const waitingRequest = async () => (await cl.query(
    `INSERT INTO clinical.crisis_tickets (raised_by, source, severity_tier, status, timeout_at) VALUES (NULL, 'help', 1, 'broadcast', now() + interval '10 minutes') RETURNING id`)).rows[0].id as string;
  const alerts = async (ticket: string) => (await cl.query(`SELECT step, status, attempts FROM clinical.alert_outbox WHERE ticket_id = $1 AND recipient = $2 AND step = 'push'`, [ticket, expert])).rows;
  /** true while some server is in the middle of an alert delivery (it holds the job's lock) */
  const delivering = async () => (await owner.query(
    `SELECT count(*)::int n FROM pg_locks l JOIN pg_database d ON d.oid = l.database AND d.datname = current_database()
      WHERE l.locktype = 'advisory' AND l.granted AND l.objid = (hashtext('mcsa.job.alert-outbox')::bigint & 4294967295)::oid`)).rows[0].n > 0;

  it('with nothing to do: gone within 5 seconds, even after its background work has run', async () => {
    const s = await start({});
    await new Promise((r) => setTimeout(r, 11_000)); // one alert tick, so its database pools are open
    expect(await s.stop(5_000)).toMatchObject({ code: 0 });
  }, 40_000);

  it('an alert is being delivered: it is finished and recorded once, then the server is gone', async () => {
    const s = await start({ ALERT_FAKE_DELAY_MS: '3000' });
    const ticket = await waitingRequest();
    await expect.poll(delivering, { timeout: 15_000, interval: 50 }).toBe(true);
    const r = await s.stop(10_000);
    expect(r.code, s.out()).toBe(0);
    expect(r.ms, 'it waited for the delivery').toBeGreaterThan(1_000);
    expect(await alerts(ticket)).toEqual([{ step: 'push', status: 'sent', attempts: 1 }]);
  }, 50_000);

  it('a push service that never answers: the exit does not wait for it, and the next server sends that alert', async () => {
    const s = await start({ ALERT_FAKE_DELAY_MS: '600000' });
    const ticket = await waitingRequest();
    await expect.poll(delivering, { timeout: 15_000, interval: 50 }).toBe(true);
    const r = await s.stop(20_000);
    expect(r.code, 'a cut-off exit says so').toBe(1);
    expect(s.out()).toContain('shutdown_cut_off');
    await expect.poll(delivering, { timeout: 5_000 }).toBe(false);
    expect((await alerts(ticket)).filter((a) => a.status === 'sent')).toEqual([]);
    await start({});
    await expect.poll(async () => (await alerts(ticket)).map((a) => a.status), { timeout: 15_000 }).toEqual(['sent']);
  }, 80_000);

  it("a professional's live page is open: it is ended, and does not hold the exit", async () => {
    const session = randomBytes(32).toString('base64url');
    await owner.query(`INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, [session, expert]);
    const s = await start({});
    const res = await fetch(s.base + '/expert/stream', { headers: { cookie: `mcsa_session=${session}` } });
    expect(res.status).toBe(200);
    const reader = res.body!.getReader();
    expect(new TextDecoder().decode((await reader.read()).value)).toContain('hello');
    expect(await s.stop(5_000)).toMatchObject({ code: 0 });
  }, 40_000);
});
