# Gate 0 package — MCSA

Produced 16 Sep 2026 per CLAUDE.md §3. **This is a hard stop (§12.1): no application code exists or will be written until the operator approves the items below.**

## Limitations first (ground rule 2)

1. **Three source documents are still missing** (CLAUDE.md §1a: Build Plan, Visual System, Screen Design System). Everything here that would cite them cites an interim stand-in instead, tagged `⟦NEEDS-SOURCE⟧`. Operator has said they will be supplied; parts of this package re-derive when they land.
2. **The crisis numbers are unverified.** They are extracted verbatim from the mock-up (`docs/extracted/crisis-lines.json`); the claimed 4 Sep SADAG verification rests on a missing doc. Human re-dial required before submission (§12.4).
3. **The distress lexicon, every triage threshold, and the check-in scale are clinician-unsigned** and ship as config marked `⟦CLINICIAN-UNSIGNED⟧`.
4. **The image-only research PDFs have not been read by any build agent** (no text layer). Nothing here cites them.
5. The screen reconciliation exposes real gaps (webinars have a journey NODE but no screen; sign-in has neither; several screens have no journey NODE) — flagged in 02, not silently resolved.
6. Nothing in this package is running software. Every architectural claim is a design intent until M0–M1 audits prove it.

## Contents & what approval means

| File | Deliverable | Tag |
|---|---|---|
| `01-stack-recommendation.md` | Stack (constraints first, per choice: why / strongest against / fallback) | [CC-DECIDES → APPROVAL] |
| `02-screen-reconciliation.md` | 40 markup blocks × 37 keys × 39 index rows × Journey NODEs, mismatches flagged | fact table |
| `03-data-store-matrix.md` | Screen × data × store × POPIA hook × reader, from Data-Lifecycle types 1–10 | fact table |
| `04-signin-recovery-design.md` | Pseudonymous sign-in + recovery (mock-up gap, designed fresh) | [CC-DECIDES → APPROVAL] |
| `05-device-storage-policy.md` | What may persist on the phone; what logout/deletion wipes | [CC-DECIDES → APPROVAL] |
| `06-age-policy.md` | `AGE_POLICY = 18_PLUS` (operator, 16 Sep) — how it is enforced | decided |

**Approving Gate 0 = approving 01, 04, 05 as written (or with edits), acknowledging the flagged mismatches in 02/03, and authorising M0 (scaffold + audit scripts) → M1 (crisis spine) per CLAUDE.md §8.** Deployment and any paid resource remain separately stop-gated (§12.2), as does any dependency outside 01's approved list (§12.3).

> **GATE PASSED — operator, 16 Sep 2026:** 01 stack approved as written · 04 approved after revision (five recovery codes + optional off-by-default recovery email replace the unrecoverable-by-design cliff) · 05 approved including the keep-crisis-card-after-logout deviation · 02/03 gaps acknowledged, sources to follow. M0 → M1 authorised.
