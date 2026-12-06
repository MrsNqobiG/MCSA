import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { offlineFallbackText } from '../../src/lib/offline-fallback';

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
    const text = offlineFallbackText(crisisLines);
    expect(telLines.length).toBeGreaterThan(0);
    for (const l of telLines) {
      expect(text).toContain(l.number);
      expect(text).toContain(l.name);
    }
  });

  it('lists only lines that work without data (tel:), never a web or WhatsApp link', () => {
    const text = offlineFallbackText(crisisLines);
    for (const l of crisisLines.filter((x) => !x.href.startsWith('tel:'))) expect(text).not.toContain(l.number);
  });

  it('GUARD: the service worker source contains no phone-number-like digits', () => {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'service-worker.ts'), 'utf8');
    // a run of 5+ digits, or digit groups separated by spaces like a spaced landline number
    expect(src).not.toMatch(/\b\d{5,}\b|\b\d{3,4}(?: \d{3}){2}\b/);
  });
});

// L909x: the fallback now also follows a timeout while ONLINE (L909u), so it must not claim "offline"
describe('L909x: the /help fallback is true online and offline, and a kept card refreshes on the card\'s own time', () => {
  it('says what happened without claiming he is offline, and still lists every tel: line', () => {
    const text = offlineFallbackText([{ name: 'Line A', number: '0', href: 'tel:0' }, { name: 'Web', number: 'x', href: 'https://x' }]);
    expect(text).not.toMatch(/^Offline/);
    expect(text).toContain('could not be loaded');
    expect(text).toContain('You can still call:');
    expect(text).toContain('Line A: 0');
    expect(text).not.toContain('Web');
  });
  it('the worker refreshes a KEPT card with the card timeout, and answers with no kept card at the 8 s limit', () => {
    expect(fs.readFileSync('src/service-worker.ts', 'utf8')).toContain('() => fetchWhole(HELP_URL, cached ? CARD_TIMEOUT_MS : HELP_FETCH_TIMEOUT_MS, freshFetch)');
  });
});

describe('L909z/L909ab/L909ad: the /help refresh', () => {
  const code = fs.readFileSync('src/service-worker.ts', 'utf8').replace(/\/\/[^\n]*/g, '');
  it('the save is held through holdIfPossible on both paths; the kept card answers at once; the no-card answer is refresh.answer', () => {
    expect(code).toMatch(/holdIfPossible\(event, refresh\.stored\);\s*if \(cached\) return cached;\s*const fresh = await refresh\.answer;/);
  });
  it('the save writes the card under HELP_URL in the HELP cache', () => {
    expect(code).toMatch(/async \(res\) => \{ await \(await caches\.open\(HELP\)\)\.put\(HELP_URL, res\); \}/);
  });
  it('no unguarded waitUntil after an await anywhere in the fetch handler (only install/activate call it directly)', () => {
    expect((code.match(/\bevent\.waitUntil\(/g) ?? []).length).toBe(2);
  });
});

describe('L909ae: the crisis paths never turn a cache error into a network error', () => {
  const code = fs.readFileSync('src/service-worker.ts', 'utf8').replace(/\/\/[^\n]*/g, '');
  it('every caches.match on the /help and navigation fallback paths goes through safeMatch; no Response.error()', () => {
    expect(code).toContain('const cached = await safeMatch(() => caches.match(HELP_URL));');
    expect(code).toContain('return (await safeMatch(() => caches.match(HELP_URL))) ?? numbersAnswer();');
    expect(code).not.toContain('Response.error()');
  });
  it('the install keeps the card only if it IS the card; the refresh answers with / stores only the card', () => {
    expect(code).toContain('keepWithin(help, HELP_URL, CARD_TIMEOUT_MS, freshFetch, isCard)');
    expect(code).toMatch(/refreshCard\([\s\S]*?20_000,\s*isCard\s*\)/);
  });
});

// L909ai (re-gate 11): static .html pages (no X-MCSA-App marker, served before the hook) are reachable by navigation
// (/works-offline.html from /access). They are safe ONLY because the shell-asset branch answers them before the
// navigate branch's marker check. Pin both halves, so a reorder or a narrower shellAssets filter goes red.
describe('static .html pages are answered before the navigate marker check', () => {
  const sw = fs.readFileSync('src/service-worker.ts', 'utf8').replace(/\/\/[^\n]*/g, '');
  it('the shell-asset branch comes before the navigate branch', () => {
    const shell = sw.indexOf('if (shellAssets.includes(url.pathname))');
    const nav = sw.indexOf("if (event.request.mode === 'navigate')");
    expect(shell).toBeGreaterThan(0);
    expect(nav).toBeGreaterThan(shell);
  });
  it('every static .html file is in shellAssets (the filter leaves out only /avatars/ and /look/)', () => {
    expect(sw).toMatch(/const shellAssets = \[\.\.\.build, \.\.\.files\.filter\(\(f\) => !f\.startsWith\('\/avatars\/'\) && !f\.startsWith\('\/look\/'\)\)\];/);
    const html: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (p.endsWith('.html')) html.push(p.slice('static'.length)); } };
    walk('static');
    expect(html).toContain('/works-offline.html'); // not vacuous
    expect(html.filter((p) => p.startsWith('/avatars/') || p.startsWith('/look/'))).toEqual([]);
  });
});
