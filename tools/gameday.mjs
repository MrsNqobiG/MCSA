#!/usr/bin/env node
/**
 * gameday.mjs — GD1 (resilience addendum v1.1): infrastructure faults against the PRODUCTION build.
 * For every scenario the pass condition is the man's path: the help card and the numbers stay
 * reachable, and no Tier-1 ticket is lost without a fallback firing. Runs in CI after the build,
 * on the disposable database; uses the Playwright library already installed for e2e.
 *   1. server process killed mid-session   → /help still opens from the service-worker cache
 *   2. database unreachable                → /help 200 with the numbers; the ticket API answers with the help pointer, never a hang
 *   3. audit store unreachable             → a Tier-1 ticket is still created and broadcast (fail-open + buffered)
 *   4. on-call roster emptied              → the Tier-1 ticket falls back when nobody claims
 *   5. load-shedding (server + roster down)→ the card from cache while down; the stalled ticket falls back after restart
 *   6. database STALLS (L138, A2-P1-04c)   → a socket that accepts and never answers, then one that resets at once: /help
 *      200 with the numbers, the ticket API answers within its budget with the help pointer (never a hang), the app page loads
 *   7. claimed, then silent (L139, A2-18)  → a Tier-1 claim whose lease lapses returns to the queue: lease_lapsed, fallback,
 *      a new alert round, within 80 s, on the running server
 *   8. connections dropped mid-claim (L139) → every app connection terminated (what the app sees when the database restarts;
 *      this machine cannot restart PostgreSQL itself): a new request lands, /help answers, the claim survives, and the sweep
 *      still returns it once its lease lapses
 * Writes docs/demo/gameday-report.md. Exits 1 if any man's-path condition fails.
 */
import { isDisposable, notDisposable } from './disposable-database.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import net from 'node:net';
import pg from 'pg';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
for (const n of ['OWNER', 'OPERATIONAL', 'CLINICAL', 'AUDIT', 'MONITOR']) if (!process.env['PG_URL_' + n]) { console.error(`gameday: PG_URL_${n} not set`); process.exit(2); }
if (!isDisposable(process.env.PG_URL_OWNER) || notDisposable(process.env).length) { console.error('gameday REFUSES: database name must hold one of these as a word of its own: fault/disposable/test'); process.exit(2); }
const PORT = 4177, base = `http://localhost:${PORT}`;
const DEAD = 'postgres://nobody:nobody@127.0.0.1:1/nothing';
const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await op.connect();
const cl = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }); await cl.connect();

