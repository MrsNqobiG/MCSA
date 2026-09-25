/**
 * ST3 (staff-trust addendum v1) — signed clinical rules. Plain JS, shared by the server gate and the
 * signing tool (tools/sign-clinical.mjs), so both compute the SAME hash.
 *
 * A signature is a RECORDED ATTESTATION, not cryptographic signing: a clinician's name, registration
 * number and date, plus the sha256 of the exact rule content they read. Any change to the content —
 * a phrase, a threshold, a timeout — changes the hash and so invalidates the signature. Cryptographic
 * signing is a later decision (said in the honesty report).
 */
import { createHash } from 'node:crypto';

/** The rule sets that are clinical parameters. Adding a clinical file means adding it here. */
export const CLINICAL_FILES = ['config/lexicon.v1.json', 'config/triage.v0.json', 'config/gbv.v0.json'];

/** Key order never changes the hash: objects are serialised with sorted keys, recursively. */
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

/** sha256 of the rule set WITHOUT its signature block (and without the status line the signing tool writes). */
export function contentHash(ruleSet) {
  // eslint-disable-next-line no-unused-vars
  const { signature, status, ...content } = ruleSet ?? {};
  return createHash('sha256').update(canonical(content)).digest('hex');
}

/**
 * The state of one rule set:
 *  - 'unsigned' — no signature block (the shipped state of every file today)
 *  - 'tampered' — a signature exists but the content no longer matches what was signed, or it is incomplete
 *  - 'signed'   — complete signature whose hash matches the content
 */
export function ruleSetState(ruleSet) {
  const sig = ruleSet?.signature;
  if (!sig) return { state: 'unsigned' };
  const complete = ['signedBy', 'registration', 'signedAt', 'contentHash'].every((k) => typeof sig[k] === 'string' && sig[k].trim());
  if (!complete) return { state: 'tampered', reason: 'incomplete signature' };
  if (sig.contentHash !== contentHash(ruleSet)) return { state: 'tampered', reason: 'content changed after signing' };
  return { state: 'signed', signedBy: sig.signedBy, signedAt: sig.signedAt };
}

/**
 * The production gate. mode 'enforce' refuses (throws) unless every rule set is signed and intact;
 * mode 'demo' never refuses and reports which sets are unsigned, for the staff-screen banner.
 * @param {'enforce' | 'demo'} mode
 * @param {{ file: string, ruleSet: any }[]} sets
 */
export function checkClinicalRules(mode, sets) {
  const report = sets.map(({ file, ruleSet }) => ({ file, version: ruleSet?.version ?? null, ...ruleSetState(ruleSet) }));
  const bad = report.filter((r) => r.state !== 'signed');
  if (mode === 'enforce' && bad.length) {
    throw new Error(`REFUSING TO START: clinical rules are not signed by a clinician — ${bad.map((b) => `${b.file} (${b.state}${b.reason ? ': ' + b.reason : ''})`).join('; ')}. ` +
      'Production requires CLINICIAN-SIGNED rules (staff-trust addendum ST3). A demo build sets CLINICAL_RULES_MODE=demo.');
  }
  return { mode, report, unsigned: bad.length > 0 };
}
