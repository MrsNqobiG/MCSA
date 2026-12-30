// F66: the note taken when MCSA answers a page, or does not. It must never change what the page is told.
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { read, send } from '../../src/lib/recovered-client';
import { readLearned } from '../../src/lib/dead-zone';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const today = () => readLearned()!.today.map((m) => m !== 0);
describe('the dead-zone note on read() and send()', () => {
  beforeEach(() => { const kept = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) }); });
  afterEach(() => vi.unstubAllGlobals());

  it('an answer of ours is noted as an answer, whatever it says; the page gets the same result as before', async () => {
    expect(await read(async () => json(200, { ok: true, n: 1 }), '/x')).toEqual({ state: 'ok', body: { ok: true, n: 1 } });
    expect(today()).toEqual([true, false]);
    expect(await read(async () => json(401, { ok: false }), '/x')).toEqual({ state: 'signed_out' });
    expect(await send(async () => json(409, { ok: false, reason: 'already' }), 'POST', '/x', {})).toEqual({ ok: false, reason: 'already' });
    expect(today()).toEqual([true, false]);
  });
  it('no answer is noted as none, and the page is still told "error" or "offline"', async () => {
    const down = async () => { throw new TypeError('Failed to fetch'); };
    expect(await read(down, '/x')).toEqual({ state: 'error' });
    expect(today()).toEqual([false, true]);
    expect(await send(down, 'DELETE', '/x')).toEqual({ ok: false, reason: 'offline' });
  });
  it('F154: a busy or broken MCSA is not a lost signal: its own 5xx is an answer, and a gateway\'s 5xx is noted as nothing', async () => {
    expect(await read(async () => new Response('<h1>Bad gateway</h1>', { status: 502, headers: { 'content-type': 'text/html' } }), '/x')).toEqual({ state: 'error' });
    expect(await send(async () => new Response('', { status: 503 }), 'POST', '/x', {})).toEqual({ ok: false, reason: 'error' });
    expect(today()).toEqual([false, false]);
    expect(await read(async () => json(503, { ok: false, reason: 'busy' }), '/x')).toEqual({ state: 'error' });
    expect(today()).toEqual([true, false]);
  });
  it('a page that is not ours (a data-bundle wall) is not an answer from MCSA', async () => {
    expect(await send(async () => new Response('<html>Buy data</html>', { status: 200, headers: { 'content-type': 'text/html' } }), 'POST', '/x', {})).toEqual({ ok: false, reason: 'error' });
    expect(today()).toEqual([false, true]);
  });
  it('a phone that refuses storage changes nothing for the page', async () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } });
    expect(await read(async () => json(200, { ok: true }), '/x')).toEqual({ state: 'ok', body: { ok: true } });
    expect(await send(async () => { throw new Error('x'); }, 'POST', '/x', {})).toEqual({ ok: false, reason: 'offline' });
  });
});
