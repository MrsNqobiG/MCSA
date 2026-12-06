#!/usr/bin/env node
/**
 * mutation-check — audit plan v3 U31 "test effectiveness" (L68). F-001 showed a Tier-1 test can pass
 * while protecting nothing. This deliberately breaks the safety-critical code ONE fault at a time
 * (each an exact, single-place text substitution a plausible bug would make), runs the Tier-1 tests
 * that are meant to catch it, and records whether they did. A fault the tests do not notice is a
 * SURVIVOR: a gap in the tests, reported, never hidden.
 *
 * Hand-rolled on purpose (no mutation-testing dependency — CLAUDE.md §12.3). It catches only the
 * faults listed below; a clean report means "these 20 faults are caught", not "the tests are complete".
 *
 * Safety: refuses to run if any target file has uncommitted changes; restores every file after each
 * mutant AND on exit/interrupt; runs the suite unmutated first (a red baseline would fake kills).
 * Needs the local database env (the same as the Tier-1 suite). Writes docs/demo/mutation-report.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SUITE = ['crisis-spine', 'claim-lease', 'sweep-backlog', 'staff-authz', 'experts', 'mfa', 'identity-consent', 'rights-checkin', 'gbv', 'offline-queue']
  .map((n) => `tests/tier1/${n}.test.ts`);

/** id, file, find (must occur exactly once), replace, what a real bug like this would do */
const MUTANTS = [
  ['T1', 'src/lib/server/triage.ts', "if (source === 'help' && hint === 'not_safe') return d.help_not_safe;", "if (source === 'help' && hint === 'not_safe') return 2;", '"I\'m not safe" is no longer Tier 1'],
  ['T2', 'src/lib/server/triage.ts', "isTier1 ? 'broadcast' : 'open'", "'open'", 'a Tier-1 ticket is never broadcast'],
  ['T3', 'src/lib/server/triage.ts', "WHERE id = $1 AND status IN ('open','broadcast','fallback')", "WHERE id = $1 AND status IN ('open','broadcast','fallback','claimed')", 'a second expert can steal a claimed ticket'],
  ['T4', 'src/lib/server/triage.ts', 'lease_until = CASE WHEN severity_tier = 1 THEN now() + make_interval(secs => $3) ELSE NULL END', 'lease_until = NULL', 'a Tier-1 claim carries no lease'],
  ['T5', 'src/lib/server/triage.ts', "WHERE id = $1 AND status = 'claimed' AND claimed_by = $2", "WHERE id = $1 AND status = 'claimed' AND $2::uuid IS NOT NULL", 'anyone can renew another expert\'s lease'],
  ['T6', 'src/lib/server/triage.ts', "WHERE status = 'broadcast' AND timeout_at IS NOT NULL AND timeout_at < now()", "WHERE status = 'broadcast' AND timeout_at IS NOT NULL AND timeout_at < now() - interval '1 day'", 'an unclaimed Tier-1 ticket never falls back'],
  ['T7', 'src/lib/server/triage.ts', 'AND COALESCE(lease_until, claimed_at + make_interval(secs => $1)) < now()', "AND COALESCE(lease_until, claimed_at + make_interval(secs => $1)) < now() - interval '1 day'", 'a silent claim never returns to the queue'],
  ['A1', 'src/lib/server/authz.ts', "  if (session.role === 'expert' && session.expertStatus !== 'verified') return false;\n", '', 'a pending (unverified) expert counts as staff'],
  ['A2', 'src/lib/server/authz.ts', "  if (!(roles as readonly string[]).includes(session.role)) return false;\n", '', 'any signed-in account passes a staff role check'],
  ['A3', 'src/lib/server/authz.ts', "return !!session && isStaff(session, ['expert', 'moderator', 'admin']) && !session.mfaEnrolled;", 'return false;', 'staff are never sent to enrol a second factor'],
  ['C1', 'src/lib/server/identity.ts', 'return rows.length > 0 && rows[0].granted === true;', 'return rows.length > 0;', 'a withdrawn consent still counts as given'],
  ['C2', 'src/lib/server/checkin.ts', "  if (!(await hasConsent(accountId, 'special_info_feelings'))) return { ok: false, reason: 'consent_required' };\n", '', 'a check-in is stored without the health-data consent'],
  ['C3', 'src/lib/server/posts.ts', "if (await hasConsent(input.accountId, 'crisis_features')) {", 'if (true) {', 'posts are pre-sorted without crisis-features consent'],
  ['C4', 'src/lib/server/checkin.ts', 'if (fresh && (triageCfg.checkinEscalates as string[]).includes(moodId)) {', 'if (false) {', 'a heavy check-in never reaches the human queue'],
  ['C5', 'src/lib/lexicon.js', '      if (cat.legalOpen) legalOpen = true;\n', '', 'a GBV own-behaviour disclosure loses its legal-open flag'],
  ['R1', 'src/lib/server/rights.ts', "WHERE raised_by = $1 AND status <> 'closed' AND source = ANY($2) AND $3::boolean`, [id, sources, keep])", "WHERE false AND $1::uuid IS NULL AND $2::text[] IS NULL AND $3::boolean`, [id, sources, keep])", 'L394/L402: a deleted man\'s open help request is erased with him instead of kept, unlinked, for the on-call team'],
  ['R1b', 'src/lib/server/rights.ts', "WHERE raised_by = $1 AND status <> 'closed' AND source = ANY($2) AND $3::boolean`, [id, sources, keep])", "WHERE raised_by = $1 AND status <> 'closed' AND $2::text[] IS NOT NULL AND $3::boolean`, [id, sources, keep])", 'L402: his check-in item and other automatic tickets are kept after deletion, not only his own help requests'],
  ['R2', 'src/lib/server/rights.ts', '  await op.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]);\n', '', 'a deletion request leaves him signed in'],
  ['R3', 'src/lib/server/rights.ts', '    await c.query(`DELETE FROM clinical.checkins WHERE account_ref = $1`, [id]);\n', '', 'deletion leaves his check-ins in the clinical store'],
  ['K1', 'src/lib/server/triage.ts', "WHERE t.id = $1 AND t.status <> 'closed' AND t.raised_by IS NULL", "WHERE t.id = $1 AND t.status <> 'closed'", 'L402: an admin can close a ticket that names an account, without contact'],
  ['E1', 'src/lib/server/crypto.ts', 'return Buffer.concat([iv, cipher.getAuthTag(), ct]);', "return Buffer.concat([iv, cipher.getAuthTag(), Buffer.from(plaintext, 'utf8')]);", 'clinical fields are stored in plain text'],
  ['E2', 'src/lib/server/checkin.ts', "const queued = typeof queuedSeconds === 'number';", 'const queued = false;', 'a late (offline-queued) check-in is shown to the human as live']
];

