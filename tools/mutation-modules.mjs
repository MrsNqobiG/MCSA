/**
 * The mutation-testing module map (L85), the changed-files planner (L902) and the verdict rules (L902b, L902c), as a
 * library with no side effects. Imported by tools/mutation-run.mjs (one module at a time), tools/mutation-changed.mjs
 * (only what a unit changed), scripts/audit/ci-pins.mjs (the weekly matrix must list every module) and
 * tests/unit/mutation-changed.test.ts. Each module names the test files that exercise it, directly (import) or through
 * another module (e.g. the lexicon via posts). A module with too few tests listed shows up as survivors, never as a
 * false pass.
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

/**
 * L902c: what a changed path is. Everything that can change behaviour counts, wherever it lives (src, config, static,
 * db, tools, scripts, workflows): only these files carry no behaviour and may change without a mutation run.
 */
const NON_BEHAVIOURAL = /(^|\/)[^/]+\.md$|^docs\/|^handoff\/|^operator\/|^reports\/|^\.gitignore$/;
const UNIT_TESTS = /^tests\/(unit|tier1)\/.+\.(test|spec)\.(ts|js|mjs)$/;
const OTHER_TESTS = /^tests\//; // e2e, screens, fixtures: browser and fixture files, never a Stryker target

/**
 * changed paths → what to run and what cannot be proven.
 * @param {string[]} changed
 * @param {Record<string, { file: string, tests: string[] }>} modules
 * @returns {{ modules: string[], untested: string[], unmappedTests: string[], browserTests: string[], sawBehaviour: boolean }}
 *   modules        keys to run: their file changed, or one of their listed tests changed
 *   untested       behaviour-carrying files no module covers (code outside MODULES, config, static, db, tools, scripts)
 *   unmappedTests  unit/Tier-1 test files no module lists (their strength is never measured)
 *   browserTests   e2e/screens/fixture files: listed, never mutation-testable
 *   sawBehaviour   false only when every changed path is non-behavioural (docs, ledger, handoff, operator, reports)
 */
export function plan(changed, modules) {
  const byFile = new Map(Object.entries(modules).map(([k, m]) => [m.file, k]));
  /** @type {Map<string, string[]>} */
  const byTest = new Map();
  for (const [k, m] of Object.entries(modules)) for (const t of m.tests) byTest.set(t, [...(byTest.get(t) ?? []), k]);
  const keys = new Set(), untested = new Set(), unmappedTests = new Set(), browserTests = new Set();
  let sawBehaviour = false;
  for (const raw of changed) {
    const f = raw.replace(/\\/g, '/').trim();
    if (!f || NON_BEHAVIOURAL.test(f)) continue;
    sawBehaviour = true;
    const k = byFile.get(f);
    if (k) { keys.add(k); continue; }
    const viaTest = byTest.get(f);
    if (viaTest) { for (const x of viaTest) keys.add(x); continue; }
    if (UNIT_TESTS.test(f)) unmappedTests.add(f);
    else if (OTHER_TESTS.test(f)) browserTests.add(f);
    else untested.add(f);
  }
  const sorted = (/** @type {Set<string>} */ s) => [...s].sort();
  return { modules: sorted(keys), untested: sorted(untested), unmappedTests: sorted(unmappedTests), browserTests: sorted(browserTests), sawBehaviour };
}

/**
 * L902b/L902c: every changed path since `base` (committed since the merge-base, uncommitted edits, new untracked files),
 * repo-relative, NUL-separated (-z, so a path with a space, quote or non-ASCII byte is never quoted), and only paths that
 * still exist (a file added in the range and then deleted in the working tree is gone) — EXCEPT a deleted unit/Tier-1
 * test file (L902d): deleting a test a module lists weakens that module, so it is returned and plan() maps it to the
 * module, whose run then fails for the missing test instead of reading "nothing to mutation-test".
 * @param {(args: string[]) => string} git runs git (from the repo root) with these arguments and returns stdout
 * @param {string} base
 * @param {(f: string) => boolean} exists
 * @returns {{ mergeBase: string, changed: string[] }}
 */
