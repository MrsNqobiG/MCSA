import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { createHash } from 'node:crypto';
import { busyPage, NUMBERS_CSP, offlineFallbackPage } from '../../src/lib/offline-fallback';

/**
 * G4 (gap report, 30 Sep): the service worker's last-resort text — shown only when there is no
 * cached card AND no network — used to type one crisis number into the code. CLAUDE.md §2: crisis
 * numbers are imported from the extracted list, never retyped. The text is now built from the
 * generated list (the same one the card uses, overrides applied), and the worker holds no number.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const telLines = crisisLines.filter((l) => l.href.startsWith('tel:'));

describe('service-worker last-resort text (G4)', () => {
  it('lists every phone line from the generated crisis list, by its current label and number', () => {
    const text = offlineFallbackPage(crisisLines);
    expect(telLines.length).toBeGreaterThan(0);
    for (const l of telLines) {
      expect(text).toContain(l.number);
      expect(text).toContain(l.name);
      expect(text, 'ready to tap').toContain(`<a href="${l.href}">${l.number}</a>`);
    }
  });

  it('lists only lines that work without data (tel:), never a web or WhatsApp link', () => {
    const text = offlineFallbackPage(crisisLines);
    for (const l of crisisLines.filter((x) => !x.href.startsWith('tel:'))) expect(text).not.toContain(l.number);
  });

  it('L943: our own "busy" page has every number on it, ready to tap, and the way back to his page; no script, and only the one style', () => {
    const page = busyPage(crisisLines);
    for (const l of telLines) expect(page).toContain(`<a href="${l.href}">${l.number}</a>`);
    expect(page).toContain('<a href="">Try again</a>'); expect(page).toContain('<a href="/help">'); expect(page).not.toMatch(/<script|style=|onclick/);
    expect(busyPage([{ name: 'A "<b>&', number: '1', href: 'tel:1', pending: true }])).toContain('A &quot;&lt;b>&amp; (Not yet checked by phone.)');
  });

  it.each([['the busy page', busyPage(crisisLines)], ['the last resort', offlineFallbackPage(crisisLines)]])('%s: every link is a full finger wide, and exactly its style is let through', (_w, page) => {
    const style = [...page.matchAll(/<style>(.*?)<\/style>/gs)].map((m) => m[1]); expect(style).toHaveLength(1); expect(style[0]).toMatch(/a\{[^}]*display:inline-block;min-height:48px/);
    expect(NUMBERS_CSP).toBe(`default-src 'none'; style-src 'sha256-${createHash('sha256').update(style[0]).digest('base64')}'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
  });

  it('GUARD: the service worker source contains no phone-number-like digits', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'service-worker.ts'), 'utf8');
    // a run of 5+ digits, or digit groups separated by spaces like a spaced landline number
    expect(src).not.toMatch(/\b\d{5,}\b|\b\d{3,4}(?: \d{3}){2}\b/);
  });
});
