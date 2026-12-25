// Gemini batch 20, reviewed 19 Dec 2026: N82 update prompt rule, and source guards on the kept system and appeal screens
// (help first and outside main/LookPage, no raw HTML, no hex colours, no typed numbers, scaled fonts, honest states).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { shouldPromptAppUpdate, SYSTEM_RESILIENCE } from '../../src/lib/system-resilience.js';

const PAGES = {
  N82: 'src/routes/system/update-available/+page.svelte',
  N83: 'src/routes/system/storage-cleared/+page.svelte',
  N84: 'src/routes/system/maintenance/+page.svelte',
  'MS-20': 'src/routes/appeals/new/+page.svelte',
  'MS-21': 'src/routes/appeals/outcome/+page.svelte'
} as const;

describe('N82 update prompt', () => {
  it('never prompts on a help screen or while typing, otherwise does', () => {
    expect(shouldPromptAppUpdate({ onHelpOrCrisisPath: true })).toEqual({ showPrompt: false, reason: 'help' });
    expect(shouldPromptAppUpdate({ isTypingDraft: true })).toEqual({ showPrompt: false, reason: 'typing' });
    expect(shouldPromptAppUpdate({ onHelpOrCrisisPath: true, isTypingDraft: true }).reason).toBe('help');
    expect(shouldPromptAppUpdate()).toEqual({ showPrompt: true, reason: null });
  });
});

describe('kept system and appeal screens', () => {
  for (const [code, file] of Object.entries(PAGES)) {
    it(`${code}: help first, 612 code, safe source`, () => {
      const src = fs.readFileSync(file, 'utf8');
      expect(src).toContain(`data-screen-code="${code}"`);
      const help = src.indexOf('<HelpLink');
      expect(help).toBeGreaterThan(-1);
      expect(help).toBeLessThan(src.indexOf('<main'));
      if (src.includes('<LookPage>')) expect(help).toBeLessThan(src.indexOf('<LookPage>'));
      expect(src).not.toContain('{@html');
      expect(src).not.toMatch(/innerHTML|console\.|localStorage|sessionStorage|fetch\(/);
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|gradient|blur\(/);
      expect(src).not.toMatch(/tel:|wa\.me|\d{7,}/);
      expect(src).not.toMatch(/PlainNumbersBlock|QuickExitButton|\$lib\/components\//);
      const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
      for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], m[0]).toMatch(/calc\([^)]*px \* var\(--(lk-a|access-text)/);
      }
      for (const m of style.matchAll(/min-height:\s*(\d+)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(48);
    });
  }

  it('MS-20 cannot pretend to send: its Send button is always disabled and it says so', () => {
    const src = fs.readFileSync(PAGES['MS-20'], 'utf8');
    expect(src).toMatch(/<button type="submit"[^>]*disabled>/);
    expect(src).toContain('Not connected yet');
    expect(src).not.toMatch(/toast\(/);
  });

  it('MS-21 carries a visible demo label', () => {
    expect(fs.readFileSync(PAGES['MS-21'], 'utf8')).toContain('Demo data');
  });

  it('the copy holds no numbers, no "verified" claim about the help lines, and is marked unreviewed', () => {
    const raw = JSON.stringify(SYSTEM_RESILIENCE);
    expect(raw).toContain('COPY-UNREVIEWED');
    expect(raw).not.toMatch(/\d{7,}|verified/i);
  });
});
