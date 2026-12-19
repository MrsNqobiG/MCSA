// F-03 (tester, gemini/crisis-tests): GC1 says "the numbers on every error page", but +error.svelte renders INSIDE the
// root +layout.svelte. When the root layout (or the error page itself) fails to render, or hooks.server.ts throws outside
// resolve(), SvelteKit serves src/error.html — and with none, its built-in "Internal Error" text: no numbers.
// Moved here from gc1-help-adversarial.test.ts by corrector B (19 Dec): this case is RED until the builder adds the page,
// and a permanently red case in the help-lines file made every mutant of help-lines.js count as "killed".
// Strengthened: the tester's version passed for hrefs inside an HTML comment, or links with no visible number.
// No helpline number is typed here: every value comes from the generated module (docs/extracted/crisis-lines.json).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { crisisLines } from '../../src/lib/generated/crisis-lines';

const LINES = crisisLines as readonly { name: string; number: string; href: string }[];

describe('F-03: the last-resort error page (src/error.html) carries every number', () => {
  it('RED until src/error.html exists: every card line is a real <a href> with its number visible, outside comments, with no script', () => {
    expect(fs.existsSync('src/error.html'), 'src/error.html is missing: the fallback error page has no numbers').toBe(true);
    const raw = fs.readFileSync('src/error.html', 'utf8');
    const html = raw.replace(/<!--[\s\S]*?-->/g, ''); // a link inside a comment shows nothing
    const anchors = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ href: m[1], text: m[2].replace(/<[^>]+>/g, ' ') }));
    const visible = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' '); // text, not attributes
    for (const l of LINES) {
      const a = anchors.find((x) => x.href === l.href);
      expect(a, `${l.name}: no <a href="${l.href}"> outside comments`).toBeTruthy();
      expect(visible.includes(l.number), `${l.name}: its number is not visible text on the page`).toBe(true);
    }
    // the page is served when the app itself has failed: it must not depend on the app's script, a CDN or an import
    expect(html, 'no script on the last-resort page').not.toMatch(/<script\b/i);
    expect(html, 'no external resource').not.toMatch(/\b(src|href)="https?:\/\/(?!wa\.me\/)/i);
  });
});
