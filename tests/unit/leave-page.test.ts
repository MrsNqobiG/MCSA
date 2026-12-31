import { globSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// F900: a page that sends the phone elsewhere by itself waits while he is on his way to help
let press: (e: unknown) => void, page: typeof import('../../src/lib/leave-page.js');
class El { constructor(private href: string, public target = '') {} closest() { return this; } getAttribute() { return this.href; } }
const covered = vi.fn(); // how the cover looks: tests/e2e/help-link-first.spec.ts, leaves-once.spec.ts
class Node { id = ''; style = {}; href = ''; textContent = ''; kids: Node[] = []; attrs: Record<string, string> = {}; setAttribute(k: string, v: string) { this.attrs[k] = v; } append(...k: Node[]) { this.kids.push(...k); } focus() {} querySelector(q: string) { return this.kids.find((k) => q === `a[href="${k.href}"]`) ?? null; } }
let cover: Node | null = null;
const links = () => cover?.kids.filter((k) => k.href).map((k) => k.textContent) ?? [];
const body = { style: { visibility: '' }, replaceChildren: (n: Node) => { cover = n; covered(); } }, on: Record<string, (e?: unknown) => void> = {};
const document = { body, title: '', createElement: () => new Node(), getElementById: () => cover };
const at = { pathname: '/journal' };
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); vi.resetModules(); at.pathname = '/journal';
  vi.stubGlobal('window', {}); vi.stubGlobal('location', at); vi.stubGlobal('Element', El); vi.stubGlobal('document', document); vi.stubGlobal('scrollTo', () => {}); cover = null; covered.mockClear(); body.style.visibility = ''; vi.stubGlobal('addEventListener', (name: string, f: typeof press) => { if (name === 'click') press = f; else on[name] = f; });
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
  // he pressed something himself, or (the error page) nothing of anybody stands there. One line each, no more
  const his = { 'src/routes/journal/+page.svelte': 'his quick exit from the journal', 'src/routes/access/+page.svelte': 'he went on', 'src/routes/welcome/no-signal/+page.svelte': 'he pressed Try again', 'src/routes/system/update-available/+page.svelte': 'he pressed the button', 'src/routes/+error.svelte': 'he pressed Try again' } as Record<string, string>, seen: string[] = [];
  for (const f of globSync('src/**/*.{svelte,js,ts}')) for (const line of readFileSync(f, 'utf8').split('\n')) if (/location\.(replace\('\/'\)|assign\('\/'\)|reload\(\)|href = '\/'|replace\(location\.pathname)/.test(line) && !/^\s*(\/\/|\*)|\/\/ not reload/.test(line)) { if (his[f]) seen.push(f); else expect(line, `${f}: ${line.trim()}`).toContain('leavePage('); }
  expect(seen.sort()).toEqual(Object.keys(his).sort());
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
it('his own log-out: nothing is hidden or covered, and it still leaves once', () => { const go = vi.fn(); page.leavePage(go, true); page.leavePage(go, true); vi.advanceTimersByTime(5000); expect(go).toHaveBeenCalledTimes(1); expect(body.style.visibility).toBe(''); expect(covered).not.toHaveBeenCalled(); });
it('signal comes and goes within seconds: asked once more, not each time', () => { const go = vi.fn(); page.leavePage(go); on.online(); on.online(); vi.advanceTimersByTime(1000); on.online(); vi.advanceTimersByTime(10_000); expect(go).toHaveBeenCalledTimes(2); });
it('help never came, then the page does not come either: the cover gets its "Open MCSA", once', () => {
  press({ target: new El('/help') }); page.leavePage(() => {}); expect(links()).not.toContain('Open MCSA'); vi.advanceTimersByTime(35_000); expect(links().filter((t) => t === 'Open MCSA')).toHaveLength(1); on.online(); vi.advanceTimersByTime(10_000); expect(links().filter((t) => t === 'Open MCSA')).toHaveLength(1);
});
it('the cover stands: signal hides nothing, and every link on it is a real page load', () => {
  page.leavePage(() => {}); vi.advanceTimersByTime(5000); expect(links().length).toBeGreaterThan(3); for (const k of cover!.kids.filter((x) => x.href)) expect(k.attrs, k.textContent).toHaveProperty('data-sveltekit-reload');
  on.online(); expect(body.style.visibility).toBe(''); vi.advanceTimersByTime(5000); expect(body.style.visibility).toBe(''); expect(covered).toHaveBeenCalledTimes(1);
});
it('his own log-out is under way and somebody else signs in: now it is out of sight, without a second ask', () => {
  const go = vi.fn(); page.leavePage(go, true); page.leavePage(go); expect(go).toHaveBeenCalledTimes(1); expect(body.style.visibility).toBe('hidden'); vi.advanceTimersByTime(1100); expect(covered).toHaveBeenCalledTimes(1);
});
