/**
 * The mutation-testing module map (L85) and the changed-files planner (L902), as a library with no side effects:
 * imported by tools/mutation-run.mjs (one module at a time), tools/mutation-changed.mjs (only what a unit changed)
 * and tests/unit/mutation-changed.test.ts. Each module names the test files that exercise it, directly (import) or
 * through another module (e.g. the lexicon via posts). A module with too few tests listed shows up as survivors,
 * never as a false pass.
 */

/** @param {string} f */
const T = (f) => `tests/tier1/${f}.test.ts`;
/** @param {string} f */
const U = (f) => `tests/unit/${f}.test.ts`;

/** @type {Record<string, { file: string, tests: string[] }>} */
export const MODULES = {
  lexicon: { file: 'src/lib/lexicon.js', tests: [T('crisis-spine'), T('gbv'), T('ai-moderation'), T('rights-checkin'), U('clinical-rules')] },
  'ai-governance': { file: 'src/lib/ai-governance.js', tests: [U('ai-gate')] },
  'clinical-signature': { file: 'src/lib/clinical-signature.js', tests: [U('ai-gate'), U('clinical-rules'), U('clinical-gate-env')] },
  triage: { file: 'src/lib/server/triage.ts', tests: [T('crisis-spine'), T('claim-lease'), T('crisis-ticket-model'), T('sweep-backlog'), T('audit-failopen'), T('rights-checkin')] },
  checkin: { file: 'src/lib/server/checkin.ts', tests: [T('rights-checkin'), T('offline-queue'), T('identity-consent')] },
  crypto: { file: 'src/lib/server/crypto.ts', tests: [T('mcs2-format'), T('crisis-spine'), T('rights-checkin'), T('dm')] },
  authz: { file: 'src/lib/server/authz.ts', tests: [T('staff-authz'), T('mfa')] },
  auth: { file: 'src/lib/server/auth.ts', tests: [T('identity-consent'), T('mfa'), T('passkeys'), T('staff-authz'), T('recovery-feed')] },
  mfa: { file: 'src/lib/server/mfa.ts', tests: [T('mfa'), T('passkeys'), U('mfa-limit')] },
  passkeys: { file: 'src/lib/server/passkeys.ts', tests: [T('passkeys')] },
  identity: { file: 'src/lib/server/identity.ts', tests: [T('identity-consent'), T('rights-checkin'), T('recovery-feed'), T('crisis-spine'), T('staff-authz')] },
  'moderation-assist': { file: 'src/lib/server/ai/moderation-assist.ts', tests: [T('ai-moderation')] }
};

const SRC = /^src\/.+\.(ts|js|mjs|svelte)$/;
const NOT_SRC = /\.(test|spec)\.(ts|js)$|\.d\.ts$/;

/**
 * changed paths + module map → { modules: keys to run (sorted, unique), untested: changed source files with no module }
 * @param {string[]} changed
 * @param {Record<string, { file: string, tests: string[] }>} modules
 * @returns {{ modules: string[], untested: string[] }}
 */
export function plan(changed, modules) {
  const byFile = new Map(Object.entries(modules).map(([k, m]) => [m.file, k]));
  const keys = new Set();
  const untested = new Set();
  for (const raw of changed) {
    const f = raw.replace(/\\/g, '/').trim();
    if (!SRC.test(f) || NOT_SRC.test(f)) continue;
    const k = byFile.get(f);
    if (k) keys.add(k); else untested.add(f);
  }
  return { modules: [...keys].sort(), untested: [...untested].sort() };
}
