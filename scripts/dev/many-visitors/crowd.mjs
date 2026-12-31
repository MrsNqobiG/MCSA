// The visitors. node crowd.mjs <again|once|newcomers> <how many> <seconds> <file for the figures> [the app's files, for once]
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
const target = new URL(process.env.TARGET ?? 'http://127.0.0.1:4700'), here = target.hostname === '127.0.0.1';
if (!here && process.env.OPERATOR_SAID_YES !== '1') { console.error('crowd REFUSES: only this machine, unless the operator has said yes (README.md)'); process.exit(2); }
const [mode, many, seconds, out, ...files] = process.argv.slice(2), n = Number(many), T = Number(seconds) * 1000, patience = Number(process.env.PATIENCE || 12_000);
const now = () => performance.timeOrigin + performance.now(), wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
const some = (k) => 1 + Math.floor(Math.random() * k), ip = () => (here ? `127.${some(250)}.${some(250)}.${some(250)}` : undefined); // on this machine each man has his own address
const late = [], rec = [];
let last = now();
setInterval(() => { const t = now(); late.push(Math.round(t - last - 10)); last = t; }, 10).unref();

/** One request: due, conn(ected), first (byte), end, and what came of it. */
function ask(kind, path, { due = now(), agent = false, from = ip(), body } = {}) {
  return new Promise((done) => {
    const r = { kind, due, from }; rec.push(r);
    const end = (what) => { if (r.end) return; clearTimeout(leaves); r.end = now(); r.what = what; done(r); };
    const headers = { host: here ? `localhost:${target.port}` : target.host, accept: 'text/html,*/*' };
    if (body) Object.assign(headers, { 'content-type': 'application/json', origin: `${target.protocol}//${headers.host}`, 'content-length': Buffer.byteLength(body) });
    const q = (target.protocol === 'https:' ? https : http).request({ hostname: target.hostname, port: target.port, path, method: body ? 'POST' : 'GET', agent, localAddress: from, headers }, (a) => {
      r.first = now(); let text = '';
      a.on('data', (d) => { if (a.statusCode === 503) text += d; });
      a.on('end', () => end(a.statusCode === 503 && /Busy right now|"busy"/.test(text) ? 'busy' : String(a.statusCode)));
      a.on('error', (e) => end(e.code));
    });
    const leaves = setTimeout(() => { end('gave up'); q.destroy(); }, patience);
    q.on('socket', (s) => { if (!s.connecting) r.conn = now(); else s.once('connect', () => { r.conn = now(); r.port = s.localPort; }); });
    q.on('error', (e) => end(e.code));
    q.end(body);
  });
}

const t0 = now() + 500, jobs = [];
const at = (ms, job) => jobs.push((async () => { await wait(t0 + ms - now()); await job(t0 + ms); })());
if (mode === 'newcomers') { // on a timetable, whether or not the ones before were answered
  for (let t = 0; t < T; t += 250) at(t + 30, (due) => ask('help', '/help', { due }));
  for (let t = 0; t < T; t += 500) at(t + 100, (due) => ask('not_safe', '/api/crisis/tickets', { due, body: JSON.stringify({ source: 'help', hint: 'not_safe', clientRef: randomUUID() }) }));
} else if (mode === 'again') {
  for (let i = 0; i < n; i++) at(Math.random() * 500, async () => { while (now() < t0 + T) await ask('home', '/'); });
} else for (let i = 0; i < n; i++) at(Math.random() * 2000, async (due) => {
  const agent = new (target.protocol === 'https:' ? https : http).Agent({ keepAlive: true, maxSockets: 6 }), from = ip();
  if ((await ask('home', '/', { due, agent, from })).what === '200') await Promise.all(files.map((f) => ask('file', f, { agent, from })));
  agent.destroy();
});
await Promise.all(jobs);
const used = process.cpuUsage();
fs.writeFileSync(out, JSON.stringify({ rec, late: Math.max(...late), busy: Math.round((used.user + used.system) / 10 / (now() - t0)) }));
process.exit();
