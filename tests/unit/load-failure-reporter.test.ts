import { describe, it, expect, vi, afterEach } from 'vitest';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { TestCase, TestResult } from '@playwright/test/reporter';
import Recorder, { linesAround, sentOrStuck } from '../e2e/load-failure-reporter';
import { requestLines } from '../../tools/vite/request-lines.mjs';

/** L739: when a page load fails, CI says what the server saw and what Firefox logged, and nothing private. */
const END = Date.parse('2026-12-23T01:13:40.000Z');
const dirs: string[] = [];
const temp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'load-failure-')); dirs.push(d); return d; };
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true }); });

function told(message: string, status = 'failed') {
  const d = temp();
  fs.mkdirSync(path.join(d, 'firefox'));
  fs.writeFileSync(path.join(d, 'requests.log'), '2026-12-23T01:10:00.000Z #1 GET /old arrived\n2026-12-23T01:12:41.000Z #2 GET /rooms arrived\n');
  fs.writeFileSync(path.join(d, 'firefox', 'moz-1'), '2026-12-23 01:13:39.500000 UTC - [Parent 1: Main Thread]: D/DocLoader OnStopRequest[7f] (https://localhost/?screen=private) status=2152398868 mIs\n2026-12-23 01:13:39.600000 UTC - [Parent 1: Main Thread]: D/DocLoader status=0 nothing of note\n2026-12-23 01:13:39.700000 UTC - [Parent 1: Main Thread]: D/DocLoader OnStopRequest[7f](documentchannel:https://localhost/redirected) status=2152398851 mIs\n');
  vi.stubEnv('E2E_REQUEST_LINES', path.join(d, 'requests.log'));
  vi.stubEnv('E2E_FIREFOX_LOGS', path.join(d, 'firefox'));
  const out = vi.spyOn(console, 'log').mockImplementation(() => {});
  new Recorder().onTestEnd({ titlePath: () => ['', 'firefox', 'a test'] } as unknown as TestCase, { status, startTime: new Date(END - 60_000), duration: 60_000, errors: [{ message }] } as unknown as TestResult);
  return out.mock.calls.flat().join('\n');
}

