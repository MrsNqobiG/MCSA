import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { NOTES, clientNotes, withoutNotes } from '../../tools/vite/client-notes.mjs';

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

  it('is loud when a named note no longer exists', () => {
    expect(() => withoutNotes('lexicon.v1.json', { version: 'x' })).toThrow(/has no "status"/);
  });

  it('touches the browser build only, and is switched on', () => {
    const load = clientNotes().load as (this: unknown, id: string) => string | null;
    const as = (consumer: string, f: string) => load.call({ environment: { config: { consumer } } }, `${process.cwd()}/config/${f}`);
    expect(as('server', 'triage.v0.json')).toBeNull();
    expect(as('client', 'directory.v0.json')).toBeNull();
    expect(JSON.parse(as('client', 'triage.v0.json')!)).not.toHaveProperty('claimLeaseNote');
    expect(fs.readFileSync('vite.config.ts', 'utf8')).toContain('clientNotes(),');
  });
});