export function collectChanged(git, base, exists) {
  const mergeBase = git(['merge-base', base, 'HEAD']).trim();
  /** @param {string[]} a */
  const list = (a) => git(['-c', 'core.quotePath=false', ...a]).split('\0').filter(Boolean);
  const changed = [...new Set([
    ...list(['diff', '--name-only', '-z', '--diff-filter=d', `${mergeBase}...HEAD`]),
    ...list(['diff', '--name-only', '-z', '--diff-filter=d', 'HEAD']),
    ...list(['ls-files', '-z', '--full-name', '--others', '--exclude-standard'])
  ])].filter((f) => exists(f));
  const deletedTests = [
    ...list(['diff', '--name-only', '-z', '--diff-filter=D', `${mergeBase}...HEAD`]),
    ...list(['diff', '--name-only', '-z', '--diff-filter=D', 'HEAD'])
  ].filter((f) => UNIT_TESTS.test(f) && !exists(f));
  return { mergeBase, changed: [...new Set([...changed, ...deletedTests])] };
}

/**
 * A StrykerJS JSON report → its score. A Killed mutant whose reason names a database or infrastructure failure is not a
 * kill: the tests crashed, they did not catch the bug (L902c).
 * @param {{ files?: Record<string, { mutants?: { status: string, statusReason?: string }[] }> }} json
 */
export function score(json) {
  const INFRA = /ECONNREFUSED|ECONNRESET|Connection terminated|too many clients|57P01|53300|ENOSPC|password authentication failed/i;
  let killed = 0, timeout = 0, survived = 0, noCov = 0, errors = 0, infra = 0;
  for (const f of Object.values(json.files ?? {})) for (const m of f.mutants ?? []) {
    if (m.status === 'Killed' && INFRA.test(m.statusReason ?? '')) infra++;
    else if (m.status === 'Killed') killed++; else if (m.status === 'Timeout') timeout++; else if (m.status === 'Survived') survived++;
    else if (m.status === 'NoCoverage') noCov++; else errors++;
  }
  const valid = killed + timeout + survived + noCov + infra;
  return { killed, timeout, survived, noCov, errors, infra, total: valid, score: valid ? Math.round(((killed + timeout) / valid) * 1000) / 10 : null };
}

/**
 * L902b/L902c: the exit code of a changed-files mutation run.
 *   0  nothing behavioural changed; or every changed path is covered by a module that scored at or above its baseline
 *   1  a module scored below its baseline (as it stood at the merge-base), its run failed, or a "kill" was an infra crash
 *   3  NOT PROVEN: behaviour changed that no module covers, a unit/Tier-1 test no module lists, or an UNRATED module
 * @param {{ untested: string[], unmappedTests: string[], sawBehaviour: boolean }} p
 * @param {{ runOk: boolean, unrated: string[] }} r
 * @returns {0 | 1 | 3}
 */
export function verdict(p, r) {
  if (!p.sawBehaviour) return 0;
  if (!r.runOk) return 1;
  if (p.untested.length || p.unmappedTests.length || r.unrated.length) return 3;
  return 0;
}

/**
 * The final line. Never the word "proven": a module-wide score does not prove the changed lines' own mutants were killed.
 * @param {{ sawBehaviour: boolean }} p
 * @param {0 | 1 | 3} code
 */
export function summary(p, code) {
  if (!p.sawBehaviour) return 'NOTHING TO MUTATION-TEST (only docs, ledger, handoff, operator or reports files changed) (exit 0)';
  if (code === 0) return "AT OR ABOVE BASELINE: every changed module scored at or above its measured baseline (module-wide; the changed lines' own mutants are not isolated) (exit 0)";
  if (code === 1) return 'BELOW BASELINE, RUN FAILED, or a kill was an infrastructure crash (exit 1)';
  return 'NOT PROVEN: untested, unmapped or unrated items are listed above (exit 3)';
}
