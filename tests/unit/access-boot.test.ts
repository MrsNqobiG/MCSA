import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { ACCESS_STORE, DEFAULTS, PRESETS, TEXT_SIZES, applyToDocument, load, sanitize } from '../../src/lib/access-prefs.js';

/** F224: static/theme-boot.js applies his accessibility settings on the pages that load no app code. It is written twice on purpose (no code there), so this holds both to one answer. */
const boot = readFileSync('static/theme-boot.js', 'utf8');
type Root = { attrs: Record<string, string>; style: Record<string, string> };
const root = () => {
  const r: Root = { attrs: {}, style: {} };
  return { r, el: { setAttribute: (k: string, v: string) => void (r.attrs[k] = v), removeAttribute: (k: string) => void delete r.attrs[k], getAttribute: (k: string) => r.attrs[k] ?? null, style: { setProperty: (k: string, v: string) => void (r.style[k] = v), removeProperty: (k: string) => void delete r.style[k] } } };
};
const only = ({ attrs, style }: Root) => ({ attrs: Object.fromEntries(Object.entries(attrs).filter(([k]) => k.startsWith('data-access-'))), style });
const st = (raw: string | null) => ({ getItem: (k: string) => (k === ACCESS_STORE ? raw : null), setItem() {}, removeItem() {} });
function both(raw: string | null) {
  const a = root(), b = root(), w: Record<string, unknown> = { localStorage: st(raw), document: { documentElement: a.el }, addEventListener() {}, setTimeout() {}, performance };
  w.window = w; vm.runInNewContext(boot, w); applyToDocument(load(st(raw)), { documentElement: b.el });
  return [only(a.r), only(b.r)];
}
describe('the settings a page without code gets', () => {
  const each: object[] = [...TEXT_SIZES.map((textScale) => ({ textScale })), { spacing: 'wide' }, { lines: 'short' }, { font: 'phone' }, { contrast: 'high' }, { calm: true }, { focus: true }, { steady: true }, ...Object.values(PRESETS).map((p) => p.set)];
  it('are the same as on a page with code, one by one and all together', () => {
    for (const x of [...each, Object.assign({}, ...each)]) { const [a, b] = both(JSON.stringify(sanitize({ ...DEFAULTS, ...x }))); expect(a, JSON.stringify(x)).toEqual(b); }
    expect(both(JSON.stringify({ textScale: 2, contrast: 'high' }))[0]).toEqual({ attrs: { 'data-access-text': '2', 'data-access-contrast': 'high' }, style: { '--access-text': '2' } });
  });
  it('nothing kept, or something broken, gives the page as it is', () => {
    for (const raw of [null, '', '{', 'null', '[]', '"x"', '7', '{"textScale":9,"contrast":"loud","calm":"yes"}']) { const [a, b] = both(raw); expect(a, String(raw)).toEqual(b); expect(a).toEqual({ attrs: {}, style: {} }); }
  });
  it('L845: calm screen says a stalled page has stalled, even when another script on the page took a short name after it', () => { // hero-boot.js sets its own global `h`
    const { r, el } = root(), late: [() => void, number][] = [], w: Record<string, unknown> = { localStorage: st(JSON.stringify({ calm: true })), document: { documentElement: el }, addEventListener() {}, setTimeout: (f: () => void, ms: number) => void late.push([f, ms]), performance };
    w.window = w; const before = new Set(Object.keys(w)); vm.runInNewContext(boot, w);
    for (const k of Object.keys(w)) if (!before.has(k)) w[k] = null; // every name it left on the page
    expect(late.map(([, ms]) => ms)).toEqual([12000]); expect(r.attrs).not.toHaveProperty('data-slow'); late[0][0](); expect(r.attrs).toHaveProperty('data-slow', '');
  });
});
