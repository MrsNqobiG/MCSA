import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { canonical, checkClinicalRules, CLINICAL_FILES, contentHash, ruleSetState } from '../../src/lib/clinical-signature.js';
import { checkAiGate } from '../../src/lib/ai-governance.js';

/**
 * L804: every way a sign-off can be missing, half done or out of date, for the clinical rules and for AI. In the modes that
 * need one, the app must refuse to start, and say what is missing. Every name and reference here is made up for the test.
 */
type Rules = Record<string, any>;
const sign = (content: Rules): Rules => ({ ...content, signature: { signedBy: 'Synthetic Clinician (test)', registration: 'TEST 0000', signedAt: '2026-12-26', contentHash: contentHash(content) } });
const message = (f: () => unknown) => { try { f(); } catch (e) { return (e as Error).message; } return 'STARTED'; };

describe('what is signed', () => {
  it('the words the signature covers are written one way, whatever order the file has them in', () => {
    expect(canonical({ b: [1, 'two', { d: null, c: true }], a: {} })).toBe('{"a":{},"b":[1,"two",{"c":true,"d":null}]}');
    expect([canonical([]), canonical(null), canonical('x'), canonical(0), canonical(undefined)]).toEqual(['[]', 'null', '"x"', '0', 'undefined']);
    expect(canonical([2, 1])).not.toBe(canonical([1, 2])); // the order of a list is part of what it says
  });

  it('the hash is the plain sha256 of those words, without the signature and the status line', () => {
    const plain = createHash('sha256').update('{"a":1}').digest('hex');
    expect(contentHash({ a: 1 })).toBe(plain);
    expect(contentHash({ a: 1, status: 'any', signature: { signedBy: 'any' } })).toBe(plain);
    for (const none of [null, undefined]) expect(contentHash(none)).toBe(createHash('sha256').update('{}').digest('hex'));
  });

  it('the files a clinician signs, all of them there', () => {
    expect(CLINICAL_FILES).toEqual(['config/lexicon.v2.json', 'config/triage.v0.json', 'config/gbv.v0.json']);
    for (const f of CLINICAL_FILES) expect(fs.existsSync(f), f).toBe(true);
  });
});

describe('is it signed', () => {
  it('no signature, no file: unsigned', () => {
    for (const none of [{ a: 1 }, { a: 1, signature: null }, null, undefined]) expect(ruleSetState(none)).toEqual({ state: 'unsigned' });
  });

  it('complete and unchanged: signed, by whom and when', () => {
    expect(ruleSetState(sign({ a: 1 }))).toEqual({ state: 'signed', signedBy: 'Synthetic Clinician (test)', signedAt: '2026-12-26' });
  });

  it('any of the four parts missing, blank or not words: not signed', () => {
    for (const part of ['signedBy', 'registration', 'signedAt', 'contentHash']) for (const bad of [undefined, null, '', '   ', 7]) {
      const r = sign({ a: 1 });
      r.signature[part] = bad;
      expect(ruleSetState(r), `${part}: ${bad}`).toEqual({ state: 'tampered', reason: 'incomplete signature' });
    }
  });

  it('one word changed after signing: not signed', () => {
    expect(ruleSetState({ ...sign({ a: 1, b: 'x' }), b: 'y' })).toEqual({ state: 'tampered', reason: 'content changed after signing' });
  });
});

describe('may the app start on these clinical rules', () => {
  const good = { file: 'good.json', ruleSet: sign({ version: 'v1' }) }, bare = { file: 'bare.json', ruleSet: { a: 1 } }, changed = { file: 'changed.json', ruleSet: { ...sign({ version: 'v2', a: 1 }), a: 2 } };

  it('all signed: it starts, and says who signed', () => {
    for (const mode of ['enforce', 'demo'] as const) expect(checkClinicalRules(mode, [good])).toEqual({ mode, unsigned: false,
      report: [{ file: 'good.json', version: 'v1', state: 'signed', signedBy: 'Synthetic Clinician (test)', signedAt: '2026-12-26' }] });
  });

  it('one not signed is enough to refuse, and every one that is not is named, with why', () => {
    expect(message(() => checkClinicalRules('enforce', [good, bare, changed]))).toBe('REFUSING TO START: clinical rules are not signed by a clinician — ' +
      'bare.json (unsigned); changed.json (tampered: content changed after signing). ' +
      'Production requires CLINICIAN-SIGNED rules (staff-trust addendum ST3). A demo build sets CLINICAL_RULES_MODE=demo.');
  });

  it('the demo starts and says they are not signed', () => {
    expect(checkClinicalRules('demo', [good, bare, changed, { file: 'gone.json', ruleSet: null }])).toMatchObject({ mode: 'demo', unsigned: true, report: [
      { file: 'good.json', state: 'signed' }, { file: 'bare.json', version: null, state: 'unsigned' }, { file: 'changed.json', version: 'v2', state: 'tampered' }, { file: 'gone.json', version: null, state: 'unsigned' }] });
  });
});

describe('may AI see what real men write', () => {
  const FIELDS = ['s72Basis', 'operatorAgreementRef', 'piaRef', 'privacyNoticeRef', 'dataRetentionAtProvider'];
  const legal = () => Object.fromEntries(FIELDS.map((f) => [f, 'TEST ' + f])) as Rules;
  const refusal = (why: string) => `REFUSING TO START: AI_MODE=live needs the lawyer's recorded sign-off in config/ai-governance.v0.json (signature: ${why}). ` +
    'Until then run AI_MODE=synthetic (synthetic content only) or off.';

  it('signed, with every legal reference: yes', () => {
    expect(checkAiGate('live', sign({ legal: legal() }), 'anthropic')).toEqual({ mode: 'live', provider: 'anthropic', signoff: { state: 'signed', signedBy: 'Synthetic Clinician (test)', signedAt: '2026-12-26' } });
  });

  it('any one legal reference missing, blank or not words: no, and it is named, even when the file was signed that way', () => {
    for (const f of FIELDS) for (const bad of [undefined, null, '', '   ', 7]) {
      const l = legal(); if (bad === undefined) delete l[f]; else l[f] = bad;
      expect(message(() => checkAiGate('live', sign({ legal: l }), 'anthropic')), `${f}: ${bad}`).toBe(refusal(`signed; missing: ${f}`));
    }
  });

  it('every reference but no signature, a signature no longer true, or no file at all: no', () => {
    expect(message(() => checkAiGate('live', { legal: legal() }, 'anthropic'))).toBe(refusal('unsigned'));
    expect(message(() => checkAiGate('live', { ...sign({ legal: legal(), a: 1 }), a: 2 }, 'anthropic'))).toBe(refusal('tampered — content changed after signing'));
    for (const none of [null, undefined, {}]) expect(message(() => checkAiGate('live', none, 'anthropic'))).toBe(refusal(`unsigned; missing: ${FIELDS.join(', ')}`));
  });

  it('the pretend provider never answers for a real man, signed or not', () => {
    for (const g of [sign({ legal: legal() }), null]) expect(message(() => checkAiGate('live', g, 'fake'))).toBe("REFUSING TO START: AI_MODE=live with AI_PROVIDER=fake. The fake provider exists for tests only and never answers for a real man's content.");
  });

  it('off and made-up content start without a signature, and say so', () => {
    for (const mode of ['off', 'synthetic'] as const) for (const provider of ['anthropic', 'fake'] as const) expect(checkAiGate(mode, null, provider)).toEqual({ mode, provider, signoff: { state: 'unsigned' } });
  });
});
