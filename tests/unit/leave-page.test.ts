import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// L1422: a page that sends the phone elsewhere by itself waits while he is on his way to help
let press: (e: unknown) => void, page: typeof import('../../src/lib/leave-page.js');
class El { constructor(private href: string) {} closest() { return this.href.startsWith('/help') ? this : null; } }
const at = { pathname: '/journal' };
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'performance'] }); vi.resetModules(); at.pathname = '/journal';
  vi.stubGlobal('window', {}); vi.stubGlobal('location', at); vi.stubGlobal('Element', El); vi.stubGlobal('addEventListener', (_: string, f: typeof press) => { press = f; });
  page = await import('../../src/lib/leave-page.js');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('no help pressed: it leaves at once, also after another link', () => { const go = vi.fn(); press({ target: new El('/journal') }); page.leavePage(go); expect(go).toHaveBeenCalledTimes(1); });
it('help pressed: it waits, and leaves once if help never opens', () => {
  const go = vi.fn(); press({ target: new El('/help') }); page.leavePage(go); vi.advanceTimersByTime(29_000); expect(go).not.toHaveBeenCalled(); vi.advanceTimersByTime(2_000); expect(go).toHaveBeenCalledTimes(1); vi.advanceTimersByTime(60_000); expect(go).toHaveBeenCalledTimes(1);
});
it('on a help page: nothing takes him off it, however long he stays', () => { const go = vi.fn(); at.pathname = '/help/write'; page.leavePage(go); vi.advanceTimersByTime(600_000); expect(go).not.toHaveBeenCalled(); at.pathname = '/journal'; vi.advanceTimersByTime(600); expect(go).toHaveBeenCalledTimes(1); });
it('every page that leaves by itself goes through it', () => {
  for (const f of ['src/lib/MockupApp.svelte', 'src/routes/+layout.svelte', 'src/lib/private-store.js']) for (const line of readFileSync(f, 'utf8').split('\n')) if (/location\.(replace\('\/'\)|reload\(\)|href = '\/';)/.test(line)) expect(line, `${f}: ${line.trim()}`).toContain('leavePage(');
});