let server = null, log = '';
async function start(envOverride = {}, readyPath = '/api/health') {
  server = spawn(process.execPath, [path.join(ROOT, 'build', 'index.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ORIGIN: base, NODE_ENV: 'production', AUDIT_QUEUE_PATH: path.join(ROOT, 'data', 'gameday-audit-queue.jsonl'), ...envOverride }, stdio: ['ignore', 'pipe', 'pipe'] });
  log = ''; server.stdout.on('data', (d) => { log += d; }); server.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 60; i++) { try { const r = await fetch(base + readyPath, { signal: AbortSignal.timeout(2000) }); if (r.ok) return; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  throw new Error('server did not come up: ' + log.slice(-1500));
}
async function stop() { if (server) { const s = server; server = null; const gone = new Promise((r) => s.once('exit', r)); s.kill('SIGKILL'); await Promise.race([gone, new Promise((r) => setTimeout(r, 5000))]); } }
/** L49: what the database and the server saw when a fallback drill fails — status, event kinds, and the server's sweep/error log lines (structured, content-free). */
async function diagnose(id) {
  const t = (await cl.query(`SELECT status, timeout_at < now() AS expired, round(extract(epoch FROM now() - timeout_at))::int AS late FROM clinical.crisis_tickets WHERE id = $1`, [id])).rows[0];
  const ev = (await cl.query(`SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY id`, [id])).rows.map((r) => r.kind).join(',');
  const backlog = (await cl.query(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE status = 'broadcast' AND timeout_at < now()`)).rows[0].n;
  const lines = log.split('\n').filter((l) => /sweep|error|fatal|timeouts/i.test(l)).slice(-6).join(' | ').slice(0, 900);
  return ` [diag: status=${t?.status} expired=${t?.expired} late=${t?.late}s events=${ev} expired-unswept=${backlog} server: ${lines || 'no sweep/error lines'}]`;
}
const numbersOn = (html) => (html.match(/href="tel:/g) ?? []).length >= 5;
const results = [];
const record = (name, pass, detail) => { results.push({ name, pass, detail }); console.log(`gameday: ${pass ? 'PASS' : 'FAIL'} — ${name} — ${detail}`); };

const browser = await chromium.launch();
try {
  // ---- 1. server killed mid-session: the card must come from the service-worker cache ----
  await start();
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.goto(base + '/');
  const swReady = await page.evaluate(async () => { try { return Boolean(await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))])); } catch { return false; } });
  await page.goto(base + '/help');
  await stop();
  let cardAfterKill = false;
  try { await page.goto(base + '/help', { timeout: 15000 }); cardAfterKill = numbersOn(await page.content()); } catch (e) { cardAfterKill = false; }
  record('server process killed mid-session', swReady && cardAfterKill, swReady ? (cardAfterKill ? 'help card served from the service-worker cache with the server dead' : 'service worker was ready but the card did NOT load with the server dead') : 'service worker never became ready (cannot cache) — counted as a failure of the man\'s path');
  await ctx.close();

  // ---- 2. database unreachable ----
  await start({ PG_URL_OPERATIONAL: DEAD, PG_URL_CLINICAL: DEAD, PG_URL_AUDIT: DEAD, PG_URL_ANALYTICS: DEAD, PG_URL_MONITOR: DEAD });
  const help = await fetch(base + '/help', { signal: AbortSignal.timeout(10000) });
  const helpOk = help.status === 200 && numbersOn(await help.text());
  const t0 = Date.now();
  let ticketAnswered = false, ticketBody = '';
  try { const r = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) }); ticketBody = await r.text(); ticketAnswered = /helpUrl/.test(ticketBody); } catch (e) { ticketBody = String(e.message); }
  const home = await fetch(base + '/', { signal: AbortSignal.timeout(10000) });
  record('database unreachable', helpOk && ticketAnswered && home.status === 200, `help ${help.status} ${helpOk ? 'with numbers' : 'WITHOUT numbers'}; ticket API answered in ${Date.now() - t0} ms with ${ticketAnswered ? 'the help pointer' : 'no help pointer: ' + ticketBody.slice(0, 80)}; / ${home.status}`);
  await stop();

  // ---- 3. audit store unreachable: a Tier-1 ticket is still created ----
  await start({ PG_URL_AUDIT: DEAD });
  const before = Number((await cl.query('SELECT count(*) FROM clinical.crisis_tickets')).rows[0].count);
  const r3 = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) });
  const j3 = await r3.json().catch(() => ({}));
  const after = Number((await cl.query('SELECT count(*) FROM clinical.crisis_tickets')).rows[0].count);
  const queued = fs.existsSync(path.join(ROOT, 'data', 'gameday-audit-queue.jsonl')) ? fs.readFileSync(path.join(ROOT, 'data', 'gameday-audit-queue.jsonl'), 'utf8').split('\n').filter(Boolean).length : 0;
  record('audit store unreachable', r3.status === 200 && j3.ok === true && after === before + 1, `ticket API ${r3.status}, ticket rows ${before} → ${after}, audit events buffered on disk: ${queued} (AD1)`);
  await stop();

  // ---- 4. roster emptied: the Tier-1 ticket falls back ----
  await op.query('UPDATE operational.on_call SET active = false');
  await start();
  const r4 = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) });
  const j4 = await r4.json().catch(() => ({}));
  const id4 = j4.ticketId; // L50: the drill's own ticket — never "the newest row" (fault injection writes future-dated synthetic tickets)
  await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [id4]);
  let fellBack = false;
  for (let i = 0; i < 80 && !fellBack; i++) { await new Promise((r) => setTimeout(r, 1000)); fellBack = (await cl.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'fallback'`, [id4])).rowCount > 0; }
  const diag4 = fellBack ? '' : await diagnose(id4);
  record('on-call roster emptied', r4.status === 200 && j4.tier === 1 && fellBack, `ticket ${r4.status}; fallback ${fellBack ? 'fired within 80 s of the timeout passing (sweeper every 30 s)' : 'did NOT fire within 80 s'}${diag4}`);
  await stop();

  // ---- 5. load-shedding: server AND roster down; card from cache; after restart the stalled ticket falls back ----
  await start();
  const ctx5 = await browser.newContext(); const page5 = await ctx5.newPage();
  await page5.goto(base + '/'); await page5.evaluate(async () => { try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))]); } catch {} });
  await page5.goto(base + '/help');
  const r5 = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) });
  const id5 = (await r5.json().catch(() => ({}))).ticketId; // L50: the drill's own ticket
  await stop(); // the lights go out
  let cardDuring = false;
  try { await page5.goto(base + '/help', { timeout: 15000 }); cardDuring = numbersOn(await page5.content()); } catch { cardDuring = false; }
  await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [id5]);
  await start(); // power returns, roster still empty
  let fellBack5 = false;
  for (let i = 0; i < 80 && !fellBack5; i++) { await new Promise((r) => setTimeout(r, 1000)); fellBack5 = (await cl.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'fallback'`, [id5])).rowCount > 0; }
  const diag5 = fellBack5 ? '' : await diagnose(id5);
  record('load-shedding: server and roster down together', r5.status === 200 && cardDuring && fellBack5, `ticket ${r5.status} before the outage; card ${cardDuring ? 'served from cache during it' : 'NOT available during it'}; after restart the stalled ticket ${fellBack5 ? 'fell back' : 'did NOT fall back within 80 s'}${diag5}`);
  await ctx5.close();
  await stop();

  // ---- 6. database STALLS (L138): the TCP connection is accepted and never answered; then one that resets at once ----
  for (const mode of ['stall', 'reset']) {
    const held = [];
    const fake = net.createServer((sock) => { sock.on('error', () => {}); if (mode === 'reset') sock.destroy(); else held.push(sock); }); // the app's end resets when it is killed: never crash the drill // stall: accept, never answer
    await new Promise((r) => fake.listen(0, '127.0.0.1', r));
    const STALL = `postgres://nobody:nobody@127.0.0.1:${fake.address().port}/nothing`;
    await start({ PG_URL_OPERATIONAL: STALL, PG_URL_CLINICAL: STALL, PG_URL_AUDIT: STALL, PG_URL_ANALYTICS: STALL, PG_URL_MONITOR: STALL }, '/help');
    // health is an uptime check: it reports the stores, it must not wait on a stalled one
    const hz0 = Date.now(); const hz = await fetch(base + '/api/health', { signal: AbortSignal.timeout(5000) }).catch(() => null); const healthMs = Date.now() - hz0;
    const h0 = Date.now();
    const h6 = await fetch(base + '/help', { signal: AbortSignal.timeout(10000) }).catch(() => null);
    const help6 = h6?.status === 200 && numbersOn(await h6.text()); const helpMs = Date.now() - h0;
    const k0 = Date.now(); let ticket6 = 'no answer within 15 s';
    try {
      const r = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) });
      const j = await r.json().catch(() => ({}));
      ticket6 = j.helpUrl === '/help' ? `${r.status} with the help pointer` : `${r.status} WITHOUT the help pointer`;
    } catch {}
    const ticketMs = Date.now() - k0;
    const home6 = await fetch(base + '/', { signal: AbortSignal.timeout(15000) }).catch(() => null);
    const ok = help6 && /with the help pointer/.test(ticket6) && home6?.status === 200 && hz?.status === 200 && healthMs < 2500;
    record(`database ${mode === 'stall' ? 'stalls (accepts, never answers)' : 'resets every connection'}`, ok, `help ${h6?.status ?? 'no answer'} ${help6 ? 'with numbers' : 'WITHOUT numbers'} in ${helpMs} ms; ticket API ${ticket6} in ${ticketMs} ms; app page ${home6?.status ?? 'no answer'}; health ${hz?.status ?? 'no answer'} in ${healthMs} ms`);
    await stop();
    for (const s of held) s.destroy();
    await new Promise((r) => fake.close(r));
  }

  // ---- 7. claimed, then silent (L139): the claim lease lapses; the running server returns the ticket ----
  const expert7 = (await op.query(`SELECT id FROM operational.accounts WHERE role = 'expert' AND expert_status = 'verified' ORDER BY handle LIMIT 1`)).rows[0]?.id;
  await start();
  const r7 = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) });
  const id7 = (await r7.json().catch(() => ({}))).ticketId;
  // claimed exactly as claimTicket does, then left silent past its lease
  await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, claimed_at = now() - interval '20 minutes', lease_until = now() - interval '1 second' WHERE id = $1`, [id7, expert7]);
  const round7 = (await cl.query(`SELECT alert_round FROM clinical.crisis_tickets WHERE id = $1`, [id7])).rows[0]?.alert_round;
  let back7 = false;
  for (let i = 0; i < 80 && !back7; i++) { await new Promise((r) => setTimeout(r, 1000)); back7 = (await cl.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'lease_lapsed'`, [id7])).rowCount > 0; }
  const after7 = (await cl.query(`SELECT status, claimed_by, alert_round FROM clinical.crisis_tickets WHERE id = $1`, [id7])).rows[0];
  record('claimed, then silent', r7.status === 200 && Boolean(expert7) && back7 && after7?.status === 'fallback' && after7?.claimed_by === null && after7?.alert_round === round7 + 1,
    `ticket ${r7.status}; claimed by a demo expert, lease lapsed; ${back7 ? 'returned to the queue (lease_lapsed, fallback, a new alert round)' : 'NOT returned within 80 s'}${back7 ? '' : await diagnose(id7)}`);
  await stop();

  // ---- 8. connections dropped mid-claim (L139): what the app sees when the database restarts ----
  await start();
  const r8 = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) });
  const id8 = (await r8.json().catch(() => ({}))).ticketId;
  await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, claimed_at = now(), lease_until = now() + interval '10 minutes' WHERE id = $1`, [id8, expert7]);
  const mine = [];
  for (const c of [owner, op, cl]) mine.push((await c.query('SELECT pg_backend_pid() AS pid')).rows[0].pid);
  const killed = (await owner.query(`SELECT count(*)::int AS n FROM (SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = current_database() AND pid <> ALL($1::int[]) AND backend_type = 'client backend') k`, [mine])).rows[0].n;
  const k0 = Date.now();
  const r8b = await fetch(base + '/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }), signal: AbortSignal.timeout(15000) }).catch(() => null);
  const j8b = r8b ? await r8b.json().catch(() => ({})) : {};
  const afterMs = Date.now() - k0;
  const help8 = await fetch(base + '/help', { signal: AbortSignal.timeout(10000) }).catch(() => null);
  const help8ok = help8?.status === 200 && numbersOn(await help8.text());
  const kept8 = (await cl.query(`SELECT status, claimed_by FROM clinical.crisis_tickets WHERE id = $1`, [id8])).rows[0];
  await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [id8]);
  let back8 = false;
  for (let i = 0; i < 80 && !back8; i++) { await new Promise((r) => setTimeout(r, 1000)); back8 = (await cl.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'lease_lapsed'`, [id8])).rowCount > 0; }
  record('connections dropped mid-claim (as in a database restart)', r8.status === 200 && killed > 0 && r8b?.status === 200 && j8b.ok === true && help8ok && kept8?.status === 'claimed' && kept8?.claimed_by === expert7 && back8,
    `${killed} app connection(s) terminated; the next request ${r8b?.status ?? 'got no answer'} in ${afterMs} ms; help ${help8ok ? 'with numbers' : 'WITHOUT numbers'}; the claim ${kept8?.status === 'claimed' ? 'survived' : 'was LOST'}; after its lease lapsed the sweep ${back8 ? 'returned it' : 'did NOT return it within 80 s'}${back8 ? '' : await diagnose(id8)}`);
  await stop();
} finally {
  await stop();
  await browser.close();
  await op.query('UPDATE operational.on_call SET active = true').catch(() => {});
  await owner.end(); await op.end(); await cl.end();
}

