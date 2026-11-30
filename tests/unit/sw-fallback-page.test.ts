import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { offlineFallbackPage, FALLBACK_STYLE, FALLBACK_STYLE_HASH } from '../../src/lib/offline-fallback';

/**
 * L328 (FF1 gate, 28 Nov). The worker's last resort, shown only when there is NO kept help card and the network gave
 * nothing usable, was plain text that always began "Offline", even when a proxy or our server had answered (with an
 * error, or too slowly). Now it is a tiny page: it says WHY (no connection / the server is not answering), lists every
 * phone line as a tap-to-call link at least 48 dp tall, has no script, and carries its own policy that allows only its
 * one style block, by hash (a policy of default-src 'none' blocks an inline style otherwise). The staff pages' links get
 * the same 48 dp style. Numbers come only from the generated list (CLAUDE.md §2).
 */
const tel = crisisLines.filter((l) => l.href.startsWith('tel:'));

describe("the worker's last-resort page (L328)", () => {
  it('every phone line is a tap-to-call link with its current label and number; no web or WhatsApp line', () => {
    const { html } = offlineFallbackPage(crisisLines, 'offline');
    expect(tel.length).toBeGreaterThan(0);
    for (const l of tel) expect(html).toContain(`<a class="call" href="${l.href}">${l.name}: ${l.number}`);
    for (const l of crisisLines.filter((x) => !x.href.startsWith('tel:'))) expect(html).not.toContain(l.number);
  });
  it('a line not yet checked by phone says so, beside the number', () => {
    const pending = (crisisLines as readonly { name: string; number: string; href: string; pending?: boolean }[]).find((l) => l.pending && l.href.startsWith('tel:'));
    if (pending) expect(offlineFallbackPage(crisisLines, 'offline').html).toContain(`${pending.number} (Not yet checked by phone.)`);
  });
  it('says why: "no connection" only when nothing answered; "not answering" when a proxy or the server answered badly or too slowly', () => {
    const off = offlineFallbackPage(crisisLines, 'offline').html;
    const slow = offlineFallbackPage(crisisLines, 'not_answering').html;
    expect(off).toMatch(/No connection/);
    expect(off).not.toMatch(/not answering/);
    expect(slow).toMatch(/not answering/);
    expect(slow).not.toMatch(/No connection|Offline/);
  });
  it('the numbers come first in the page, before any other link; no script, no external anything', () => {
    for (const r of ['offline', 'not_answering'] as const) {
      const { html } = offlineFallbackPage(crisisLines, r);
      expect((html.match(/<a\b[^>]*href="([^"]*)"/) ?? [])[1]).toMatch(/^tel:/);
      expect(html).not.toMatch(/<script|https?:\/\/|src=/i);
      expect(html).toMatch(/^<!doctype html><html lang="en">/);
    }
  });
  it('links are at least 48 dp tall; the style is flat and uses no colour of its own', () => {
    expect(FALLBACK_STYLE).toMatch(/a\.call\{[^}]*min-height:48px/);
    expect(FALLBACK_STYLE).not.toMatch(/shadow|blur|gradient|#[0-9a-f]{3,8}/i);
  });
  it("its own policy allows only its one style block, by a hash that matches it (default-src 'none' would block it otherwise)", () => {
    const { html, csp } = offlineFallbackPage(crisisLines, 'offline');
    expect(html).toContain(`<style>${FALLBACK_STYLE}</style>`);
    expect(FALLBACK_STYLE_HASH).toBe("'sha256-" + createHash('sha256').update(FALLBACK_STYLE).digest('base64') + "'");
    expect(csp).toBe(`default-src 'none'; style-src ${FALLBACK_STYLE_HASH}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`);
  });
  it('small enough for prepaid data (under 3 KB)', () => {
    expect(new TextEncoder().encode(offlineFallbackPage(crisisLines, 'not_answering').html).length).toBeLessThan(3000);
  });
});

describe('the worker uses it (source check, L328)', () => {
  const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
  it('the help route answers with the page, as HTML, under its own policy, with the reason it knows', () => {
    expect(sw).toMatch(/offlineFallbackPage\(crisisLines, reason\)/);
    expect(sw).toMatch(/'content-type': 'text\/html; charset=utf-8', 'content-security-policy': fallback\.csp/);
    expect(sw).not.toMatch(/offlineFallbackText\(/);
  });
  it("the staff pages carry the same 48 dp link style under their own policy", () => {
    expect(sw).toMatch(/<style>\$\{FALLBACK_STYLE\}<\/style>/);
    expect(sw).toMatch(/'content-security-policy': FALLBACK_CSP/);
  });
});

describe('the help card refresh and fallbacks (L326 gate, source check)', () => {
  const sw = fs.readFileSync('src/service-worker.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  it('the background re-check of /help has an explicit limit and stores the card off the response path', () => {
    expect(sw).toMatch(/const limit = setTimeout\(\(\) => ctrl\.abort\(\), 30_000\);/);
    expect(sw).toMatch(/cache: 'no-store', signal: ctrl\.signal/);
    expect(sw).toMatch(/\.finally\(\(\) => clearTimeout\(limit\)\)/);
    expect(sw).toMatch(/if \(res\.ok\) event\.waitUntil\(caches\.open\(HELP\)\.then\(\(c\) => c\.put\(HELP_URL, res\.clone\(\)\)\)\.catch\(\(\) => \{\}\)\);/);
    expect(sw).not.toMatch(/await \(await caches\.open\(HELP\)\)\.put/);
  });
  it('every kept answer the worker hands back for a navigation is marked so the browser never keeps it', () => {
    expect(sw).toMatch(/if \(cached\) return notKeptByBrowser\(cached\);/);
    expect(sw).toMatch(/if \(app\) return notKeptByBrowser\(app\);/);
    expect(sw).toMatch(/if \(card\) return notKeptByBrowser\(card\);/);
    expect(sw, 'nothing kept: the tap-to-call page, never the browser error page').not.toMatch(/Response\.error\(\)/);
  });
  it('a staff page that timed out says only what the worker knows', () => {
    expect(sw).toMatch(/answeredBadly \? STAFF_UNAVAILABLE : timedOut \? STAFF_NO_ANSWER : STAFF_OFFLINE/);
  });
});
