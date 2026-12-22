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
    expect(plugin.transform('{}', '/x/config/triage.v0.json')).toBeNull();
  });

  it('F24: gbv and notifications lose only the notes to ourselves, and no code in the browser reads one', () => {
    const plugin = stripCopyNotes(), gone: string[] = [];
    const drop = (o: unknown): unknown => Array.isArray(o) ? o.map(drop) : o && typeof o === 'object'
      ? Object.fromEntries(Object.entries(o).filter(([k]) => !(/^(status|_note|operatorDecisions)$|(Note|Status)$/.test(k) && gone.push(k))).map(([k, v]) => [k, drop(v)])) : o;
    for (const f of ['config/gbv.v0.json', 'config/notifications.v0.json']) {
      const src = fs.readFileSync(f, 'utf8');
      expect(JSON.parse(plugin.transform(src, `/x/${f}`)!.code)).toEqual(drop(JSON.parse(src)));
      expect(plugin.transform(src, `/x/${f}`, { ssr: true })).toBeNull();
    }
    expect(gone).toContain('operatorDecisions');
    for (const f of ['src/lib/mockup-runtime/wire.js', 'src/lib/mockup-runtime/search.js', 'src/routes/messages/lock-preview/+page.svelte'])
      expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/(gbv|cfg|notif\w*)\.(room\.|routingCard\.|demoThreads\.)?(status|_note|operatorDecisions|\w+(Note|Status))\b/);
  });

  it('is switched on in the build', () => {
    expect(fs.readFileSync('vite.config.ts', 'utf8')).toContain('plugins: [stripCopyNotes(), sveltekit(kit)]');
  });
});
