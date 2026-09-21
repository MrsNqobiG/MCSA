# SESSION_STATE — updated 21 Sep 2026 (session 3: CI green — M0 + M1 closed; A0 fidelity)

## What works (with evidence)

- **M0 and M1 are CLOSED.** CI runs 35550394297 and 35550622784 (commit `48f00f4`): install / migrate / provision / build / audits / tier1 / e2e all success on real PostgreSQL 16.
  - `store-isolation` PASS (5 stores, cross-reads denied, audit append-only, channel FK-free).
  - Tier-1 vitest 6/6 (pre-sort never blocks, field encryption, Tier-1 broadcast + timeout, atomic first-to-claim, fallback, audit tamper detection incl. trigger-bypass).
  - Playwright 9/9 on the production build, offline leg RAN and passed.
- Local: production build works; crisis path browser-verified; card survives a killed server.
- **A0 landing** now matches the mock-up except the avatar wall: shield mark, server-rendered EN/isiXhosa/isiZulu switcher (works with JS off), help → numbers in 1 tap.
- **How to read CI:** `git fetch -f origin ci-results:refs/remotes/origin/ci-results && git show origin/ci-results:SUMMARY.txt` (per-step logs sit beside it). No gh CLI / browser login needed.

## Honest limits of "green"

Mechanism proven, clinical content not: lexicon, tiers, 120 s timeout are ⟦CLINICIAN-UNSIGNED⟧. Six crisis numbers still unverified (§12.4). Roster demo-seeded. Broadcast is DB state + dashboard, not a queue worker yet. No MFA on expert role yet (M3). Not load-tested.

## Waiting on the operator

1. **§12.4 — a human dials the six crisis numbers.** Submission is 23 Sep.
2. `operator/OPERATOR_GBV_v1.md` (GBV addendum, 17 Sep): committed, NOT actioned — not mentioned in chat. Say go and G0 (read-only reconcile → Q1–Q5) starts.
3. Avatar art at ~96 px WebP (~3–5 KB each) — the supplied PNGs total ~500 KB, too heavy for the landing on prepaid data; no image tooling in the approved deps.
4. The three missing docs (§1a).

## Next build work — M2 Identity & consent

Sign-up with 5 one-time recovery codes (+ optional opt-in email), A1 role fork, A2/A2b consent from extracted copy with consent records + withdrawal propagation, A3 avatar builder, S1/S2 privacy centre, s23/s24 endpoints, real rate limiter, `consent-gate` + `popia-endpoints` audits. Tier-1: consent capture/withdrawal, auth/session rotation, s23/s24 — test-first.

## Tooling notes for the next session

- Machine RAM is tight (7.6 GB, often <0.5 GB free): build with `NODE_OPTIONS=--max-old-space-size=768`; if Rolldown panics on allocation, free RAM and retry — it is not a code bug.
- Preview: `.claude/launch.json` here defines `mcsa-prod` (node build + `--env-file=.env`) and `mcsa-dev`.
- PDFs: no poppler; embedded JPEGs can be pulled straight from the PDF streams (DCTDecode).

## Ledger position

`BUILD_LEDGER.md` through **L11**.
