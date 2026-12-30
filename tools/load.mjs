#!/usr/bin/env node
/**
 * load.mjs — LD1–LD3 (resilience addendum v1.1). Operator decision 23 Sep: a zero-dependency
 * load generator (Node worker_threads + fetch), because CI is the only place with a database and
 * nothing new may be installed without a stop.
 *
 * Starts the PRODUCTION build (build/index.js) on its own port against the DISPOSABLE database in
 * PG_URL_* (name must hold one of these as a word of its own: fault/disposable/test), runs seeded synthetic scenarios with closed-loop
 * virtual users, and writes docs/demo/load-report.md: p50/p95 latency, error rate, requests, and the
 * audit_write_failed / audit_queue counts the monitor saw — every figure labelled CI HARDWARE.
 * It never tunes anything; it reports where things broke.
 *
 *   node tools/load.mjs            (needs build/ from `npm run build`; ~3 minutes)
 */
import { isDisposable, notDisposable } from './disposable-database.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import pg from 'pg';

// ---------- worker: one virtual user, closed loop ----------
if (!isMainThread) {
  const { base, seconds, plan, cookie } = workerData;
  const lat = [], errs = { total: 0, by: {} }; let shed = 0, limited = 0; const man = { requests: 0, ok: 0 };
  const end = Date.now() + seconds * 1000;
  let i = 0;
  while (Date.now() < end) {
    const step = plan[i++ % plan.length];
    const t0 = process.hrtime.bigint();
    try {
      const res = await fetch(base + step.path, { method: step.method ?? 'GET', headers: { 'content-type': 'application/json', origin: base, ...(cookie ? { cookie } : {}) }, body: step.body ? JSON.stringify(step.body).replace(/\{rnd\}/g, () => Math.random().toString(36).slice(2)) : undefined, signal: AbortSignal.timeout(20000) });
      await res.arrayBuffer();
      if (step.manPath) { man.requests++; if (res.status === 200) man.ok++; }
      if (res.status === 503 && step.shedOk) { shed++; }
      else if (res.status === 429 && step.limitOk) { limited++; }
      else if (res.status >= 500 || res.status === 0) { errs.total++; errs.by[res.status] = (errs.by[res.status] ?? 0) + 1; }
      else if (step.expect && res.status !== step.expect) { errs.total++; errs.by[res.status] = (errs.by[res.status] ?? 0) + 1; }
    } catch (e) { errs.total++; errs.by[e.name ?? 'fetch'] = (errs.by[e.name ?? 'fetch'] ?? 0) + 1; if (step.manPath) man.requests++; }
    lat.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  parentPort.postMessage({ lat, errs, shed, limited, man });
} else {
  const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
  for (const n of ['OWNER', 'OPERATIONAL', 'CLINICAL', 'AUDIT', 'MONITOR']) if (!process.env['PG_URL_' + n]) { console.error(`load: PG_URL_${n} not set`); process.exit(2); }
  if (!isDisposable(process.env.PG_URL_OWNER) || notDisposable(process.env).length) { console.error('load REFUSES: database name must hold one of these as a word of its own: fault/disposable/test'); process.exit(2); }
  if (!fs.existsSync(path.join(ROOT, 'build', 'index.js'))) { console.error('load: no production build (npm run build)'); process.exit(2); }
  const PORT = 4176, base = `http://localhost:${PORT}`;
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
  const mon = new pg.Client({ connectionString: process.env.PG_URL_MONITOR }); await mon.connect();

  // ---------- the server under test: the production build, this database, the monitor ticking every 5 s ----------
  const server = spawn(process.execPath, [path.join(ROOT, 'build', 'index.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ORIGIN: base, NODE_ENV: 'production', AUDIT_QUEUE_PATH: path.join(ROOT, 'data', 'load-audit-queue.jsonl') }, stdio: ['ignore', 'pipe', 'pipe'] });
  let serverLog = '';
  server.stdout.on('data', (d) => { serverLog += d; }); server.stderr.on('data', (d) => { serverLog += d; });
  const up = async () => { for (let i = 0; i < 60; i++) { try { const r = await fetch(base + '/api/health'); if (r.ok) return true; } catch {} await new Promise((r) => setTimeout(r, 500)); } return false; };
  if (!(await up())) { console.error('load: server did not come up\n' + serverLog.slice(-2000)); process.exit(1); }

  // ---------- synthetic users for the scenarios that need a session ----------
  const users = [];
  const signup = async (i) => {
    const handle = `load_${Date.now().toString(36)}_${i}`;
    const t0 = Date.now();
    const r = await fetch(base + '/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json', origin: base, 'x-forwarded-for': `10.9.${(i >> 8) & 255}.${i & 255}` }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
    const cookie = (r.headers.get('set-cookie') ?? '').split(';')[0];
    return { status: r.status, ms: Date.now() - t0, cookie };
  };

  const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
  const lastAlertId = async () => Number((await mon.query('SELECT coalesce(max(id), 0) AS m FROM monitor.alerts')).rows[0].m);
  const stats = async (before) => {
    const alerts = (await mon.query(`SELECT detector, count(*)::int n FROM monitor.alerts WHERE id > $1 GROUP BY 1`, [before])).rows;
    return Object.fromEntries(alerts.map((r) => [r.detector, r.n]));
  };
  const scenarios = [];
  let shedBefore = null, shedAfter = null, strain = null;
  const run = async (name, users_, seconds, plan, cookies = []) => {
    const before = await lastAlertId();
    const t0 = Date.now();
    const results = await Promise.all(Array.from({ length: users_ }, (_, i) => new Promise((resolve, reject) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { base, seconds, plan, cookie: cookies[i % Math.max(cookies.length, 1)] ?? null } });
      w.on('message', resolve); w.on('error', reject);
    })));
    const lat = results.flatMap((r) => r.lat), errors = results.reduce((a, r) => a + r.errs.total, 0);
    const limited = results.reduce((a, r) => a + (r.limited ?? 0), 0);
    const shed = results.reduce((a, r) => a + (r.shed ?? 0), 0), man = results.reduce((a, r) => ({ requests: a.requests + (r.man?.requests ?? 0), ok: a.ok + (r.man?.ok ?? 0) }), { requests: 0, ok: 0 });
    const by = {}; for (const r of results) for (const [k, v] of Object.entries(r.errs.by)) by[k] = (by[k] ?? 0) + v;
    const wall = (Date.now() - t0) / 1000;
    const monitorSaw = await new Promise((r) => setTimeout(() => r(stats(before)), 6000)); // one monitor tick later
    const row = { name, users: users_, seconds, requests: lat.length, rps: +(lat.length / wall).toFixed(1), p50: Math.round(pct(lat, 0.5)), p95: Math.round(pct(lat, 0.95)), max: Math.round(pct(lat, 1)), errors, by, monitorSaw, shed, man, limited };
    if (limited) console.log(`load:   ${name}: ${limited} requests refused 429 by the per-account write limit (by design; not counted as errors)`);
    scenarios.push(row);
    if (shed || man.requests) console.log(`load:   ${name}: shed ${shed}; man's path ${man.ok} of ${man.requests} answered 200`);
    console.log(`load: ${name}: ${row.requests} req in ${wall.toFixed(0)} s (${row.rps} rps), p50 ${row.p50} ms, p95 ${row.p95} ms, errors ${errors}${Object.keys(by).length ? ' ' + JSON.stringify(by) : ''}, monitor: ${JSON.stringify(monitorSaw)}`);
    return row;
  };

  try {
    // Sign-up rush: argon2 is CPU-bound by design — the known ceiling. 40 sign-ups, 8 at a time.
    {
      const before = await lastAlertId(); const t0 = Date.now(); const ms = []; let errors = 0; const by = {};
      for (let b = 0; b < 5; b++) { const rs = await Promise.all(Array.from({ length: 8 }, (_, j) => signup(b * 8 + j))); for (const r of rs) { ms.push(r.ms); if (r.status === 200) users.push(r.cookie); else { errors++; by[r.status] = (by[r.status] ?? 0) + 1; } } }
      const wall = (Date.now() - t0) / 1000;
      const monitorSaw = await new Promise((r) => setTimeout(() => r(stats(before)), 6000));
      scenarios.push({ name: 'sign-up rush (argon2, 8 concurrent)', users: 8, seconds: Math.round(wall), requests: ms.length, rps: +(ms.length / wall).toFixed(1), p50: Math.round(pct(ms, 0.5)), p95: Math.round(pct(ms, 0.95)), max: Math.round(pct(ms, 1)), errors, by, monitorSaw });
      console.log(`load: sign-up rush: ${ms.length} sign-ups in ${wall.toFixed(0)} s, p50 ${Math.round(pct(ms, 0.5))} ms, p95 ${Math.round(pct(ms, 0.95))} ms, errors ${errors}`);
    }
    await run('browse (feed + room reads, signed in)', 20, 30, [{ path: '/api/feed', expect: 200 }, { path: '/api/rooms/father/posts', expect: 200 }, { path: '/', expect: 200 }], users);
    await run('Tier-1 burst (help → not_safe tickets)', 20, 30, [{ path: '/api/crisis/tickets', method: 'POST', body: { source: 'help', hint: 'not_safe' }, expect: 200 }]);
    await run('audit-heavy burst (posts + reactions, every write audited under one advisory lock)', 20, 30, [{ path: '/api/posts', method: 'POST', body: { roomId: 'father', body: 'synthetic load post {rnd}' }, expect: 200, limitOk: true }, { path: '/api/consent', method: 'POST', body: { purpose: 'app_experience', granted: true } }], users);
    await run('crisis day (help page + tickets, 4× the burst)', 40, 30, [{ path: '/help' }, { path: '/help' }, { path: '/help' }, { path: '/api/crisis/tickets', method: 'POST', body: { source: 'help', hint: 'not_safe' }, expect: 200 }]);
    // AD2 strain: the heaviest paths this build has (the server-rendered app page, the art, the feed) at
    // 60 users, with the man's path mixed in. A 503 on a sheddable step is counted as SHED, not an error;
    // a 503 on /help or the ticket API is an error — those are never shed.
    shedBefore = (await (await fetch(base + '/api/health')).json()).load;
    strain = await run('strain (AD2: 60 users on the app page + art + feed; help and tickets mixed in)', 60, 30, [
      { path: '/', expect: 200, shedOk: true }, { path: '/avatars/a1.png', expect: 200, shedOk: true }, { path: '/api/feed', expect: 200, shedOk: true },
      { path: '/help', expect: 200, manPath: true }, { path: '/api/crisis/tickets', method: 'POST', body: { source: 'help', hint: 'not_safe' }, expect: 200, manPath: true }], users);
    shedAfter = (await (await fetch(base + '/api/health')).json()).load;
  } finally {
    server.kill('SIGKILL');
  }
  // ---- AD2: what the strain scenario measured (never a claim; the unit test proves the order, load proves whether it fired) ----
  const shedCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'load-shed.v0.json'), 'utf8'));
  const shedDesc = shedCfg.tiers.map((t) => t.name + ' above ' + t.aboveLagMs + ' ms').join(', ');
  const d = (k) => (shedAfter?.shed?.[k] ?? 0) - (shedBefore?.shed?.[k] ?? 0);
  const shedTotal = d('decorative') + d('feed_reactions') + d('everything_else');
  const shedLines = !shedAfter ? '- The strain scenario did not complete; nothing is claimed.' : [
    '- The order is fixed in config/load-shed.v0.json (' + shedDesc + '); the help card, the ticket API, the service worker and health are never shed — hard-coded, proven at any lag by tests/unit/load-shed.test.ts. The trigger is the measured event-loop delay.',
    '- Event-loop lag: max **' + shedAfter.maxLagMs + ' ms** over the whole run (this scenario and the ones before it).',
    '- Requests shed during the strain scenario, by tier: decorative **' + d('decorative') + '**, feed/reactions **' + d('feed_reactions') + '**, everything else **' + d('everything_else') + '** (of ' + (strain?.requests ?? 0) + ' requests).',
    "- The man's path during the strain: **" + (strain?.man?.ok ?? 0) + ' of ' + (strain?.man?.requests ?? 0) + '** help-card and Tier-1 ticket requests answered 200.',
    shedTotal > 0
      ? "- **Shedding fired on CI hardware.** The man's-path count above is the proof that matters; the order held as the unit test requires."
      : '- **Shedding did NOT fire at this size on CI hardware** — the thresholds were never crossed. The order and the exemptions are proven by the unit test, not by load; AD2 is therefore NOT described as proven under load, and the thresholds remain unvalidated values set by the build.'
  ].join('\n');
  const failOpen = (await owner.query(`SELECT count(*)::int n FROM monitor.alerts WHERE detector IN ('audit_write_failures','audit_queue_stalled')`)).rows[0].n;
  const md = `# Load — measured on CI hardware, not production (LD3)

**One line that governs everything below: this is a shared GitHub Actions runner (2 vCPU) running the server AND the load generator AND PostgreSQL; production capacity is unknown until hosting exists (§12.2).** Numbers are lower bounds on what this build can do, never a claim. Measured by \`node tools/load.mjs\` (zero-dependency, Node \`worker_threads\` + \`fetch\`, closed-loop virtual users) on ${new Date().toISOString().slice(0, 10)} against the production build on a disposable database. Every request and user is synthetic. Nothing was tuned.

| Scenario | Virtual users | Seconds | Requests | req/s | p50 ms | p95 ms | max ms | Errors (5xx / timeout / unexpected) | Monitor alerts during it |
|---|---|---|---|---|---|---|---|---|---|
${scenarios.map((s) => `| ${s.name} | ${s.users} | ${s.seconds} | ${s.requests} | ${s.rps} | ${s.p50} | ${s.p95} | ${s.max} | ${s.errors}${Object.keys(s.by).length ? ' ' + Object.entries(s.by).map(([k, v]) => `${k}×${v}`).join(', ') : ''} | ${Object.keys(s.monitorSaw).length ? Object.entries(s.monitorSaw).map(([k, v]) => `\`${k}\` ×${v}`).join(', ') : '—'} |`).join('\n')}

- \`audit_write_failed\` / queue alerts across the whole run (LF1/AD1): **${failOpen}**.
- **Where it first degraded:** ${scenarios.filter((s) => s.errors > 0 || s.p95 > 2000).map((s) => `${s.name} (errors ${s.errors}, p95 ${s.p95} ms)`).join('; ') || 'no scenario produced an error or a p95 over 2 s at these sizes — which says the sizes were small for this hardware, not that the system is fast'}.
- The sign-up rush is the known ceiling by design: argon2id hashing is deliberately expensive.
- The audit-heavy burst is bounded by the chain's advisory lock (\`0002_audit_chain.sql\`): every audited write in the process queues behind it — the first ceiling the addendum expected, and the reason AD1 buffers instead of dropping.
- Requests refused with 429 by the per-account write limit (30 posts per 10 minutes — by design, not an error): ${scenarios.filter((s) => s.limited).map((s) => `${s.name} ${s.limited}`).join('; ') || 'none'}.
- Not measured: anything with a real network, a real phone, a real database host, or more than one server process.

## Load shedding (AD2) — what the strain scenario measured

${shedLines}
`;
  fs.mkdirSync(path.join(ROOT, 'docs', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'load-report.md'), md);
  await owner.end(); await mon.end();
  console.log('load: wrote docs/demo/load-report.md');
  process.exit(0); // L46: never rely on the event loop draining — a stray handle hung CI for hours
}