describe('a page load that failed explains itself', () => {
  it('prints what the server saw and the network code Firefox logged, only from that moment, with no query', () => {
    const t = told('Error: page.goto: <unknown error>');
    expect(t).toContain('#2 GET /rooms arrived');
    expect(t).not.toContain('/old');
    expect(t).toContain('status=0x804b0014');
    expect(t).not.toContain('nothing of note');
    expect(t).not.toContain('private');
    expect(t).not.toContain('redirected');
  });
  it('L742: speaks when a form was sent and no new page came', () => {
    expect(told('TimeoutError: page.waitForEvent: Timeout 30000ms exceeded while waiting for event "load"')).toContain('PAGE LOAD FAILED');
  });
  it('F64: names a form that was sent and a request that never finished, however many lines came after them', () => {
    const busy = Array.from({ length: 200 }, (_, i) => `2026-12-23T01:13:39.000Z #${i + 10} GET /busy arrived\n2026-12-23T01:13:39.100Z #${i + 10} GET /busy 200 after 100 ms`);
    const log = ['2026-12-23T01:13:10.000Z #2 POST /verify arrived', '2026-12-23T01:13:10.050Z #2 POST /verify 200 after 50 ms', '2026-12-23T01:13:10.100Z #3 GET /_app/34.js arrived',
      '2026-12-23T01:13:10.200Z #4 POST /api/checkin arrived', '2026-12-23T01:13:10.300Z #4 POST /api/checkin 200 after 100 ms', '2026-12-23T01:13:10.400Z #5 GET /late arrived', ...busy, '2026-12-23T01:13:41.000Z #5 GET /late 200 after 30600 ms'].join('\n');
    const got = sentOrStuck(log, END).join('\n');
    expect(got).toContain('#2 POST /verify 200 after 50 ms');
    expect(got).toContain('#3 GET /_app/34.js arrived');
    expect(got, 'still waiting when the test gave up').toContain('#5 GET /late arrived');
    expect(got).not.toMatch(/busy|checkin/);
  });
  it('F66: speaks when a page never goes quiet or never answers a check, and looks back over the whole test', () => {
    expect(told('Error: page.waitForLoadState: Test timeout of 120000ms exceeded.')).toContain('PAGE LOAD FAILED');
    expect(told('Error: page.evaluate: Test timeout of 120000ms exceeded.')).toContain('PAGE LOAD FAILED');
    const early = '2026-12-23T01:11:45.000Z #7 GET /never-answered arrived'; // 115 s before the end of a 120 s test
    expect(sentOrStuck(early, END, 120_000).join()).toContain('#7 GET /never-answered arrived');
  });
  it('L784: a request never answered is not pushed out by the forms sent after it', () => {
    const forms = Array.from({ length: 200 }, (_, i) => `2026-12-23T01:13:${String(10 + Math.floor(i / 10)).padStart(2, '0')}.000Z #${i + 10} POST /verify 200 after 5 ms`);
    const got = sentOrStuck(['2026-12-23T01:11:45.000Z #7 GET /never-answered arrived', ...forms].join('\n'), END, 120_000);
    expect(got[0]).toContain('NO ANSWER 2026-12-23T01:11:45.000Z #7 GET /never-answered');
    expect(got).toHaveLength(61);
  });
  it('says nothing for another kind of failure, or for a pass', () => {
    expect(told('Error: expect(locator).toBeVisible() failed')).toBe('');
    expect(told('page.goto: x', 'passed')).toBe('');
  });
  it('keeps lines by their own time and leaves out a line with none', () => {
    expect(linesAround('no time here\n2026-12-23T01:13:41.000Z in\n2026-12-23T01:14:41.000Z late', END)).toEqual(['2026-12-23T01:13:41.000Z in']);
  });
  it('the server writes method, path, status and time: never the query, a header, a cookie or a body', async () => {
    const file = path.join(temp(), 'requests.log');
    let use!: (q: http.IncomingMessage, s: http.ServerResponse, next: () => void) => void;
    requestLines(file).configurePreviewServer({ middlewares: { use: (fn) => { use = fn; } } });
    const server = http.createServer((q, s) => use(q, s, () => s.writeHead(201).end('reply-words')));
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    await fetch(`http://127.0.0.1:${(server.address() as { port: number }).port}/a?q=query-words`, { method: 'POST', body: 'body-words', headers: { cookie: 'c=cookie-words', authorization: 'auth-words' } }).then((r) => r.text());
    await expect.poll(() => fs.readFileSync(file, 'utf8')).toMatch(/#1 POST \/a arrived[\s\S]*#1 POST \/a 201 after \d+ ms/);
    expect(fs.readFileSync(file, 'utf8')).not.toMatch(/-words/);
    server.close();
  });
  it('L744: lines land in the order they happened, however close together', async () => {
    const file = path.join(temp(), 'requests.log');
    let use!: (q: http.IncomingMessage, s: http.ServerResponse, next: () => void) => void;
    requestLines(file).configurePreviewServer({ middlewares: { use: (fn) => { use = fn; } } });
    for (let i = 0; i < 500; i++) {
      const res = Object.assign(new EventEmitter(), { writableFinished: true, statusCode: 200 });
      use({ method: 'GET', url: '/a' } as http.IncomingMessage, res as unknown as http.ServerResponse, () => {});
      res.emit('close');
    }
    const lines = () => fs.readFileSync(file, 'utf8').trim().split('\n');
    await expect.poll(() => lines().length).toBe(1000);
    expect(lines().map((l) => l.replace(/^\S+ /, '').replace(/ after \d+ ms/, ''))).toEqual(Array.from({ length: 500 }, (_, i) => [`#${i + 1} GET /a arrived`, `#${i + 1} GET /a 200`]).flat());
  });
  it('writes nothing unless the browser tests ask for it', () => {
    let used = false;
    requestLines(undefined).configurePreviewServer({ middlewares: { use: () => { used = true; } } });
    expect(used).toBe(false);
  });
});
