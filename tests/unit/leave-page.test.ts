import { globSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// F900: a page that sends the phone elsewhere by itself waits while he is on his way to help
let press: (e: unknown) => void, page: typeof import('../../src/lib/leave-page.js');
class El { constructor(private href: string, public target = '') {} closest() { return this; } getAttribute() { return this.href; } }
const covered = vi.fn(); // the cover itself is looked at in tests/e2e/help-link-first.spec.ts
const body = { style: { visibility: '' } }, on: Record<string, (e?: unknown) => void> = {};
const document = { body, getElementById: () => (covered(), {}) };
const at = { pathname: '/journal' };
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'performance'] }); vi.resetModules(); at.pathname = '/journal';
  vi.stubGlobal('window', {}); vi.stubGlobal('location', at); vi.stubGlobal('Element', El); vi.stubGlobal('document', document); covered.mockClear(); body.style.visibility = ''; vi.stubGlobal('addEventListener', (name: string, f: typeof press) => { if (name === 'click') press = f; else on[name] = f; });
  page = await import('../../src/lib/leave-page.js');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('no help pressed: it leaves at once, also after another link', () => { const go = vi.fn(); press({ target: new El('/journal') }); page.leavePage(go); expect(go).toHaveBeenCalledTimes(1); expect(covered).not.toHaveBeenCalled(); });
it('help pressed: it waits, and leaves once if help never opens', () => {
  const go = vi.fn(); press({ target: new El('/help') }); page.leavePage(go); expect(covered, 'covered at once').toHaveBeenCalledTimes(1); vi.advanceTimersByTime(29_000); expect(go).not.toHaveBeenCalled(); vi.advanceTimersByTime(2_000); expect(go).toHaveBeenCalledTimes(1); vi.advanceTimersByTime(60_000); expect(go).toHaveBeenCalledTimes(1);
});
it('asked twice, it leaves once; a page that may stay after all can be asked again', () => {
  const go = vi.fn(), stay = vi.fn(() => false); page.leavePage(stay); page.leavePage(stay); expect(stay).toHaveBeenCalledTimes(2); page.leavePage(go); page.leavePage(go); expect(go).toHaveBeenCalledTimes(1);
});
it('asked twice while it waits: it leaves once', () => { const go = vi.fn(); press({ target: new El('/help') }); page.leavePage(go); page.leavePage(go); vi.advanceTimersByTime(40_000); expect(go).toHaveBeenCalledTimes(1); });
it.each([
  ['in a new tab with Ctrl', { target: new El('/help'), ctrlKey: true }], ['in a new tab with Cmd', { target: new El('/help'), metaKey: true }], ['in a new window with Shift', { target: new El('/help'), shiftKey: true }],
  ['with a link that opens a new tab', { target: new El('/help', '_blank') }], ['but a script stopped it', { target: new El('/help'), defaultPrevented: true }], ['on a link that only looks like it', { target: new El('/helpful') }]
])('help pressed %s: this page does not wait', (_, e) => { const go = vi.fn(); press(e); page.leavePage(go); expect(go).toHaveBeenCalledTimes(1); expect(covered).not.toHaveBeenCalled(); });
it('help pressed, then another link: he goes there, so it does not wait; a call changes nothing', () => {
  const go = vi.fn(); press({ target: new El('/help') }); press({ target: new El('tel:1') }); page.leavePage(go); expect(go).not.toHaveBeenCalled(); press({ target: new El('/journal') }); vi.advanceTimersByTime(600); expect(go).toHaveBeenCalledTimes(1);
});
it('every link to help outside the help pages is a real page load, so it is not stopped by the app', () => {
  for (const f of globSync('src/**/*.svelte')) if (!f.startsWith('src/routes/help/')) for (const a of readFileSync(f, 'utf8').match(/<a\b[^>]*href="\/help["/?#][^>]*>/g) ?? []) expect(a, f).toContain('data-sveltekit-reload');
});
it('on a help page: nothing takes him off it, however long he stays', () => { const go = vi.fn(); at.pathname = '/help/write'; page.leavePage(go); vi.advanceTimersByTime(600_000); expect(go).not.toHaveBeenCalled(); at.pathname = '/journal'; vi.advanceTimersByTime(600); expect(go).toHaveBeenCalledTimes(1); });
it('every page that leaves by itself goes through it', () => {
  for (const f of ['src/lib/MockupApp.svelte', 'src/routes/+layout.svelte', 'src/lib/private-store.js']) for (const line of readFileSync(f, 'utf8').split('\n')) if (/location\.(replace\('\/'\)|reload\(\)|href = '\/';)/.test(line)) expect(line, `${f}: ${line.trim()}`).toContain('leavePage(');
});

// F902: another man is here, and the page he should get may be slow or never come
it('it leaves: what stands here is out of sight at once, and help and the numbers stand there after a second', () => {
  page.leavePage(() => {}); expect(body.style.visibility).toBe('hidden'); expect(covered).not.toHaveBeenCalled(); vi.advanceTimersByTime(1100); expect(covered).toHaveBeenCalledTimes(1); expect(body.style.visibility).toBe('');
});
it('it stays after all: nothing is hidden, then or later', () => { page.leavePage(() => false); vi.advanceTimersByTime(5000); expect(body.style.visibility).toBe(''); expect(covered).not.toHaveBeenCalled(); });
it('asked for by many things at once and again for half a minute: one load. It never came: with signal once more', () => {
  const go = vi.fn(); for (let i = 0; i < 29; i++) { page.leavePage(go); vi.advanceTimersByTime(1000); } expect(go).toHaveBeenCalledTimes(1);
  on.online(); expect(go).toHaveBeenCalledTimes(2); vi.advanceTimersByTime(31_000); page.leavePage(go); expect(go).toHaveBeenCalledTimes(3);
});
it('signal comes back while he is on his way to help: his help page is not called off', () => { const go = vi.fn(); page.leavePage(go); press({ target: new El('/help') }); on.online(); expect(go).toHaveBeenCalledTimes(1); });
it('nobody was sent away: signal and the Back button change nothing', () => { on.online(); on.pageshow({ persisted: true }); expect(body.style.visibility).toBe(''); expect(covered).not.toHaveBeenCalled(); });
