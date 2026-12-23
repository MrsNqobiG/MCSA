// L136 (worklist #24, P4-3b): property tests on LOCKED rules, as guards before later loops touch triage and the queue.
// Pure functions only here; the database-backed properties are in tests/tier1/triage-properties.test.ts.
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { orderForFlush, PRIORITY } from '../../src/lib/offline-queue.js';
import { presortWith } from '../../src/lib/lexicon.js';

const PATHS = ['/api/crisis/tickets', '/api/consent', '/api/checkin', '/api/posts', '/api/other'];
const rank = (p: string) => (p in PRIORITY ? (PRIORITY as Record<string, number>)[p] : Number.MAX_SAFE_INTEGER);

describe('properties of the offline queue order (L92; canonical 7 Nov: crisis → consent → check-in)', () => {
  const items = fc.uniqueArray(fc.record({ id: fc.integer({ min: 1, max: 10_000 }), path: fc.constantFrom(...PATHS) }), { selector: (x) => x.id, maxLength: 40 });
  it('is a permutation: nothing is lost or added', () => {
    fc.assert(fc.property(items, (xs) => {
      const out = orderForFlush(xs);
      expect(out.map((x) => x.id).sort((a, b) => a - b)).toEqual(xs.map((x) => x.id).sort((a, b) => a - b));
    }));
  });
  it('every help request goes before anything else', () => {
    fc.assert(fc.property(items, (xs) => {
      const out = orderForFlush(xs);
      const firstOther = out.findIndex((x) => x.path !== '/api/crisis/tickets');
      const lastCrisis = out.map((x) => x.path).lastIndexOf('/api/crisis/tickets');
      if (firstOther >= 0 && lastCrisis >= 0) expect(lastCrisis).toBeLessThan(firstOther);
    }));
  });
  it('kinds keep their order, and within one kind the oldest goes first', () => {
    fc.assert(fc.property(items, (xs) => {
      const out = orderForFlush(xs);
      for (let i = 1; i < out.length; i++) {
        const a = out[i - 1], b = out[i];
        expect(rank(a.path) <= rank(b.path)).toBe(true);
        if (rank(a.path) === rank(b.path)) expect(a.id).toBeLessThan(b.id);
      }
    }));
  });
  it('never changes its input', () => {
    fc.assert(fc.property(items, (xs) => {
      const copy = JSON.parse(JSON.stringify(xs));
      orderForFlush(xs);
      expect(xs).toEqual(copy);
    }));
  });
});

describe('properties of the pre-sort (CLAUDE.md §2: it pre-sorts only — never blocks a post, never decides)', () => {
  const word = fc.string({ minLength: 1, maxLength: 12 });
  const config = fc.dictionary(fc.string({ minLength: 1, maxLength: 10 }), fc.record({ en: fc.array(word, { maxLength: 6 }), legalOpen: fc.boolean() }), { maxKeys: 6 })
    .map((categories) => ({ categories }));
  it('for any text and any word list: returns only categories and a flag — nothing that could block or decide — and never throws', () => {
    fc.assert(fc.property(config, fc.string({ maxLength: 400 }), (cfg, text) => {
      const r = presortWith(cfg, text);
      expect(Object.keys(r).sort()).toEqual(['categories', 'legalOpen']);
      expect(Array.isArray(r.categories)).toBe(true);
      for (const c of r.categories) expect(Object.keys(cfg.categories)).toContain(c);
      expect(typeof r.legalOpen).toBe('boolean');
      // legalOpen only ever comes from a matched category that carries it
      if (r.legalOpen) expect(r.categories.some((c) => cfg.categories[c].legalOpen)).toBe(true);
    }));
  });
  it('is deterministic: the same text and list give the same answer', () => {
    fc.assert(fc.property(config, fc.string({ maxLength: 200 }), (cfg, text) => {
      expect(presortWith(cfg, text)).toEqual(presortWith(cfg, text));
    }));
  });
  it('a term in the text is always found, whatever surrounds it and whatever its case', () => {
    fc.assert(fc.property(word.filter((w) => w.trim().length > 0 && !/[’`]/.test(w)), fc.string({ maxLength: 40 }), fc.string({ maxLength: 40 }), (term, pre, post) => {
      const r = presortWith({ categories: { c: { en: [term] } } }, pre + term.toUpperCase() + post);
      // upper-casing can change length for a few scripts (e.g. "ß" → "SS"); only assert where it is a plain case change
      if ((pre + term.toUpperCase() + post).toLowerCase().includes(term.toLowerCase())) expect(r.categories).toEqual(['c']);
    }));
  });
});
