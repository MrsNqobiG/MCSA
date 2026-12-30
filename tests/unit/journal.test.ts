// L430 — Better Man → Journal (N119; Better Me Journal spec §4): the pure parts. The encrypted store on the phone is
// proven in a real browser by tests/e2e/journal.spec.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/journal.v0.json';
import lexicon from '../../config/lexicon.v2.json';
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

describe('nothing leaves the phone (journal and goals, L430-L431; L433 one share exception)', () => {
  // the journal and every store/logic file make NO network call at all
  const SILENT = ['src/lib/safety-plan-store.js', 'src/routes/safety-plan/+page.svelte', 'src/lib/private-store.js', 'src/lib/private-wipe.js', 'src/lib/courses-store.js', 'src/lib/growth-store.js', 'src/lib/better-man-tools.js', 'src/lib/journal-store.js', 'src/lib/journal.js', 'src/routes/journal/+page.svelte', 'src/lib/goals-store.js', 'src/lib/goals.js'];
  const silent = SILENT.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const goalsPage = fs.readFileSync('src/routes/goals/+page.svelte', 'utf8');
  it('no network call in the journal, the stores, or the goals logic', () => {
    expect(silent).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\/api\//);
  });
  it('a goal leaves the phone ONLY by sharing it with his grootman — a form action, with his explicit consent (L433)', () => {
    // no ad-hoc network: no fetch/XHR/beacon/socket, and no /api/ call anywhere in the page
    expect(goalsPage).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\/api\//);
    // the only off-phone paths are the two form actions, and the share carries an explicit consent checkbox + the wording
    expect(goalsPage).toContain('action="?/share"');
    expect(goalsPage).toContain('action="?/stopShare"');
    expect(goalsPage).toContain('name="consented"');
    expect(goalsPage).toContain('grootman.consent.wording');
  });
  it('his words are rendered as text only', () => {
    expect(silent + goalsPage).not.toContain('{@html');
  });
  it('encrypted with a key the page cannot export', () => {
    const store = fs.readFileSync('src/lib/private-store.js', 'utf8');
    expect(store).toMatch(/generateKey\(\{ name: 'AES-GCM', length: 256 \}, false/);
    expect(store).not.toMatch(/localStorage\.setItem\([^)]*text/);
  });
});

describe('F100: his entry in pieces the phone can say (BM-11 read-aloud)', () => {
  it('one piece per sentence or line, his words in his order, nothing added and nothing lost', async () => {
    const { spokenParts } = await import('../../src/lib/journal.js');
    expect(spokenParts('Fixed the gate. Felt good!\n\nCalled my boy')).toEqual(['Fixed the gate.', 'Felt good!', 'Called my boy']);
    expect(spokenParts('')).toEqual([]);
    expect(spokenParts('   \n  ')).toEqual([]);
    const long = Array.from({ length: 80 }, (_, i) => `word${i}`).join(' ');
    const parts = spokenParts(long, 60);
    expect(parts.every((p) => p.length <= 60)).toBe(true);
    expect(parts.join(' ')).toBe(long);
    expect(spokenParts('x'.repeat(130), 60).join('')).toBe('x'.repeat(130)); // no space to cut at: still nothing lost
  });
  it('the journal page reads only through the shared control, which takes no voice but the phone\'s own (F432)', () => {
    const page = fs.readFileSync('src/routes/journal/+page.svelte', 'utf8');
    expect(page).toMatch(/<ReadAloud lines=\{\[e\.text\]\}/);
    expect(page).not.toMatch(/speechSynthesis|speakLines|SpeechRecognition/); // no voice input: on most phones that sends his voice to a company's servers
  });
  it('no page speaks by itself with whatever voice the browser picks: that one may send the words to a company (F432)', () => {
    const own = (fs.readdirSync('src/routes', { recursive: true }) as string[]).filter((f) => f.endsWith('.svelte') && /new SpeechSynthesisUtterance/.test(fs.readFileSync('src/routes/' + f, 'utf8')));
    expect(own).toEqual(['help/numbers/+page.svelte']); // the Crisis builder's page: only our own words and the published numbers
  });
});
