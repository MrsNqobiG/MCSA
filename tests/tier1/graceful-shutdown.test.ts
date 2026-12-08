import { describe, it, expect } from 'vitest';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';

/**
 * L927 (backend audit gap 3): the production server stops cleanly on SIGTERM (a deploy, a scale-down): it drains HTTP,
 * closes every pool and exits at once (not after idle connections time out), logging `shutdown_complete`. Runs the real
 * build (CI builds before vitest). What happens to a tick in flight is tests/unit/background-shutdown.test.ts (L927b).
 * L928: the stop budget is checked against the deploy file's own stop window (render.yaml), not a number of our own.
 */
const BUILT = fs.existsSync('build/index.js');
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL);
if (!BUILT || !HAVE_DB) console.error('TIER-1 graceful-shutdown SKIPPED: no production build or no database. Not closable on a skip.');

/** L927b (gate): the server writes (ensureRooms) on its first request: only a CI database or one named as a test one. */
const dbName = () => { try { return new URL(process.env.PG_URL_OPERATIONAL!).pathname.slice(1); } catch { return ''; } };
const safeDb = () => process.env.CI === 'true' || /test/.test(dbName());
/** L927b (gate): a build older than the sources would test yesterday's code. */
const newest = (dir: string): number => fs.readdirSync(dir, { withFileTypes: true })
  .reduce((m, e) => Math.max(m, e.isDirectory() ? newest(`${dir}/${e.name}`) : fs.statSync(`${dir}/${e.name}`).mtimeMs), 0);

const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => resolve(p)); }); });

describe.skipIf(!BUILT || !HAVE_DB)('graceful shutdown (L927)', () => {
  it('SIGTERM on a live server: it drains, closes its pools, and exits 0 promptly, saying so', async () => {
    expect(safeDb(), `refusing to start the server against "${dbName()}": not CI and not a test database`).toBe(true);
    expect(fs.statSync('build/index.js').mtimeMs, 'the build is older than src/: run npm run build').toBeGreaterThanOrEqual(newest('src'));
    const port = await freePort();
    const child = spawn(process.execPath, ['build/index.js'], { env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ORIGIN: `http://127.0.0.1:${port}` }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    const exited = new Promise<number | null>((r) => child.on('exit', (code) => r(code)));
    for (let i = 0; i < 100 && !out.includes('Listening'); i++) await new Promise((r) => setTimeout(r, 100));
    expect(out).toContain('Listening');
    // the first request starts the background ticks and opens pools (the state a live server is in)
    expect((await fetch(`http://127.0.0.1:${port}/api/health/ready`)).status).toBe(200);
    const t0 = Date.now();
    child.kill('SIGTERM');
    const code = await Promise.race([exited, new Promise<'hung'>((r) => setTimeout(() => r('hung'), 15_000))]);
    if (code === 'hung') child.kill('SIGKILL');
    expect(code).toBe(0);
    expect(Date.now() - t0, 'exits promptly, not after idle connections time out').toBeLessThan(6_000);
    const line = out.split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).find((j) => j?.msg === 'shutdown_complete');
    expect(line, out.slice(-2000)).toBeTruthy();
    expect(line.reason).toBe('SIGTERM');
  }, 40_000);
});

/** L928: the stop window Render gives the service (docs/deploy/render-facts-2026-12-08.md): with a disk it is Render's
 * fixed default of 30 s; without one, maxShutdownDelaySeconds (default 30). Read from render.yaml, the deploy file. */
const RENDER_DEFAULT_STOP_S = 30;
/** L928d: the lines of one TOML table: '' is the top level (before the first header); a name is that [name] table up to
 * the next header of any kind. Not a TOML parser (no new dependency, CLAUDE.md §12.3): multi-line arrays and strings are
 * not supported, so it refuses a file that has one rather than misread it (L928e). */
