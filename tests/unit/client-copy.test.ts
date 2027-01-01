import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { wordsOnly, withoutNotes, NOTES, COPY_FILE } from '../../tools/vite/client-copy.mjs';

/**
 * L727: the client build gets config/copy-overrides.v0.json as words only. Every word the app shows must survive
 * unchanged; only the paper trail (decision, status, note) is left out; and a field it does not know stops the build
 * instead of disappearing from the phone.
 */
const full = JSON.parse(fs.readFileSync(COPY_FILE, 'utf8'));

describe('client copy: words only (L727)', () => {
  it('keeps every override and addition, each with exactly its value', () => {
    const w = wordsOnly(full);
    expect(w.version).toBe(full.version);
    for (const sec of ['overrides', 'additions'] as const) {
      expect(Object.keys(w[sec]).sort()).toEqual(Object.keys(full[sec]).sort());
      for (const [id, e] of Object.entries(full[sec]) as [string, { value: string }][]) expect(w[sec][id]).toEqual({ value: e.value });
    }
  });

  it('leaves out the decision, status and note text', () => {
    const s = JSON.stringify(wordsOnly(full));
    expect(s).not.toMatch(/"(decision|status|note)"/);
    const aDecision = (Object.values(full.overrides) as { decision: string }[])[0].decision;
    expect(s).not.toContain(aDecision);
  });

  it('refuses a field it does not know, rather than dropping it from the phone', () => {
    const extra = structuredClone(full);
    (Object.values(extra.additions)[0] as Record<string, unknown>).aria = 'read me';
    expect(() => wordsOnly(extra)).toThrow(/unknown key "aria"/);
    expect(() => wordsOnly({ ...full, footer: {} })).toThrow(/unknown top-level key "footer"/);
  });

  it('four more files lose their notes and nothing else, and no app code reads those notes (F40)', () => {
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const app = walk('src').filter((f) => /\.(js|ts|svelte)$/.test(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    for (const [name, notes] of Object.entries(NOTES)) {
      const json = JSON.parse(fs.readFileSync(path.join('config', name), 'utf8'));
      // a new note that nobody listed would go to every phone (one or two words, like "CLINICIAN-UNSIGNED", may)
      const all = (o: Record<string, any>, at = ''): string[] => (Array.isArray(o) ? [] : Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? all(v, `${at}${k}.`) : typeof v === 'string' && v.length > 30 && /(note|status)$/i.test(k) ? [at + k] : [])));
      expect(all(json).filter((k) => !notes.includes(k)), name).toEqual([]);
      const kept = withoutNotes(name, json);
      const back = structuredClone(kept);
      for (const k of notes) {
        const keys = k.split('.'), last = keys.pop()!, at = (o: Record<string, any>) => keys.reduce((x, key) => x[key], o);
        expect(kept).not.toHaveProperty(k);
        at(back)[last] = at(json)[last];
        if (/^(note|status)$/.test(k)) continue;
        expect(app, `${name} ${k}`).not.toMatch(new RegExp(`\\.${k.replaceAll('.', '\\.')}\\b`));
      }
      expect(back).toEqual(json);
    }
    expect(() => withoutNotes('triage.v0.json', { note: 'x', claimLeaseNote: ['data'], checkinEscalatesNote: 'x' })).toThrow(/not a note/);
  });

  it('the built client carries the words and not the paper trail (when a build exists)', () => {
    const dir = path.join('build', 'client', '_app', 'immutable');
    if (!fs.existsSync(dir)) return; // unit runs without a build; CI builds first and runs this file again in audits
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const js = walk(dir).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const first = Object.values(full.overrides)[0] as { value: string; decision: string };
    expect(js).toContain(first.value.slice(0, 40));
    expect(js).not.toContain(first.decision.slice(0, 60));
  });
});
