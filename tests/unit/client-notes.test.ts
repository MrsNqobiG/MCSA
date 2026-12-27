import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { NOTES, clientNotes, withoutNotes, withoutWordTrail } from '../../tools/vite/client-notes.mjs';
import { NOTES as COPY_NOTES } from '../../tools/vite/client-copy.mjs';

const read = (f: string) => JSON.parse(fs.readFileSync(`config/${f}`, 'utf8'));
const paths = (o: unknown, at = ''): string[] => o && typeof o === 'object' && !Array.isArray(o)
  ? Object.entries(o).flatMap(([k, v]) => [at + k, ...paths(v, `${at}${k}.`)]) : [];

describe('G39: internal config notes stay out of the browser build', () => {
  it.each(Object.keys(NOTES))('%s: only the named notes go; everything else is identical', (file) => {
    const full = read(file), out = withoutNotes(file, full);
    const gone = paths(full).filter((p) => !paths(out).includes(p));
    for (const p of gone) expect(NOTES[file].some((n) => p === n || p.startsWith(n + '.')), p).toBe(true);
    for (const n of NOTES[file]) { // put back, it is the same file again: no value was altered
      const keys = n.split('.'), last = keys.pop()!;
      const get = (o: any) => keys.reduce((x, k) => x[k], o);
      get(out)[last] = get(full)[last];
    }
    expect(out).toEqual(full);
  });

  it('no page or library reads a top-level note that the browser build leaves out', () => {
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(svelte|js|ts)$/.test(e.name) ? [`${d}/${e.name}`] : []));
    const src = walk('src').filter((f) => !f.includes('/server/') && !f.endsWith('.server.ts')).map((f) => [f, fs.readFileSync(f, 'utf8')] as const);
    const bad: string[] = [];
    for (const [file, notes] of Object.entries(NOTES)) {
      const names = new Set<string>();
      for (const [, t] of src) for (const m of t.matchAll(new RegExp(`import\\s+(\\w+)\\s+from\\s+['"][^'"]*/${file.replace(/\./g, '\\.')}`, 'g'))) {
        names.add(m[1]);
        for (const a of t.matchAll(new RegExp(`export const (\\w+)\\s*=[^;\\n]*\\b${m[1]}\\b(?!\\.)`, 'g'))) names.add(a[1]);
      }
      for (const n of names) for (const note of notes) for (const [f, t] of src) {
        const uses = t.includes(`/${file}`) || (n.length > 4 && t.includes(n));
        if (uses && new RegExp(`\\b${n}\\??\\.${note.replace('.', '\\.')}\\b`).test(t)) bad.push(`${f}: ${n}.${note}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('G45: a field left out by its own name is named nowhere in code that runs on the phone', () => {
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(svelte|js|ts)$/.test(e.name) ? [`${d}/${e.name}`] : []));
    const code = walk('src').filter((f) => !/\/server\/|\.?server\.ts$|\/api\/|generated/.test(f))
      .map((f) => fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')).join('\n');
    // checked by hand (23 Dec): the same name belongs to another section's line, or to a page's own variable
    const sameNameElsewhere = ['words.sources', 'n102.queuedNotice', 'mj15.sentNotice', 'n101.offlineNote', 'n7.approvedNotice', 'n7.declinedNotice'];
    for (const n of sameNameElsewhere) expect(code, n).not.toContain(`.${n}`);
    const own = Object.values(NOTES).flat().filter((n) => !sameNameElsewhere.includes(n)).map((n) => n.split('.').pop()!).filter((n) => !['status', 'source', 'note'].includes(n));
    expect(own.length).toBeGreaterThan(20);
    expect(own.filter((n) => new RegExp(`[.'"\\s{,\\[]${n}\\b`).test(code))).toEqual([]);
  });

  it('no file is on this list and on client-copy\'s: only the first of two steps would ever run', () => {
    expect(Object.keys(NOTES).filter((f) => f in COPY_NOTES || f === 'copy-overrides.v0.json')).toEqual([]);
  });

  it('G57: a translated word loses only its paper trail: every word and its unchecked mark still reach the phone', () => {
    const table = (code: string) => JSON.parse(code.match(/STRINGS: [^=]+= (\{[\s\S]*?\n\});/)![1]) as Record<string, Record<string, Record<string, unknown>>>;
    const code = fs.readFileSync('src/lib/generated/i18n.ts', 'utf8'), full = table(code), out = table(withoutWordTrail(code));
    let words = 0;
    for (const [lang, keys] of Object.entries(full)) {
      expect(Object.keys(out[lang]), lang).toEqual(Object.keys(keys));
      for (const [k, w] of Object.entries(keys)) { words++; expect(out[lang][k], `${lang} ${k}`).toEqual({ value: w.value, display: w.display }); }
    }
    expect(words).toBeGreaterThan(10);
    expect(() => withoutWordTrail('export {}')).toThrow(/no word trail/);
  });

  it('is loud when a named note no longer exists', () => {
    expect(() => withoutNotes('avatar-presets.v0.json', { version: 'x' })).toThrow(/has no "_note"/);
  });

  it('touches the browser build only, and is switched on', () => {
    const load = clientNotes().load as (this: unknown, id: string) => string | null;
    const as = (consumer: string, f: string) => load.call({ environment: { config: { consumer } } }, `${process.cwd()}/config/${f}`);
    expect(as('server', 'better-man-tools.v0.json')).toBeNull();
    expect(as('client', 'directory.v0.json')).toBeNull();
    expect(JSON.parse(as('client', 'better-man-tools.v0.json')!)).not.toHaveProperty('_refs');
    expect(fs.readFileSync('vite.config.ts', 'utf8')).toContain('clientNotes(),');
  });
});
