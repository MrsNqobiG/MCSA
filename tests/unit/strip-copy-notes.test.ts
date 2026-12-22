import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { stripCopyNotes } from '../../tools/strip-copy-notes.mjs';

const file = 'config/copy-overrides.v0.json';
const raw = fs.readFileSync(file, 'utf8');

describe('G37: the browser build gets the wordings, not the notes beside them', () => {
  it('keeps every wording exactly, drops every note, and leaves the server and other files alone', () => {
    const plugin = stripCopyNotes();
    const out = JSON.parse(plugin.transform(raw, `/x/${file}`)!.code);
    const full = JSON.parse(raw);
    for (const g of ['overrides', 'additions']) {
      expect(Object.keys(out[g])).toEqual(Object.keys(full[g]));
      for (const k of Object.keys(full[g])) expect(out[g][k]).toEqual({ value: full[g][k].value });
    }
    expect(plugin.transform(raw, `/x/${file}`, { ssr: true })).toBeNull();
    expect(plugin.transform('{}', '/x/config/gbv.v0.json')).toBeNull();
  });

  it('is switched on in the build', () => {
    expect(fs.readFileSync('vite.config.ts', 'utf8')).toContain('plugins: [stripCopyNotes(), sveltekit(kit)]');
  });
});
