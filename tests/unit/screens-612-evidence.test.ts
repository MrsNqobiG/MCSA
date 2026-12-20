// F9 (screens fix, 20 Dec): hand-set rows in config/screens-612.v0.json are the only rows counted as progress, so each
// must be traceable: a concrete route (no "/challenges/*"-style wildcard, which named no one screen), and every spec it
// cites must exist. Whether those specs pass is the e2e run's job; this keeps the evidence checkable.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/screens-612.v0.json';

const entries = Object.entries((cfg as { entries: Record<string, { status: string; evidence?: string }> }).entries);

describe('screens-612 hand-set evidence', () => {
  it('names no wildcard route', () => {
    expect(entries.filter(([, e]) => /\/\*/.test(e.evidence ?? '')).map(([k]) => k)).toEqual([]);
  });
  it('cites only spec files that exist (part1..3 ranges expanded)', () => {
    const missing: string[] = [];
    for (const [k, e] of entries) {
      for (const m of (e.evidence ?? '').matchAll(/tests\/e2e\/([\w-]+?)(?:-part(\d)\.\.(\d))?\.spec\.ts/g)) {
        const files = m[2] ? Array.from({ length: +m[3] - +m[2] + 1 }, (_, i) => `tests/e2e/${m[1]}-part${+m[2] + i}.spec.ts`) : [m[0]];
        for (const f of files) if (!fs.existsSync(f)) missing.push(`${k}: ${f}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
