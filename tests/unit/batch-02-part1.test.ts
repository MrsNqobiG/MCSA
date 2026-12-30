// HP-20..HP-23, PR-20, PR-21 Ask an expert: structure checks on the pages (F95, 24 Dec 2026). The demo rules module these
// tests first covered (Gemini, batch 02 part 1) is gone: the store in src/lib/server/ask-expert.ts decides everything now,
// and tests/tier1/ask-expert.test.ts and tests/e2e/ask-expert.spec.ts are the behaviour evidence. These are greps only.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import cfg from '../../config/ask-expert.v0.json';
import { CONSENT, KIND_NAME, MAX_LETTERS } from '../../src/lib/ask-labels.js';

const read = (f: string) => fs.readFileSync(f, 'utf8');
const HIS = { 'HP-20': 'src/routes/ask-expert/+page.svelte', 'HP-21': 'src/routes/ask-expert/sent/+page.svelte', 'HP-22': 'src/routes/ask-expert/[id]/+page.svelte', 'HP-23': 'src/routes/ask-expert/mine/+page.svelte' };
const PROS = { 'PR-20': 'src/routes/expert/questions/+page.svelte', 'PR-21': 'src/routes/expert/questions/[id]/+page.svelte' };

describe('Ask an expert pages (HP-20..HP-23, PR-20, PR-21)', () => {
  it('his pages: help first and outside the shell, a screen code, and nothing that says demo or not connected', () => {
    for (const [code, file] of Object.entries(HIS)) {
      const src = read(file);
      expect(src.indexOf('<HelpLink />')).toBeGreaterThan(-1);
      expect(src.indexOf('<HelpLink />')).toBeLessThan(src.indexOf('<LookPage>'));
      expect(src).toContain(`data-screen-code="${code}"`);
      expect(src).not.toMatch(/not connected|demo data|DEMO_/i);
    }
  });

  it('the ask page shows the numbers, says it is not for right now, and uses the store\'s own consent words', () => {
    const src = read(HIS['HP-20']);
    expect(src).toContain('<PlainNumbersBlock');
    expect(src).toContain('This is not for right now.');
    expect(src).toContain('{CONSENT.wording}');
    expect(src).toContain('{CONSENT.yes}');
    expect(CONSENT).toBe(cfg.consent);
    expect(MAX_LETTERS).toBe(cfg.maxLetters);
    expect(Object.keys(KIND_NAME).sort()).toEqual(Object.values(cfg.types).sort());
    expect(src).toMatch(/<form method="POST"/); // a plain form: it works before the page's code runs
    expect(src).not.toMatch(/\d{3}[ -]?\d{3}[ -]?\d{4}|\b10111\b|\b10177\b/); // no typed helpline number
  });

  it('the professional\'s pages: staff only on the server, plain, no code in the browser, and loading opens nothing', () => {
    for (const [code, file] of Object.entries(PROS)) {
      expect(read(file)).toContain(`data-screen-code="${code}"`);
      const server = read(file.replace('+page.svelte', '+page.server.ts'));
      expect(server).toContain("requireStaff(locals, ['expert'], 'verified expert role')");
      expect(server).toContain('export const csr = false');
      expect(server).toContain("'cache-control': 'no-store'");
    }
    const one = read(PROS['PR-21'].replace('+page.svelte', '+page.server.ts'));
    const load = one.slice(one.indexOf('export const load'), one.indexOf('export const actions'));
    expect(load).not.toContain('openQuestion('); // the words are opened by his press, never by a page load
  });

  it('no page or server file here writes a question or an answer to a log', () => {
    for (const file of [...Object.values(HIS), ...Object.values(PROS)].flatMap((f) => [f, f.replace('+page.svelte', '+page.server.ts')])) expect(read(file)).not.toMatch(/console\.|logger\./);
  });
});
