import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * G53: decision numbers, section numbers and open marks are for us, never for a man's screen. The browser sweep
 * (a11y.spec.ts) reads only pages with a plain address, as they first open; this reads the words of every page and of
 * every config file whose words reach one, so pages for one crew or one tool, and words behind a tap, are covered too.
 */
const CODE = /Δ\s?\d|§\s?\d|⟦|⟧|UNSIGNED|UNREVIEWED|NEEDS-SOURCE|OPEN-OPERATOR|threshold OPEN|in this build|\((?:MJ|BM|HP|ON|MS|PF|ST|N)-?\d+\)/;
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
/** What can reach the screen: no comments, and not the name of an imported thing (UNREVIEWED_FOOTNOTE). */
const words = (s: string) => s.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{(,])\/\/.*/gm, '$1').replace(/\b[A-Z]+_[A-Z_]+\b/g, '');

// notes to ourselves, by field name: no page shows them
const NOTE_FIELD = /^(_.*|status|source|note|decision|.*Status|notBuilt|sensitiveStarters|sensitiveNote|rule|tiers|roomsNeverNamedNote)$/;
// not words for a man's page: audit and planning files, the word lists, and staff or server settings
const NOT_PAGE_WORDS = /^(gemini-batches|plan-tracker|screens-612|prelaunch-gates|lexicon|triage|crisis-ticket-lifecycle|fonts|showcase|ultracode|room-health|gbv|security-watch|targets|mutation|network|roster|load-shed|flood|e2e-skips|a11y-known|directory-sources|dead-code|type-)/;
// the Crisis builder's file; PR 49 takes its marks off the page. Take this line out once that is on main.
const ELSEWHERE = ['help-safety.v0.json'];

const strings = (o: unknown, at = ''): [string, string][] =>
  typeof o === 'string' ? [[at, o]]
    : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => (NOTE_FIELD.test(k) ? [] : strings(v, at ? `${at}.${k}` : k)))
      : [];

describe('G53: no builder notes in words a man can see', () => {
  it('every page and component', () => {
    const bad = [...walk('src/routes'), ...walk('src/lib')].filter((f) => f.endsWith('.svelte'))
      .flatMap((f) => words(fs.readFileSync(f, 'utf8')).split('\n').filter((l) => CODE.test(l)).map((l) => `${f}: ${l.trim().slice(0, 120)}`));
    expect(bad).toEqual([]);
  });
  it('every config file whose words reach a page', () => {
    const bad = fs.readdirSync('config').filter((f) => f.endsWith('.json') && !NOT_PAGE_WORDS.test(f) && !ELSEWHERE.includes(f))
      .flatMap((f) => strings(JSON.parse(fs.readFileSync(path.join('config', f), 'utf8'))).filter(([, v]) => CODE.test(v)).map(([k, v]) => `${f} ${k}: ${v.slice(0, 100)}`));
    expect(bad).toEqual([]);
  });
});