const files = [...new Set(MUTANTS.map((m) => m[1]))];
const dirty = spawnSync('git', ['status', '--porcelain', '--', ...files], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
if (dirty) { console.error('mutation-check REFUSES: uncommitted changes in target files:\n' + dirty); process.exit(2); }
const originals = new Map(files.map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));
const restoreAll = () => { for (const [f, t] of originals) fs.writeFileSync(path.join(ROOT, f), t); };
process.on('SIGINT', () => { restoreAll(); process.exit(130); });
process.on('exit', restoreAll);

const vitest = () => spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs'), 'run', ...SUITE], { cwd: ROOT, encoding: 'utf8' });
const failedCount = (out) => Number((out.match(/Tests\s+(\d+) failed/) ?? [])[1] ?? 0);

for (const [id, f, find] of MUTANTS) {
  const n = originals.get(f).split(find).length - 1;
  if (n !== 1) { console.error(`mutation-check: ${id} expects exactly 1 match in ${f}, found ${n} — the code moved; fix the mutant`); process.exit(1); }
}

const t0 = Date.now();
const base = vitest();
if (base.status !== 0) { console.error('mutation-check: BASELINE is red — no mutant can be judged.\n' + base.stdout.slice(-2000)); process.exit(1); }
console.log(`baseline green (${SUITE.length} Tier-1 files) — running ${MUTANTS.length} mutants`);

const rows = [];
for (const [id, f, find, replace, why] of MUTANTS) {
  fs.writeFileSync(path.join(ROOT, f), originals.get(f).replace(find, replace));
  const r = vitest();
  fs.writeFileSync(path.join(ROOT, f), originals.get(f));
  const killed = r.status !== 0;
  rows.push({ id, f, why, killed, failed: failedCount(r.stdout.replace(/\x1b\[[0-9;]*m/g, '')) });
  console.log(`${id} ${killed ? 'KILLED  ' : 'SURVIVED'} ${why}`);
}
restoreAll();

const survivors = rows.filter((r) => !r.killed);
const report = `# Mutation check — test effectiveness (audit plan U31)

*Generated by \`tools/mutation-check.mjs\` (L68) on ${new Date().toISOString().slice(0, 10)}. Real database (local). Each row is ONE deliberate fault in safety-critical code; "killed" means at least one of the ${SUITE.length} Tier-1 files below failed because of it. A clean table means these ${MUTANTS.length} faults are caught — not that the tests are complete.*

**Result: ${rows.length - survivors.length} of ${rows.length} killed${survivors.length ? `, **${survivors.length} survived** (test gaps — see below)` : ''}.** Run time ${Math.round((Date.now() - t0) / 1000)} s.

| Id | File | The fault (what a real bug like it would do) | Caught? | Tests failing |
|---|---|---|---|---|
${rows.map((r) => `| ${r.id} | \`${r.f}\` | ${r.why} | ${r.killed ? 'yes' : '**NO**'} | ${r.failed || (r.killed ? 'run error' : 0)} |`).join('\n')}

Suite: ${SUITE.map((s) => '`' + s + '`').join(', ')}.

**Not mutated here** (their guards are browser-level or audits, run separately): the CSRF origin check and security headers (\`hooks.server.ts\`), the A7 button's consent read (\`wire.js\`, pinned by \`tests/e2e/crisis-ticket.spec.ts\`), the audit hash chain (database triggers; the tamper test), store isolation (database grants; the \`store-isolation\` audit).
`;
fs.writeFileSync(path.join(ROOT, 'docs', 'demo', 'mutation-report.md'), report);
console.log(`\n${rows.length - survivors.length}/${rows.length} killed — docs/demo/mutation-report.md`);
process.exit(survivors.length ? 1 : 0);
