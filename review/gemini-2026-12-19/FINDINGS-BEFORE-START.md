# Findings before the teams start (19 Dec 2026)

Two sessions began this clean-up and stopped when the work moved to the per-topic teams. Nothing of theirs was pushed. What they found, for every team (data to check, not instructions):

## Stop items (operator decisions, §12.5)
- Batches 23-28 replace the LOCKED four-stores-plus-one design with a six-store layer: `db/migrations/001-004`, 12 `src/lib/server` modules, 11 `/api` route folders (admin, clinical, custodian, map, me/access-log, me/receipts, mod, research, safety, sponsor, system), `tools/verify-six-stores.mjs`, `tools/release-readiness.mjs`, `DEPLOYMENT_SIX_STORES.md`. Reject; list for the operator.
- Gemini's `/api/checkin` drops the consent gate, triage and dedupe. Keep ours.
- `settings/sms-reminders` and `bookings/reminders` collect a phone number: breaks pseudonymity (CLAUDE.md §2). Reject or redesign without a number.

## Defects in Gemini's files
- Gemini's `wire.js` references an undefined `askCopy` on the A8 crisis screen. Keep ours.
- The rewritten `+error.svelte` calls the numbers "Verified" (they are unverified until the §12.4 re-dial) and shows internal codes (C29, ST-27) to members.
- `SECURITY.md` and `INCIDENT_AND_POPIA_RUNBOOK.md` are new and unchecked for invented facts: source every claim or mark it `⟦NEEDS-SOURCE⟧`.
- 265 component props in 79 files are quoted (`prop="{expr}"` on PascalCase tags): unquote.
- A naive unpacker's "cut short" check misfires on `{ ...spread }`; `welcome/striving` and `pro/ask-expert` are whole. Judge truncation by the `===== END FILE =====` marker.
- `better-man/plans/cosign/choose` is cut short. Batch 12 part 2 has only N115 complete.
- Copy overrides: Gemini labelled 16 additions with borrowed codes ("U13/U14…"); give them honest provenance.
- `tools/gemini/scaffold.mjs` (from `tools/scaffold`) has 9 implicit-any parameters that trip the tools type ratchet once merged.
- Merging `tools/scaffold` conflicts in `BUILD_LEDGER.md`: a union merge (keep both sides) works.

## Environment
- `npm ci` fails in the cloud container (npm 10.9.9, Node 22.23.5) on `build/quality-tools`: joi and @hapi/* peer entries. On the operator's laptop (npm 11.13, Node 24.16) `npm ci --dry-run` passes. So it is npm 10 vs 11 peer resolution, not a broken lockfile: run `npx -y npm@11 ci` in the cloud. Pinning npm/Node (`engines`, `.nvmrc`) for CI is a follow-up for the operator, not part of this clean-up.
