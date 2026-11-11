// L430 — Better Man → Journal (N119; Better Me Journal spec §4): the pure parts. The encrypted store on the phone is
// proven in a real browser by tests/e2e/journal.spec.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/journal.v0.json';
import lexicon from '../../config/lexicon.v1.json';
import gbv from '../../config/gbv.v0.json';
import { journalCheck, exportText, newestFirst, PROMPTS } from '../../src/lib/journal.js';

const termOf = (pred: (name: string) => boolean) => {
  const [name, cat] = Object.entries((lexicon as { categories: Record<string, { en?: string[] }> }).categories).find(([n, c]) => pred(n) && Array.isArray(c.en) && c.en.length)!;
  return { name, term: cat.en![0] };
};

describe('the quiet heavy-words check, on the phone only', () => {
  it('nothing heavy: no card', () => {
    expect(journalCheck('Made a budget and took the kids to the park.')).toEqual({ card: null });
  });
  it('a heavy word: the help card, with the words that say nothing was sent', () => {
    const { term } = termOf((n) => !n.startsWith('gbv_'));
    const r = journalCheck(`today ${term} honestly`);
    expect(r.card?.title).toBe(cfg.heavyCard.title);
    expect(r.card?.note).toMatch(/Nothing is sent, flagged or read by anyone/);
    expect(r.card?.href).toBe('/help');
  });
  it('words about harm at home: the home card (the same rule as the composer: the GBV card)', () => {
    const { term } = termOf((n) => n.startsWith('gbv_'));
    const r = journalCheck(`at home ${term}`);
    expect(r.card?.title).toBe(cfg.homeCard.title);
    expect(gbv.routingCard.body).toContain("It's free and private");
  });
  it('the result never carries a category, a tier or the matched words (nothing to leak or log)', () => {
    const { term } = termOf(() => true);
    expect(JSON.stringify(journalCheck(term))).not.toMatch(/gbv_|tier|categor|legal/i);
  });
});

describe('prompts and export', () => {
  it('the fixed prompts from the spec, in order', () => {
    expect(PROMPTS).toEqual(['One win today?', "What's on your mind?", 'Who had your back?']);
  });
  it('export is plain text, newest first, with the date, the prompt and his words exactly', () => {
    const entries = [
      { id: 1, at: Date.UTC(2026, 10, 9, 8, 0), prompt: null, text: 'first line <b>not html</b>' },
      { id: 2, at: Date.UTC(2026, 10, 10, 20, 30), prompt: 'One win today?', text: 'Fixed the gate.' }
    ];
    const out = exportText(newestFirst(entries));
    expect(out.indexOf('Fixed the gate.')).toBeLessThan(out.indexOf('first line'));
    expect(out).toContain('One win today?');
    expect(out).toContain('first line <b>not html</b>');
    expect(out).toMatch(/^My journal \(Men's Conference SA\), exported/);
    expect(out).toContain('2026-11-10');
  });
});

describe('nothing leaves the phone (journal and goals, L430-L431)', () => {
  const FILES = ['src/lib/private-store.js', 'src/lib/journal-store.js', 'src/lib/journal.js', 'src/routes/journal/+page.svelte', 'src/lib/goals-store.js', 'src/lib/goals.js', 'src/routes/goals/+page.svelte'];
  const src = FILES.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  it('no network call anywhere in the journal or goals', () => {
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\/api\//);
  });
  it('his words are rendered as text only', () => {
    expect(src).not.toContain('{@html');
  });
  it('encrypted with a key the page cannot export', () => {
    const store = fs.readFileSync('src/lib/private-store.js', 'utf8');
    expect(store).toMatch(/generateKey\(\{ name: 'AES-GCM', length: 256 \}, false/);
    expect(store).not.toMatch(/localStorage\.setItem\([^)]*text/);
  });
});
