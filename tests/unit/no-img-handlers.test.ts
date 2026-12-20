// F4 (screens fix, 20 Dec): Svelte 5 server-renders an <img> that carries an onload/onerror handler or a use: action with
// inline onload="this.__e=event" onerror="this.__e=event" attributes, so that it can replay those events after hydration.
// The page CSP (script-src 'self', no 'unsafe-inline') blocks them: /avatar/gallery tripped 40 violations. Listen on a
// parent (capture phase) instead, as /avatar/gallery now does.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function svelteFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? svelteFiles(p) : p.endsWith('.svelte') ? [p] : [];
  });
}

describe('no <img> carries what Svelte turns into an inline handler', () => {
  it('no onload/onerror/use: on any <img> or <svelte:element this="img"> in src/', () => {
    const offenders: string[] = [];
    for (const f of svelteFiles('src')) {
      const text = fs.readFileSync(f, 'utf8');
      for (const m of text.matchAll(/<img\b[^>]*>/gs)) {
        if (/\s(on(load|error)\s*=|use:)/.test(m[0])) offenders.push(`${f}: ${m[0].replace(/\s+/g, ' ').slice(0, 120)}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
