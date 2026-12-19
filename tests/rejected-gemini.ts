// Corrector B (gemini/crisis-fix-tests, 19 Dec 2026): what the Crisis and security triage REJECTED from Gemini batches
// 00-28, read from review/crisis-triage.md itself, so the guard and the triage can never drift apart. Shared by
// tests/tier1/gc1-rejected-gemini.test.ts and tests/e2e/gc1-help-adversarial.spec.ts.
//
// Why: the tester's guard checked 23 hand-typed paths. Dropped back in one at a time, 53 of the 77 rejected Gemini
// files that still exist in the inbox came back with that guard green (among them the admin helplines editor — a
// second source of crisis numbers — step-up-guard, the clinical-store migration 002 and every six-store API route),
// and a rejected file under a new name was never caught at all.
import fs from 'node:fs';
import path from 'node:path';

const TRIAGE = 'review/crisis-triage.md';

/** Every repo path the triage lists in a "## Rejected" section (first column), with the batch-test range expanded. */
export function rejectedPaths(): string[] {
  const md = fs.readFileSync(TRIAGE, 'utf8');
  const out = new Set<string>();
  let inRejected = false;
  for (const line of md.split('\n')) {
    if (line.startsWith('## ')) inRejected = /^## Rejected\b/.test(line);
    if (!inRejected || !line.startsWith('| `')) continue;
    const cell = line.split('|')[1];
    const ticks = [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    if (cell.includes('…')) {
      // "`tests/unit/batch-23-part1.test.ts` … `batch-27-part2.test.ts` (10 files)"
      const a = ticks[0].match(/^(.*batch-)(\d+)-part(\d)\.test\.ts$/);
      const b = ticks[1].match(/batch-(\d+)-part(\d)\.test\.ts$/);
      if (!a || !b) throw new Error(`rejected-gemini: cannot expand the range in: ${line}`);
      for (let n = Number(a[2]); n <= Number(b[1]); n++) for (const p of [1, 2]) out.add(`${a[1]}${n}-part${p}.test.ts`);
      continue;
    }
    for (const t of ticks) if (t.includes('/')) out.add(t.replace(/\s*\(.*\)$/, ''));
  }
  if (out.size < 60) throw new Error(`rejected-gemini: only ${out.size} paths parsed from ${TRIAGE} — has its layout changed?`);
  return [...out].sort();
}

/**
 * Rejected Gemini paths that exist here on purpose because OUR file has the same name (the triage says ours is kept).
 * For these the path check cannot work; the content markers below still catch Gemini's version coming back.
 */
export const KEPT_OURS: Record<string, string> = {
  'src/routes/api/checkin/+server.ts': 'triage: "Ours is kept, unchanged" (consent-gated storeCheckin)',
  'src/lib/mockup-runtime/wire.js': 'triage: rejected for the A8 part only; the file is ours'
};

/** Route URL of a rejected page/endpoint path, e.g. src/routes/help/care/close/+page.svelte -> /help/care/close. */
export function routeOf(p: string): string | null {
  const m = p.match(/^src\/routes(\/.*)?\/\+(page|server)\.(svelte|ts|js)$/);
  return m ? (m[1] ?? '/') : null;
}

/**
 * Identifiers found in the rejected Gemini files (inbox `origin/inbox/gemini-batches-00-28`, extracted 19 Dec) and in
 * NO file of this branch. Any of them turning up anywhere in src/db/tools/scripts/tests/config means rejected code came
 * back, whatever the file is called. Never add a word our own code uses.
 */
export const GEMINI_MARKERS = [
  // six-store layer (batches 23-28)
  'six-store-guard', 'assertStoreAccess', 'resolveSessionActor', 'assertRoleScope', 'member-core-store',
  'admin-governance-store', 'mod-ops-store', 'research-custodian-store', 'six-store-audit-runner', 'hooks-pipeline',
  'mcsa_auth_rw', 'mcsa_ops_rw', 'mcsa_clinical_rw', 'mcsa_research_ro', 'mcsa_custodian_rw', 'mcsa_audit_append',
  'step_up_tokens', 'consumeStepUpToken', 'appendAuditEvent', 'verifyAuditChain', 'research_custodian',
  'helpAlwaysOnline', 'RATE_LIMIT_POLICIES',
  // help and crisis screens (batch 01 and overlaps)
  'buildSmsHref', 'hasHeavyWordsInText', 'validateCareMessage', 'validateCallbackNumber', 'validateOneTimeLocation',
  'resolveCareThreadState', 'resolveHeldPostState', 'resolveGbvVariant', 'validateHelplineDialCheck', 'recordDialCheck',
  'secondLookRequested', 'showCounsellorAsk', 'openCareThread', 'callNetLabel', 'data-request-state'
];

/** Dead or rejected link targets Gemini's pages pointed at (beside every rejected route itself). */
export const DEAD_LINKS = ['/net/call', '/help/safety-plan', '/safety-plan', '/settings/contact', '/better-man'];

const SCAN_DIRS = ['src', 'db', 'tools', 'scripts', 'tests', 'config'];
const SELF = path.normalize('tests/rejected-gemini.ts');

/** Every text file under the scanned folders (untracked ones too: a file copied back in is caught before a commit). */
export function scannedFiles(): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|js|mjs|cjs|svelte|sql|json|html|md)$/.test(e.name) && path.normalize(p) !== SELF) out.push(p);
    }
  };
  for (const d of SCAN_DIRS) walk(d);
  return out;
}
