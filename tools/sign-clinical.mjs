#!/usr/bin/env node
/**
 * sign-clinical.mjs — ST3. Records a clinician's attestation on ONE clinical rule set. The operator runs
 * it after a clinician has read the file; the build never signs. It writes status CLINICIAN-SIGNED and a
 * signature block whose contentHash is the sha256 of exactly what was read (src/lib/clinical-signature.js).
 * Editing the file afterwards invalidates the signature, and a production start then refuses.
 *
 *   node tools/sign-clinical.mjs config/triage.v0.json "<clinician name>" "<registration number>" [YYYY-MM-DD]
 *   node tools/sign-clinical.mjs --check        (prints the state of every clinical file; changes nothing)
 *
 * A signature is a recorded attestation, not cryptographic signing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { contentHash, ruleSetState, CLINICAL_FILES } from '../src/lib/clinical-signature.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

if (process.argv[2] === '--check' || !process.argv[2]) {
  for (const f of CLINICAL_FILES) {
    const s = ruleSetState(read(f));
    console.log(`${f.padEnd(28)} ${s.state}${s.reason ? ' — ' + s.reason : ''}${s.signedBy ? ` — ${s.signedBy}, ${s.signedAt}` : ''}`);
  }
  process.exit(0);
}

const [file, signedBy, registration, date] = process.argv.slice(2);
if (!CLINICAL_FILES.includes(file)) { console.error(`Not a clinical rule set: ${file}. One of: ${CLINICAL_FILES.join(', ')}`); process.exit(2); }
if (!signedBy?.trim() || !registration?.trim()) { console.error('A signature needs the clinician\'s name and registration number.'); process.exit(2); }
const signedAt = date ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(signedAt)) { console.error('Date must be YYYY-MM-DD.'); process.exit(2); }

const ruleSet = { ...read(file), status: 'CLINICIAN-SIGNED' };
delete ruleSet.signature;
ruleSet.signature = { signedBy: signedBy.trim(), registration: registration.trim(), signedAt, contentHash: contentHash(ruleSet) };
fs.writeFileSync(path.join(ROOT, file), JSON.stringify(ruleSet, null, 2) + '\n');
console.log(`${file}: signed by ${ruleSet.signature.signedBy} on ${signedAt} (hash ${ruleSet.signature.contentHash.slice(0, 12)}…). Any later edit invalidates it.`);
