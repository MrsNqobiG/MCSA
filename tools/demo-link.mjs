#!/usr/bin/env node
/**
 * demo-link.mjs — L148: a password-protected link to one unchanged instance of the app, for the demo. Free Cloudflare
 * quick tunnel → this local gate (HTTP Basic, one shared password) → `node build/index.js` on 127.0.0.1. App code is
 * not touched. The gate exists because the crisis numbers are not yet checked by a person and a help request reaches
 * only demo accounts: an open link could mislead a real man (CLAUDE.md §12.4). Synthetic data only. The help card alone
 * opens without the password (operator, 9 Nov): the numbers need no account, and it can raise no ticket.
 *
 *   node tools/demo-link.mjs --env .env.demo-cloud --port 3001 --gate 3011 --name current
 *
 * Limits: the laptop must stay on; the address changes on every restart; a quick tunnel is Cloudflare's test service,
 * with no uptime promise. The password goes to a git-ignored log, never to the screen; the link is printed, and logged.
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

/** The one address open without the password: exactly the help card, read only. Everything else asks. */
const isOpen = (/** @type {string} */ method, /** @type {string} */ url) => (method === 'GET' || method === 'HEAD') && url.split('?')[0] === '/help';

/**
 * What the gate does with one request. The help card comes first, and the right password comes before the lockout, so a
 * lockout can never stand between anyone and the numbers.
 * @param {{ method: string, url: string, auth?: string, blocked: boolean }} req @param {string} password
 * @returns {'pass' | 'ask' | 'wrong' | 'limited'}
 */
export function gateDecision({ method, url, auth, blocked }, password) {
  if (isOpen(method, url) || authorised(auth, password)) return 'pass';
  // a locked-out address with no password is still ASKED: others share it (mobile carriers), and the prompt is the only way in
  if (!auth) return 'ask';
  return blocked ? 'limited' : 'wrong';
}