const md = `# Game day — infrastructure faults against the production build (GD1)

**CI hardware; every ticket and session synthetic; the on-call roster is the seeded demo roster.** Measured by \`node tools/gameday.mjs\` on ${new Date().toISOString().slice(0, 10)}. The pass condition for every scenario is the man's path: the help card and the numbers remain reachable, and no Tier-1 ticket is lost without a fallback firing.

| Scenario | Man's path held | What was seen |
|---|---|---|
${results.map((r) => `| ${r.name} | ${r.pass ? 'yes' : '**NO**'} | ${r.detail} |`).join('\n')}

${results.filter((r) => !r.pass).length ? `**${results.filter((r) => !r.pass).length} scenario(s) failed the man's-path condition.** Each is a blocking defect and gets a guard (RT).` : 'All five scenarios held. That is five synthetic drills on a laptop-class runner, not a resilience claim: the phone, the network and the crisis lines themselves are outside this test.'}
`;
fs.mkdirSync(path.join(ROOT, 'docs', 'demo'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'gameday-report.md'), md);
if (results.some((r) => !r.pass)) { console.error('gameday: BLOCKING — a man\'s-path condition failed'); process.exit(1); }
console.log('gameday: all scenarios held → docs/demo/gameday-report.md');
process.exit(0); // L46: never rely on the event loop draining — a stray handle hung CI for hours
