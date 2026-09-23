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
 * Writes docs/demo/gameday-report.md. Exits 1 if any man's-path condition fails.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import pg from 'pg';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
for (const n of ['OWNER', 'OPERATIONAL', 'CLINICAL', 'AUDIT', 'MONITOR']) if (!process.env['PG_URL_' + n]) { console.error(`gameday: PG_URL_${n} not set`); process.exit(2); }
if (!/fault|disposable|test/i.test(new URL(process.env.PG_URL_OWNER).pathname)) { console.error('gameday REFUSES: database name must contain fault/disposable/test'); process.exit(2); }
const PORT = 4177, base = `http://localhost:${PORT}`;
const DEAD = 'postgres://nobody:nobody@127.0.0.1:1/nothing';
const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
const op = new pg.Client({ connectionString: process.env.PG_URL_OPERATIONAL }); await op.connect();
const cl = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }); await cl.connect();

let server = null, log = '';
async function start(envOverride = {}) {
  server = spawn(process.execPath, [path.join(ROOT, 'build', 'index.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ORIGIN: base, NODE_ENV: 'production', AUDIT_QUEUE_PATH: path.join(ROOT, 'data', 'gameday-audit-queue.jsonl'), ...envOverride }, stdio: ['ignore', 'pipe', 'pipe'] });
  log = ''; server.stdout.on('data', (d) => { log += d; }); server.stderr.on('data', (d) => { log += d; });
  for (let i = 0; i < 60; i++) { try { const r = await fetch(base + '/api/health', { signal: AbortSignal.timeout(2000) }); if (r.ok) return; } catch {} await new Promise((r) => setTimeout(r, 500)); }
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
  record('on-call roster emptied', r4.status === 200 && j4.broadcast !== undefined && fellBack, `ticket ${r4.status}; fallback ${fellBack ? 'fired within 80 s of the timeout passing (sweeper every 30 s)' : 'did NOT fire within 80 s'}${diag4}`);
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
