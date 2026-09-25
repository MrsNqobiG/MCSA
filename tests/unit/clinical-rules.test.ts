import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JS module shared with tools/sign-clinical.mjs
import { contentHash, ruleSetState, checkClinicalRules, canonical, CLINICAL_FILES } from '../../src/lib/clinical-signature.js';
import lexicon from '../../config/lexicon.v1.json';
import triage from '../../config/triage.v0.json';
import gbv from '../../config/gbv.v0.json';

/**
 * ST3 (staff-trust addendum v1): production start with an unsigned file fails; with a tampered signed
 * file fails; with valid signatures succeeds. A demo build starts and says the rules are unsigned.
 * Synthetic signatures only — no real clinician's name or registration appears anywhere.
 */
const sign = (ruleSet: Record<string, unknown>) => {
  const s = { ...ruleSet, status: 'CLINICIAN-SIGNED' };
  return { ...s, signature: { signedBy: 'Synthetic Clinician (test)', registration: 'TEST-0000', signedAt: '2026-09-25', contentHash: contentHash(s) } };
};
const shipped = () => [
  { file: 'config/lexicon.v1.json', ruleSet: lexicon },
  { file: 'config/triage.v0.json', ruleSet: triage },
  { file: 'config/gbv.v0.json', ruleSet: gbv }
];

describe('signed clinical rules (ST3)', () => {
  it('the three clinical files are the ones the gate checks, and each ships unsigned', () => {
    expect(CLINICAL_FILES).toEqual(shipped().map((s) => s.file));
    for (const { ruleSet } of shipped()) expect(ruleSetState(ruleSet).state).toBe('unsigned');
  });

  it('production start with an unsigned file fails, and names the file', () => {
    expect(() => checkClinicalRules('enforce', shipped())).toThrow(/REFUSING TO START.*config\/lexicon\.v1\.json \(unsigned\)/);
  });

  it('production start with a tampered signed file fails — one changed threshold is enough', () => {
    const signed = sign(triage as Record<string, unknown>);
    const tampered = { ...signed, tier1TimeoutSeconds: (triage as { tier1TimeoutSeconds: number }).tier1TimeoutSeconds + 1 };
    expect(ruleSetState(tampered)).toEqual({ state: 'tampered', reason: 'content changed after signing' });
    const sets = [{ file: 'config/lexicon.v1.json', ruleSet: sign(lexicon) }, { file: 'config/triage.v0.json', ruleSet: tampered }, { file: 'config/gbv.v0.json', ruleSet: sign(gbv) }];
    expect(() => checkClinicalRules('enforce', sets)).toThrow(/config\/triage\.v0\.json \(tampered: content changed after signing\)/);
    // an incomplete signature is not a signature
    const partial = { ...sign(lexicon), signature: { signedBy: 'x', registration: '', signedAt: '2026-09-25', contentHash: 'x' } };
    expect(ruleSetState(partial).state).toBe('tampered');
  });

  it('production start with valid signatures succeeds; key order never changes the hash', () => {
    const sets = shipped().map(({ file, ruleSet }) => ({ file, ruleSet: sign(ruleSet as Record<string, unknown>) }));
    const res = checkClinicalRules('enforce', sets);
    expect(res.unsigned).toBe(false);
    expect(res.report.every((r: { state: string }) => r.state === 'signed')).toBe(true);
    expect(canonical({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(canonical({ a: [{ c: 3, d: 2 }], b: 1 }));
  });

  it('a demo build starts with unsigned rules and reports them for the staff banner', () => {
    const res = checkClinicalRules('demo', shipped());
    expect(res.unsigned).toBe(true);
    expect(res.report.map((r: { state: string }) => r.state)).toEqual(['unsigned', 'unsigned', 'unsigned']);
  });
});
