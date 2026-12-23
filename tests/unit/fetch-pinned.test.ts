import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

/** L737: a CI download may wait for a busy server, and may never let a missing or wrong file through. */
const GOOD = 'the real jar';
const SHA = createHash('sha256').update(GOOD).digest('hex');
const seen: string[] = [];
let server: http.Server, base = '', dir = '';
beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fetch-pinned-'));
  server = http.createServer((q, s) => {
    const url = q.url ?? '';
    seen.push(url);
    const busy = url.startsWith('/busy') || (url.startsWith('/later') && seen.filter((u) => u === url).length < 3);
    s.writeHead(busy ? 429 : 200);
    s.end(busy ? '' : url.startsWith('/wrong') ? 'another jar' : GOOD);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
afterAll(() => { server.close(); fs.rmSync(dir, { recursive: true }); });
const get = (name: string, ...paths: string[]) => new Promise<{ code: number | null; text: string; file: string | null }>((done) => {
  const out = path.join(dir, name);
  fs.writeFileSync(out, 'left over from before');
  const p = spawn(process.execPath, ['tools/fetch-pinned.mjs', out, SHA, ...paths.map((x) => base + x)], { env: { ...process.env, FETCH_WAITS: '0.05,0.05,0.05', NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1' } });
  let text = '';
  p.stdout.on('data', (d) => (text += d));
  p.stderr.on('data', (d) => (text += d));
  p.on('close', (code) => done({ code, text, file: fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null }));
});

describe('a pinned CI download', () => {
  it('fails, leaving no file, when every source refuses every time', async () => {
    const r = await get('a', '/busy-a', '/busy-b');
    expect(r).toMatchObject({ code: 1, file: null });
    expect(r.text).toContain('429');
    expect(seen.filter((u) => u.startsWith('/busy-')).length).toBe(8);
  });
  it('fails at once on a wrong file, leaves none, and does not ask another source', async () => {
    const r = await get('b', '/wrong', '/good-after-wrong');
    expect(r).toMatchObject({ code: 1, file: null });
    expect(r.text).toContain('WRONG FILE');
    expect(seen).not.toContain('/good-after-wrong');
  });
  it('waits for a source that is busy, then takes the right file', async () => { expect(await get('c', '/later')).toMatchObject({ code: 0, file: GOOD }); });
  it('takes the second source when the first is busy', async () => { expect(await get('d', '/busy', '/good')).toMatchObject({ code: 0, file: GOOD }); });
});