function tomlTable(toml: string, name: string) {
  if (/=\s*(?:\[[^\]\n]*|"""|''')\s*$/m.test(toml)) throw new Error('tomlTable: a multi-line value; read this file with a TOML parser');
  const lines = toml.split('\n');
  let cur = '';
  return lines.filter((l) => {
    const h = /^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*(?:#.*)?$/.exec(l);
    if (h) { cur = l.trim().startsWith('[[') ? `[[${h[1]}]]` : h[1]; return false; }
    return cur === name;
  }).join('\n');
}
function renderStopWindow(yaml: string) {
  const web = /^ {2}- type: web\n([\s\S]*?)(?=^ {2}- type:|^\S|(?![\s\S]))/m.exec(yaml)?.[1] ?? '';
  const disk = /^ {4}disk:/m.test(web);
  const set = /^ {4}maxShutdownDelaySeconds: (\d+)/m.exec(web)?.[1];
  return { found: Boolean(web), disk, set: set ? Number(set) : undefined, window: disk ? RENDER_DEFAULT_STOP_S : Number(set ?? RENDER_DEFAULT_STOP_S) };
}

describe('the stop budget fits the deploy file\'s stop window (L927, L928)', () => {
  it('L928b: fly.toml stays the deploy file of record; render.yaml is marked a proposal until the operator writes it down', () => {
    expect(fs.existsSync('render.yaml')).toBe(true);
    expect(fs.existsSync('fly.toml')).toBe(true);
    expect(fs.readFileSync('render.yaml', 'utf8')).toMatch(/PROPOSED, NOT IN FORCE \[OPEN-OPERATOR\] — STOP §12\.5/);
  });

  it('L928c: fly.toml keeps the settings the crisis path relies on (South Africa, never asleep, migrations before traffic)', () => {
    const fly = fs.readFileSync('fly.toml', 'utf8');
    // TOML: a key belongs to the table above it, so each is looked for in its own table only
    expect(tomlTable(fly, '')).toMatch(/^primary_region = "jnb"$/m); // CLAUDE.md §2 [LOCKED]: a South African region
    const http = tomlTable(fly, 'http_service');
    expect(http).toMatch(/^\s*auto_stop_machines = false\b/m);
    expect(Number(/^\s*min_machines_running = (\d+)/m.exec(http)?.[1])).toBeGreaterThanOrEqual(1);
    expect(tomlTable(fly, 'deploy')).toMatch(/^\s*release_command = "node tools\/migrate\.mjs && node tools\/provision-db\.mjs"$/m);
  });

  it('L928d: the table reader keeps a key in the table it is written under', () => {
    const t = 'app = "x"\n[deploy]\nkill_timeout = 30\n[http_service]\n  min_machines_running = 1\n[[http_service.checks]]\n  min_machines_running = 9\n';
    expect(tomlTable(t, '')).not.toMatch(/kill_timeout/); // under [deploy], Fly would not read it as the app's
    expect(tomlTable(t, 'deploy')).toMatch(/kill_timeout = 30/);
    expect(tomlTable(t, 'http_service')).toMatch(/= 1/);
    expect(tomlTable(t, 'http_service')).not.toMatch(/= 9/);
    expect(() => tomlTable('a = [\n  "[x]"\n]\n', ''), 'a multi-line array is refused, not misread').toThrow(/multi-line/);
  });

  const budget = () => {
    const drain = Number(/^ENV SHUTDOWN_TIMEOUT=(\d+)$/m.exec(fs.readFileSync('Dockerfile', 'utf8'))?.[1]);
    const bgSrc = fs.readFileSync('src/lib/server/background.ts', 'utf8');
    const tick = Number(/SHUTDOWN_TICK_WAIT_MS = ([\d_]+)/.exec(bgSrc)?.[1].replace(/_/g, ''));
    const pools = Number(/SHUTDOWN_POOL_WAIT_MS = ([\d_]+)/.exec(bgSrc)?.[1].replace(/_/g, ''));
    return { drain, tick, pools, total: drain + tick / 1000 + pools / 1000 };
  };

  it('L928c: the stop budget + a 2 s margin is under fly.toml\'s kill_timeout (Fly\'s default is 5 s; docs/deploy/fly-facts-2026-12-08.md)', () => {
    // top level only (before the first table header), an unquoted integer as Fly's docs show it
    const m = /^kill_timeout = (\d+)\s*(?:#.*)?$/m.exec(tomlTable(fs.readFileSync('fly.toml', 'utf8'), ''));
    expect(m, 'fly.toml sets kill_timeout at the top level (without it Fly forces the stop after 5 s)').not.toBeNull();
    const kill = Number(m![1]);
    expect(kill, "Fly's maximum is 300 s").toBeLessThanOrEqual(300);
    const b = budget();
    expect(b.drain).toBeGreaterThan(0);
    expect(b.total + 2).toBeLessThan(kill);
  });

  it('SHUTDOWN_TIMEOUT + the tick wait + the pool wait + a 2 s margin is under the window the proposed render.yaml gets from Render', () => {
    const { drain, tick, pools } = budget();
    expect(pools, 'L927c: closing the pools has its own bound').toBeGreaterThan(0);
    const r = renderStopWindow(fs.readFileSync('render.yaml', 'utf8'));
    expect(r.found, 'render.yaml has a web service').toBe(true);
    expect(drain, 'the Dockerfile sets SHUTDOWN_TIMEOUT (adapter-node defaults to 30 s)').toBeGreaterThan(0);
    expect(r.disk && r.set !== undefined, 'with a disk Render ignores maxShutdownDelaySeconds: do not pretend it is set').toBe(false);
    expect(drain + tick / 1000 + pools / 1000 + 2).toBeLessThan(r.window);
  });

  it('the window is read the way Render applies it (the parser itself)', () => {
    const svc = (extra: string) => `services:\n  - type: web\n    name: x\n${extra}databases:\n  - name: d\n`;
    expect(renderStopWindow(svc('    disk:\n      name: d\n')).window).toBe(30);
    expect(renderStopWindow(svc('    maxShutdownDelaySeconds: 12\n')).window).toBe(12);
    expect(renderStopWindow(svc('')).window).toBe(30);
    expect(renderStopWindow(svc('    disk:\n      name: d\n    maxShutdownDelaySeconds: 120\n'))).toMatchObject({ disk: true, set: 120, window: 30 });
  });
});
