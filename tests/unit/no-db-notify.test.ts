import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L313 near-miss (review, 20 Nov): Postgres NOTIFY/LISTEN channels are database-wide and carry no privilege, and every
 * store's credential connects to the same database. A notice on a channel, even an empty one, would tell the analytics,
 * channel or operational role the moment of every crisis ticket: a breach of the store separation (CLAUDE.md §2).
 * The app must never use them. (queue-watch.ts reads the queue through the clinical credential instead.)
 */
function* files(dir: string): Generator<string> {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (/\.(ts|js|svelte|mjs|sql)$/.test(e.name)) yield p;
  }
}

describe('no database notification channel', () => {
  it('no source file or migration uses pg_notify, NOTIFY or LISTEN', () => {
    const hits: string[] = [];
    for (const root of ['src', 'db/migrations']) {
      for (const f of files(root)) {
        const text = fs.readFileSync(f, 'utf8')
          .split('\n')
          .filter((l) => !/^\s*(\*|\/\/|--)/.test(l)) // comments may name the rule
          .join('\n');
        // SQL keywords in capitals (as every query here writes them), so the design's own copy ("Notify me") is not a hit
        if (/\bpg_notify\s*\(/i.test(text) || /\b(NOTIFY|LISTEN)\s+\w/.test(text) || /\.on\(\s*['"]notification['"]/.test(text)) hits.push(f);
      }
    }
    expect(hits).toEqual([]);
  });
});
