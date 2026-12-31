import fs from 'node:fs';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { longerQueue } from '../../tools/vite/connection-queue.mjs';
import { WAITING, sayQueue } from '../../src/lib/server/connection-queue';

/** L1600: the queue at the server's door is asked for, and a system that gives less says so in the log. The built server: tests/tier1/connection-queue.test.ts. */
describe('the queue at the door', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const said = (read: () => string) => { const out: string[] = []; for (const k of ['log', 'warn'] as const) vi.spyOn(console, k).mockImplementation((l: string) => { out.push(l); }); sayQueue(read); return out.map((l) => JSON.parse(l)); };

  it('the adapter still has the one line the build changes; if it ever goes, the build stops', () => {
    const code = longerQueue(fs.readFileSync('node_modules/@sveltejs/adapter-node/src/index.js', 'utf8'));
    expect(code).toContain('httpServer.listen({ path, host, port, backlog: WAITING }, () => { sayQueue();');
    expect(() => longerQueue('httpServer.listen(port)')).toThrow(/listen line/);
    expect(() => longerQueue(code)).toThrow(/listen line/);
  });
  it.each([['4096\n', 'info', 'the system allows 4096'], ['511', 'warn', 'the system allows only 511 (net.core.somaxconn)'], ['', 'warn', 'what the system allows could not be read']])('one line at start: allowed %j', (allowed, level, reason) => {
    expect(said(() => allowed)).toEqual([expect.objectContaining({ level, msg: 'connection_queue', count: WAITING, reason })]);
  });
  it('a system where it cannot be read still starts, and says so', () => {
    expect(said(() => { throw new Error('ENOENT'); })).toEqual([expect.objectContaining({ level: 'warn', reason: 'what the system allows could not be read' })]);
  });
});
