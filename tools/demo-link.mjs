#!/usr/bin/env node
/**
 * demo-link.mjs — L148: a password-protected link to one unchanged instance of the app, for the demo. Free Cloudflare
 * quick tunnel → this local gate (HTTP Basic, one shared password) → `node build/index.js` on 127.0.0.1. App code is
 * not touched. The gate exists because the crisis numbers are not yet checked by a person and a help request reaches
 * only demo accounts: an open link could mislead a real man (CLAUDE.md §12.4). Synthetic data only.
 *
 *   node tools/demo-link.mjs --env .env.demo-cloud --port 3001 --gate 3011 --name current
 *
 * Limits: the laptop must stay on; the address changes on every restart; a quick tunnel is Cloudflare's test service,
 * with no uptime promise; while gated, /help needs the password too, which is acceptable only because no real man is
 * meant to be here. The password and links go to git-ignored logs, never to the screen.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';

const CLOUDFLARED = 'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe';
export const LOGS = path.join('scripts', 'dev');
/** @param {string} s */
const sha = (s) => createHash('sha256').update(String(s)).digest();
/** With ADDRESS_HEADER set the app refuses a request without that header (500), so a direct local request must carry one. */
export const LOCAL_ADDRESS_HEADER = { 'cf-connecting-ip': '127.0.0.1' };
/** @type {import('node:child_process').ChildProcess[]} */
const children = [];
const stopAll = () => { for (const c of children) { try { c.kill(); } catch { /* already gone */ } } };

/** True only for a well-formed Basic header carrying exactly this password (any username). Constant-time on the password. */
/** @param {string | undefined} header @param {string} password @returns {boolean} */
export function authorised(header, password) {
  if (typeof header !== 'string' || !password) return false;
  const m = header.match(/^Basic ([A-Za-z0-9+/=]+)$/);
  if (!m) return false;
  const decoded = Buffer.from(m[1], 'base64').toString('utf8');
  const i = decoded.indexOf(':');
  if (i < 0) return false;
  return timingSafeEqual(sha(decoded.slice(i + 1)), sha(password));
}

/** The instance's env file with the settings a link needs. Every other line stays as it is. */
/** @param {string} text @param {string} origin @param {number} port */
export function linkEnv(text, origin, port) {
  const set = { ORIGIN: origin, PORT: String(port), HOST: '127.0.0.1', ADDRESS_HEADER: 'CF-Connecting-IP' };
  const lines = text.split(/\r?\n/).filter((l) => !/^(ORIGIN|PORT|HOST|ADDRESS_HEADER)=/.test(l) && l !== '');
  return [...lines, ...Object.entries(set).map(([k, v]) => `${k}=${v}`), ''].join('\n');
}

/** Failed passwords per address: 20 in 10 minutes, then refused until the window passes. */
/** @param {number} [max] @param {number} [windowMs] @param {() => number} [now] */
export function failLimiter(max = 20, windowMs = 600_000, now = Date.now) {
  /** @type {Map<string, { n: number, at: number }>} */
  const seen = new Map();
  return {
    /** @param {string} ip */
    blocked(ip) { const e = seen.get(ip); return Boolean(e && now() - e.at < windowMs && e.n >= max); },
    /** @param {string} ip */
    fail(ip) { const e = seen.get(ip); if (!e || now() - e.at >= windowMs) seen.set(ip, { n: 1, at: now() }); else e.n++; }
  };
}

/** @param {number} gatePort @param {number} appPort @param {string} password */
function gate(gatePort, appPort, password) {
  const limiter = failLimiter();
  const server = http.createServer((req, res) => {
    const ip = String(req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress);
    if (limiter.blocked(ip)) { res.writeHead(429, { 'content-type': 'text/plain' }); res.end('Too many tries. Wait ten minutes.'); return; }
    if (!authorised(req.headers.authorization, password)) {
      if (req.headers.authorization) limiter.fail(ip);
      res.writeHead(401, { 'www-authenticate': 'Basic realm="MCSA demo, synthetic data", charset="UTF-8"', 'content-type': 'text/plain' });
      res.end('This is a private demo on synthetic data. It is not a live service. If you need help now, call your local emergency number.');
      return;
    }
    const headers = { ...req.headers };
    delete headers.authorization; // the app never sees the gate's password
    const up = http.request({ host: '127.0.0.1', port: appPort, method: req.method, path: req.url, headers }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    });
    up.on('error', () => { if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' }); res.end('The demo server is not answering.'); });
    req.pipe(up);
  });
  server.listen(gatePort, '127.0.0.1');
  return server;
}

async function main() {
  /** @param {string} n @param {string} [d] */ const arg = (n, d = undefined) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
  const envFile = arg('--env'), port = Number(arg('--port')), gatePort = Number(arg('--gate')), name = arg('--name'), dir = arg('--dir', '.') ?? '.';
  if (!envFile || !port || !gatePort || !name) throw new Error('usage: --env <file> --port <n> --gate <n> --name <label> [--dir <app folder>]');
  const { cleanEnv, parseEnv, seedLogPath } = await import('./demo-db.mjs');
  const { ensureMen, waitForServer } = await import('./demo-start.mjs');
  const envPath = path.join(dir, envFile);
  if (!existsSync(envPath)) throw new Error(`${envPath} is missing`);
  mkdirSync(LOGS, { recursive: true });
  const passFile = path.join(LOGS, 'demo-link-password.log');
  if (!existsSync(passFile)) writeFileSync(passFile, randomBytes(12).toString('base64url') + '\n');
  const password = readFileSync(passFile, 'utf8').trim();

  gate(gatePort, port, password);
  const tunnel = spawn(CLOUDFLARED, ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${gatePort}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(tunnel);
  const url = await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('cloudflared gave no address in 60 s')), 60_000);
    const look = (/** @type {Buffer} */ d) => { const m = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m) { clearTimeout(t); resolve(m[0]); } };
    tunnel.stdout.on('data', look); tunnel.stderr.on('data', look);
    tunnel.on('exit', (c) => reject(new Error(`cloudflared stopped (exit ${c})`)));
  });

  writeFileSync(envPath, linkEnv(readFileSync(envPath, 'utf8'), url, port));
  const vars = parseEnv(readFileSync(envPath, 'utf8'));
  const app = spawn(process.execPath, [`--env-file=${envFile}`, 'build/index.js'], { cwd: dir, env: cleanEnv(vars), stdio: 'ignore' });
  children.push(app);
  const stop = () => { stopAll(); setTimeout(() => process.exit(0), 300); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  app.on('exit', (c) => { console.error(`the app stopped (exit ${c})`); stopAll(); setTimeout(() => process.exit(1), 300); });
  const local = `http://127.0.0.1:${port}`;
  await waitForServer(local);
  const db = new URL(vars.PG_URL_OWNER).pathname.slice(1);
  await ensureMen(url, path.resolve(seedLogPath(db)), local, LOCAL_ADDRESS_HEADER);
  appendFileSync(path.join(LOGS, 'demo-links.log'), `${name}: ${url}\n`);
  console.log(`READY ${name}: ${url}`);
  console.log(`Password: ${passFile}. Accounts: ${seedLogPath(db)}.`);
}

const isMain = process.argv[1] && path.basename(process.argv[1]) === 'demo-link.mjs';
if (isMain) await main().catch((e) => { console.error(e.message); stopAll(); setTimeout(() => process.exit(1), 300); }); // the delay lets Windows close its handles
