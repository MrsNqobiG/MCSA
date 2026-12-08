// R10 (class A): the consent screens A2/A2b were restyled to the website look. This guards that the restyle changed only
// the look, never a word: every literal consent string and the help-path escape must still be present, verbatim. The
// data-bound text (v.popiaLead, v.popiaSections, …) comes from the view model, which the screens do not alter.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

// Strip the screens' own header comments BEFORE asserting: each comment repeats the guarded strings verbatim, so without
// this the guard is tautological — it would pass even if the real control (e.g. the goHelp help-escape button) were deleted,
// as long as the descriptive comment stayed. Stripping `<!-- … -->` leaves only the rendered markup, so a deleted LOCKED
// help line or wording now fails the test. (quality-gate F2, 21 Nov.)
const stripComments = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '');
const popia = stripComments(fs.readFileSync('src/lib/screens/PopiaScreen.svelte', 'utf8'));
const consent = stripComments(fs.readFileSync('src/lib/screens/ConsentScreen.svelte', 'utf8'));
const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');

describe('A2 informed consent: wording and the help escape, unchanged', () => {
  for (const w of [
    'Informed consent · POPIA',
    'Before you come in, read this.',
    'Not now — just show me the help numbers', // CLAUDE.md §2: "Not now — just show me the help numbers" must always work
  ]) it(`keeps: ${w}`, () => expect(popia).toContain(w));
  it('the help escape keeps its goHelp handler', () => expect(popia).toContain('data-action="goHelp"'));
  it('the continue and each consent binding are kept', () => {
    for (const b of ['{v.popiaLead}', '{v.popiaFooter}', '{v.popiaCta}', 'v.popiaSections', 'v.popiaChecks', 'data-action="popiaContinue"', 'data-action="pc.toggle"']) expect(popia, b).toContain(b);
  });
});

describe('A2b your data, your call: wording unchanged', () => {
  for (const w of [
    'Your data. Your call.',
    'You said yes to the basics. These four are extra, and each one is yours to switch.',
    'Turning everything off never closes the help pathway.',
    'What each one means',
    "Sharp. Let's set you up",
  ]) it(`keeps: ${w}`, () => expect(consent).toContain(w));
  it('the four switches keep their toggle handler and switch role', () => {
    expect(consent).toContain('data-action="c.toggle"');
    expect(consent).toContain('role="switch"');
  });
  it('the set-up button keeps goAvatar', () => expect(consent).toContain('data-action="goAvatar"'));
});

// U12 (operator 8 Dec): "What each one means" opens a plain explainer built only from words already shown — the switches'
// own title and line, and the A2 notice through the same bindings A2 uses. Nothing retyped here, so nothing can drift.
describe('A2b explainer: only the words already shown', () => {
  it('the link is a real control now, not href="#"', () => {
    expect(consent).not.toContain('href="#"');
    expect(consent).toContain('data-action="consentExplain"');
  });
  it('each switch is explained by its own title and line, and the notice by the A2 bindings', () => {
    for (const b of ['{c.title}', '{c.sub}', '{v.popiaLead}', '{ps.title}', '{ps.body}', '{v.popiaFooter}', 'v.popiaSections']) expect(consent, b).toContain(b);
  });
  it('the only new words are the three labels, from config, marked COPY-UNREVIEWED and LAWYER-UNSIGNED', async () => {
    const copy = (await import('../../config/copy-overrides.v0.json')).default.additions as Record<string, { value: string; status: string }>;
    for (const k of ['consentExplainIntro', 'consentNoticeShow', 'consentNoticeHide']) {
      expect(copy[k].status, k).toMatch(/COPY-UNREVIEWED/);
      expect(copy[k].status, k).toMatch(/LAWYER-UNSIGNED/);
      expect(consent, k).toContain(`C.${k}.value`);
    }
  });
});

describe('both consent screens are drawn by Phone.svelte through the seam', () => {
  it('each is imported and placed once', () => {
    for (const c of ['PopiaScreen', 'ConsentScreen']) {
      expect(phone, c).toContain(`import ${c} from '../screens/${c}.svelte';`);
      expect(phone.split(`<${c} {v} />`).length - 1, c).toBe(1);
    }
  });
});

// R10/L705 regression guard (23 Nov): the A2 CTA's inactive-state flag v.popiaOk MUST live in the override layer
// (wire.js), never in the generated logic.js — convert-mockup regenerates logic.js and silently wiped an earlier
// edit there, leaving the continue button permanently aria-disabled. This pins it where it survives regeneration.
describe('A2 inactive-CTA flag survives regeneration (lives in wire.js, not generated logic.js)', () => {
  const wire = fs.readFileSync('src/lib/mockup-runtime/wire.js', 'utf8');
  const logic = fs.readFileSync('src/lib/mockup/logic.js', 'utf8');
  it('wire.js derives v.popiaOk from the ticked boxes', () => {
    expect(wire).toMatch(/v\.popiaOk\s*=/);
    expect(wire).toContain("pc.boxBg !== 'var(--t-surface)'");
  });
  it('PopiaScreen gates the CTA look on v.popiaOk (aria-disabled + inactive)', () => {
    expect(popia).toContain('aria-disabled={!v.popiaOk}');
    expect(popia).toContain('class:inactive={!v.popiaOk}');
  });
  it('the inactive CTA suppresses the press animation (no transform on a dead tap)', () => {
    // 7 Nov "leave no doubt": the greyed CTA must not animate when tapped while inactive.
    expect(popia).toMatch(/\.lk-btn\.inactive:active\s*\{[^}]*transform:\s*none/);
  });
  it('the generated logic.js still gates popiaContinue on all three boxes', () => {
    expect(logic).toContain('const popiaOk = s.popia.every(Boolean)');
    expect(logic).toMatch(/popiaContinue:\s*\(\)=>\{\s*if\(popiaOk\)/);
  });
});