const page = (/** @type {string} */ line) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MCSA demo</title><p>${line}</p><p>This is a private demo on synthetic data. It is not a live service.</p><p><a href="/help">If you need help now, the numbers are here.</a></p>`;
export const REFUSED_PAGE = page('This demo needs its password.');
export const LIMITED_PAGE = page('Too many wrong tries. Wait ten minutes.');

/** The tunnel's address from one chunk of cloudflared's output, or null. Its own service address is never the answer. */
export function parseTunnelUrl(/** @type {string} */ text) {
  for (const m of String(text).matchAll(/https:\/\/([a-z0-9-]+)\.trycloudflare\.com/g)) if (m[1] !== 'api') return m[0];
  return null;
}
export const tunnelConnected = (/** @type {string} */ text) => /Registered tunnel connection/.test(String(text));

/**
 * Resolves with the tunnel's address once cloudflared has BOTH named it and registered a connection (either order,
 * across any split of its output); rejects if it exits first or takes longer than ms. READY waits on this.
 * @param {{ stdout: import('node:events').EventEmitter, stderr: import('node:events').EventEmitter, on: Function }} child
 * @param {number} [ms] @returns {Promise<string>}
 */
export function awaitTunnel(child, ms = 90_000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`cloudflared did not connect in ${ms / 1000} s. Check this laptop has internet.`)), ms);
    let seen = '';
    /** @type {string | null} */
    let found = null;
    let up = false;
    const look = (/** @type {Buffer | string} */ d) => {
      seen = (seen + String(d)).slice(-8192); // a line split across two chunks still counts
      found ??= parseTunnelUrl(seen);
      up ||= tunnelConnected(seen);
      if (found && up) { clearTimeout(t); resolve(found); }
    };
    child.stdout.on('data', look); child.stderr.on('data', look);
    child.on('error', (/** @type {Error} */ e) => { clearTimeout(t); reject(new Error(`cloudflared could not start (${e.message}). Is it installed?`)); });
    child.on('exit', (/** @type {number | null} */ c) => { clearTimeout(t); reject(new Error(`cloudflared stopped before it connected (exit ${c}). Check this laptop has internet.`)); });
  });
}

/**
 * After READY: a tunnel that dies must say so, once, unless we are the ones stopping it. A tunnel that loses its
 * connection but keeps running (no internet) says LINK DOWN too, and says when it is back.
 * @param {{ on: Function, stdout: import('node:events').EventEmitter, stderr: import('node:events').EventEmitter }} child
 * @param {() => boolean} isStopping @param {(code: number | null) => void} onDown @param {(line: string) => void} [say]
 */
export function watchLink(child, isStopping, onDown, say = (l) => console.error(l)) {
  let down = false;
  const look = (/** @type {Buffer | string} */ d) => {
    const s = String(d);
    if (/Unregistered tunnel connection|Connection terminated|failed to serve tunnel connection/.test(s) && !down && !isStopping()) { down = true; say('LINK DOWN: the tunnel lost its connection. It is retrying; wait for "LINK BACK" before anyone uses the address.'); }
    else if (tunnelConnected(s) && down) { down = false; say('LINK BACK: the tunnel is connected again, same address.'); }
  };
  child.stdout.on('data', look); child.stderr.on('data', look);
  child.on('exit', (/** @type {number | null} */ c) => { if (!isStopping()) onDown(c); });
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
export function gate(gatePort, appPort, password) {
  const limiter = failLimiter();
  const server = http.createServer((req, res) => {
    const ip = String(req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress);
    const decision = gateDecision({ method: req.method ?? '', url: req.url ?? '', auth: req.headers.authorization, blocked: limiter.blocked(ip) }, password);
    if (decision === 'limited') { res.writeHead(429, { 'content-type': 'text/html; charset=utf-8' }); res.end(LIMITED_PAGE); return; }
    if (decision !== 'pass') {
      if (decision === 'wrong') limiter.fail(ip);
      res.writeHead(401, { 'www-authenticate': 'Basic realm="MCSA demo, synthetic data", charset="UTF-8"', 'content-type': 'text/html; charset=utf-8' });
      res.end(REFUSED_PAGE);
      return;
    }
    const headers = { ...req.headers };
    delete headers.authorization; // the app never sees the gate's password
    const up = http.request({ host: '127.0.0.1', port: appPort, method: req.method, path: req.url, headers, timeout: 30_000 }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    });
    up.on('timeout', () => up.destroy(new Error('timeout'))); // an explicit timeout (CLAUDE.md §4): a hung app answers 502, not nothing
    res.on('close', () => { if (!res.writableFinished) up.destroy(); });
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
  const { ensureMen, staleBuild, waitForServer } = await import('./demo-start.mjs');
  const envPath = path.join(dir, envFile);
  if (!existsSync(envPath)) throw new Error(`${envPath} is missing`);
  const stale = staleBuild(dir, parseEnv(readFileSync(envPath, 'utf8'))); if (stale) throw new Error(stale);
  mkdirSync(LOGS, { recursive: true });
  const passFile = path.join(LOGS, 'demo-link-password.log');
  if (!existsSync(passFile)) writeFileSync(passFile, randomBytes(12).toString('base64url') + '\n');
  const password = readFileSync(passFile, 'utf8').trim();

  const g = gate(gatePort, port, password);
  await new Promise((resolve, reject) => { g.once('listening', resolve); g.once('error', (/** @type {Error} */ e) => reject(new Error(`the gate could not listen on port ${gatePort} (${e.message}). Is another link already running?`))); });
  const tunnel = spawn(CLOUDFLARED, ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${gatePort}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  children.push(tunnel);
  // READY only once the tunnel is really connected: a named address alone proves nothing (quality gate, 9 Nov)
  const url = await awaitTunnel(tunnel);
  let stopping = false;
  // a tunnel that dies later must say so: the window must never go on claiming READY
  watchLink(tunnel, () => stopping, (c) => { stopping = true; console.error(`LINK DOWN: cloudflared stopped (exit ${c}). This address no longer works. Start this command again for a new one.`); stopAll(); setTimeout(() => process.exit(1), 300); });

  writeFileSync(envPath, linkEnv(readFileSync(envPath, 'utf8'), url, port));
  const vars = parseEnv(readFileSync(envPath, 'utf8'));
  const app = spawn(process.execPath, [`--env-file=${envFile}`, 'build/index.js'], { cwd: dir, env: cleanEnv(vars), stdio: 'ignore' });
  children.push(app);
  const stop = () => { stopping = true; stopAll(); setTimeout(() => process.exit(0), 300); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  app.on('exit', (c) => { if (stopping) return; console.error(`LINK DOWN: the app stopped (exit ${c})`); stopping = true; stopAll(); setTimeout(() => process.exit(1), 300); });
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
