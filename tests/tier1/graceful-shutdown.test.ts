import { describe, it, expect } from 'vitest';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';

/**
 * L927 (backend audit gap 3): the production server stops cleanly on SIGTERM (a deploy, a scale-down). adapter-node
 * drains HTTP; then the background ticks stop, running ones finish, every pool closes, and the process exits at once
 * (not after idle connections time out), logging `shutdown_complete`. Runs the real build (CI builds before vitest).
 */
const BUILT = fs.existsSync('build/index.js');
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL);
if (!BUILT || !HAVE_DB) console.error('TIER-1 graceful-shutdown SKIPPED: no production build or no database. Not closable on a skip.');

const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, () => { const p = (s.address() as net.AddressInfo).port; s.close(() => resolve(p)); }); });

describe.skipIf(!BUILT || !HAVE_DB)('graceful shutdown (L927)', () => {
  it('SIGTERM: in-flight background work finishes, pools close, the process exits 0 promptly and says so', async () => {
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

describe('the stop budget fits the platform grace (L927)', () => {
  it('the image drains HTTP for SHUTDOWN_TIMEOUT s plus the 8 s tick wait: under 25 s in all', () => {
    const drain = Number(/^ENV SHUTDOWN_TIMEOUT=(\d+)$/m.exec(fs.readFileSync('Dockerfile', 'utf8'))?.[1]);
    const tick = Number(/SHUTDOWN_TICK_WAIT_MS = ([\d_]+)/.exec(fs.readFileSync('src/lib/server/background.ts', 'utf8'))?.[1].replace(/_/g, ''));
    expect(drain, 'the Dockerfile sets SHUTDOWN_TIMEOUT (adapter-node defaults to 30 s)').toBeGreaterThan(0);
    expect(drain + tick / 1000).toBeLessThan(25);
  });
});
