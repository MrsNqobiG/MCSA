// HP-20..HP-23 Ask an expert: behaviour of the rules module (first drafted by Gemini, batch 02 part 1; the safety-plan half
// of Gemini's file tested a Crisis-team module that is not in this branch and was removed, 19 Dec 2026). The page checks
// at the end are structure greps, not behaviour evidence.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  ASK_EXPERT_CONFIG,
  DEMO_PROS,
  DEMO_QUESTIONS,
  MAX_OPEN_QUESTIONS,
  filterVerifiedPros,
  resolveDefaultProId,
  validateExpertQuestion,
  verifiedCouncilBadge
} from '../../src/lib/ask-expert.js';

describe('Ask an expert rules (HP-20..HP-23)', () => {
  it('allows one open question per type of professional, and again once answered', () => {
    expect(validateExpertQuestion({ proType: 'GP', question: 'Can stress cause chest tightness?', openQuestions: [{ proType: 'GP', status: 'waiting' }] })).toEqual({ ok: false, reason: 'duplicate_pro_type' });
    expect(validateExpertQuestion({ proType: 'GP', question: '  Follow-up on sleep. ', openQuestions: [{ proType: 'GP', status: 'answered' }] })).toEqual({ ok: true, proType: 'GP', question: 'Follow-up on sleep.' });
  });

  it('stops at the configured cap of open questions', () => {
    expect(MAX_OPEN_QUESTIONS).toBe(ASK_EXPERT_CONFIG.maxOpenQuestions);
    const open = (['GP', 'Psychologist', 'Social worker'] as const).map((proType) => ({ proType, status: 'waiting' as const }));
    expect(validateExpertQuestion({ proType: 'Psychiatrist', question: 'Fourth question.', openQuestions: open })).toEqual({ ok: false, reason: 'cap_reached' });
  });

  it('refuses empty, over-long and unknown-type questions', () => {
    expect(validateExpertQuestion({ proType: 'GP', question: '   ', openQuestions: [] })).toEqual({ ok: false, reason: 'empty_question' });
    expect(validateExpertQuestion({ proType: 'GP', question: 'x'.repeat(ASK_EXPERT_CONFIG.maxQuestionLength + 1), openQuestions: [] })).toEqual({ ok: false, reason: 'too_long' });
    expect(validateExpertQuestion({ proType: '', question: 'Hi', openQuestions: [] })).toEqual({ ok: false, reason: 'invalid_pro_type' });
  });

  it('filters to men only when asked, pre-picks a still-listed pro, and names the council', () => {
    const men = filterVerifiedPros(DEMO_PROS, { preferMan: true });
    expect(men.showsWaitNote).toBe(true);
    expect(men.pros.every((p) => p.gender === 'man')).toBe(true);
    expect(filterVerifiedPros(DEMO_PROS).pros).toHaveLength(DEMO_PROS.length);
    expect(resolveDefaultProId(DEMO_PROS, 'pro-sw-1')).toBe('pro-sw-1');
    expect(resolveDefaultProId(DEMO_PROS, 'missing-id')).toBe(DEMO_PROS[0].id);
    expect(resolveDefaultProId([], null)).toBe('');
    expect(verifiedCouncilBadge({ proType: 'GP' })).toBe('Verified (HPCSA)');
    expect(verifiedCouncilBadge({ proType: 'Social worker' })).toBe('Verified (SACSSP)');
  });

  it('demo data is synthetic: every demo name carries _demo', () => {
    for (const p of DEMO_PROS) expect(p.name).toMatch(/_demo$/);
    for (const q of DEMO_QUESTIONS) expect(q.proName).toMatch(/_demo$/);
  });

  it('pages: help first outside the shell, a screen code, demo label, and Send held until the code runs', () => {
    const pages = { 'HP-20': 'src/routes/ask-expert/+page.svelte', 'HP-21': 'src/routes/ask-expert/sent/+page.svelte', 'HP-22': 'src/routes/ask-expert/[id]/+page.svelte', 'HP-23': 'src/routes/ask-expert/mine/+page.svelte' };
    for (const [code, file] of Object.entries(pages)) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src.indexOf('<HelpLink />')).toBeGreaterThan(-1);
      expect(src.indexOf('<HelpLink />')).toBeLessThan(src.indexOf('<LookPage>'));
      expect(src).toContain(`data-screen-code="${code}"`);
      expect(src).toMatch(/not connected/i);
      expect(src).not.toMatch(/toast\(/);
    }
    expect(fs.readFileSync(pages['HP-20'], 'utf8')).toContain('disabled={!mounted}');
  });
});
