import { describe, it, expect } from 'vitest';
import governance from '../../config/ai-governance.v0.json';
// @ts-expect-error plain JS module
import { checkAiGate } from '../../src/lib/ai-governance.js';
// @ts-expect-error plain JS module
import { contentHash } from '../../src/lib/clinical-signature.js';

/**
 * L75 — the legal gate (operator/OPERATOR_AI_v1.md: no real person's content reaches an AI provider
 * until a lawyer's sign-off is recorded). Written before the code that reads it.
 */
const signedCopy = () => {
  const g = structuredClone(governance) as Record<string, any>;
  g.legal = { ...g.legal, s72Basis: 'SYNTHETIC TEST — not a legal basis', operatorAgreementRef: 'TEST-OA-1', piaRef: 'TEST-PIA-1', privacyNoticeRef: 'TEST-PN-1', dataRetentionAtProvider: 'TEST-RET-1' };
  g.signature = { signedBy: 'Synthetic Lawyer (test)', registration: 'TEST 0000', signedAt: '2026-10-01', contentHash: contentHash(g) };
  return g;
};

describe('AI legal gate (L75)', () => {
  it('the shipped file is UNSIGNED, and live refuses to start on it', () => {
    expect(checkAiGate('off', governance, 'anthropic').signoff.state).toBe('unsigned');
    expect(() => checkAiGate('live', governance, 'anthropic')).toThrow(/REFUSING TO START: AI_MODE=live needs the lawyer's recorded sign-off/);
  });

  it('off and synthetic start without a sign-off (synthetic never sends real content — enforced where content is chosen)', () => {
    expect(checkAiGate('off', governance, 'anthropic').mode).toBe('off');
    expect(checkAiGate('synthetic', governance, 'fake').mode).toBe('synthetic');
  });

  it('a complete, intact sign-off lets live start', () => {
    expect(checkAiGate('live', signedCopy(), 'anthropic').signoff.state).toBe('signed');
  });

  it('an edit after signing voids it (e.g. widening the data sent)', () => {
    const g = signedCopy();
    g.scope.dataSent = 'the post text AND the handle';
    expect(() => checkAiGate('live', g, 'anthropic')).toThrow(/content changed after signing/);
  });

  it('a signature without every legal reference still refuses', () => {
    const g = signedCopy();
    g.legal.privacyNoticeRef = null;
    g.signature.contentHash = contentHash(g); // re-signed over the gap — still refused
    expect(() => checkAiGate('live', g, 'anthropic')).toThrow(/missing: privacyNoticeRef/);
  });

  it('live never runs with the fake test provider', () => {
    expect(() => checkAiGate('live', signedCopy(), 'fake')).toThrow(/fake provider exists for tests only/);
  });
});
