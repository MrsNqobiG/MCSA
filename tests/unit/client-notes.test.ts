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
