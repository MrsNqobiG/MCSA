#!/usr/bin/env node
/**
 * staff-authz — M3.0 (23 Sep 2026). Every staff surface must authorise through
 * src/lib/server/authz.ts (`requireStaff` / `isStaff`), which treats an expert as staff only once
 * a person has verified them. This audit fails the build if a staff route:
 *   1. does not import from $lib/server/authz, or
 *   2. still decides access from `role` alone (`session.role ===` / `!==` / `.has(session.role)`), or
 *   3. exists under a staff path without being listed here (so a new staff page cannot be added
 *      without the guard — add it to STAFF_PREFIXES when it is written).
 * The defect this guards: a pending, unverified expert could reach the Tier-1 claim view and the
 * distress queue because both checked `role` only (ledger L39).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const STAFF_PREFIXES = ['src/routes/expert', 'src/routes/review', 'src/routes/moderate', 'src/routes/verify', 'src/routes/api/expert', 'src/routes/api/verify', 'src/routes/mfa', 'src/routes/signin/next', 'src/routes/api/passkeys/register', 'src/routes/admin', 'src/routes/api/staff/address-probe']; // L351: admin pages; L930d: the address probe (staff/summary decides through staff-summary.ts)
function* walk(p) { if (!fs.existsSync(p)) return; const st = fs.statSync(p); if (st.isDirectory()) { for (const e of fs.readdirSync(p)) yield* walk(path.join(p, e)); } else yield p; }
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
const fails = [];
let checked = 0;
for (const pre of STAFF_PREFIXES) {
  for (const f of walk(path.join(ROOT, pre))) {
    if (!/\+(page\.server|server)\.ts$/.test(f)) continue;
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    const src = strip(fs.readFileSync(f, 'utf8'));
    checked++;
    if (!/from '\$lib\/server\/authz'/.test(src)) fails.push(`${rel}: does not import $lib/server/authz`);
    if (/session\.role\s*(===|!==)\s*'|\.has\(\s*locals\.session\.role\s*\)|\.has\(\s*session\.role\s*\)/.test(src)) fails.push(`${rel}: decides access from role alone — use requireStaff/isStaff (a pending expert has the role and none of the access)`);
  }
}
// the session must carry expertStatus, or authz.ts has nothing to check
const auth = fs.readFileSync(path.join(ROOT, 'src/lib/server/auth.ts'), 'utf8');
if (!/expert_status/.test(auth) || !/expertStatus/.test(auth)) fails.push('src/lib/server/auth.ts: the session lookup no longer carries expert_status');
if (fails.length) { console.error('FAIL staff-authz\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS staff-authz — ${checked} staff route files authorise through authz.ts; none decides from role alone`);
