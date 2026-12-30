import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';

describe('a phone without AbortSignal.timeout still gets its time limits', () => {
  const real = AbortSignal.timeout;
  afterEach(() => { AbortSignal.timeout = real; vi.useRealTimers(); vi.resetModules(); });
  const bring = async () => { vi.resetModules(); await import('../../src/lib/time-limit.js'); };
  it('missing: put in place, and it stops the call at the time given', async () => {
    vi.useFakeTimers(); (AbortSignal as { timeout?: unknown }).timeout = undefined; await bring();
    const s = AbortSignal.timeout(1000); vi.advanceTimersByTime(999); expect(s.aborted).toBe(false); vi.advanceTimersByTime(1); expect(s.aborted).toBe(true);
  });
  it('there already: left as it is', async () => { await bring(); expect(AbortSignal.timeout).toBe(real); });
  it('no AbortSignal at all: the app still starts', async () => { vi.stubGlobal('AbortSignal', undefined); try { await expect(bring()).resolves.toBeUndefined(); } finally { vi.unstubAllGlobals(); } });
  it('both the app and the service worker bring it in', () => { for (const f of ['src/hooks.client.ts', 'src/service-worker.ts']) expect(readFileSync(f, 'utf8')).toContain("import '$lib/time-limit.js';"); });
});
