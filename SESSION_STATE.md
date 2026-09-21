# SESSION_STATE — updated 22 Sep 2026 (crisis label corrected; three operator addenda in progress: label → languages → M → R → X)

## What works (with evidence)

- **M0 and M1 are CLOSED.** CI runs 35550394297 and 35550622784 (commit `48f00f4`): install / migrate / provision / build / audits / tier1 / e2e all success on real PostgreSQL 16.
  - `store-isolation` PASS (5 stores, cross-reads denied, audit append-only, channel FK-free).
  - Tier-1 vitest 6/6 (pre-sort never blocks, field encryption, Tier-1 broadcast + timeout, atomic first-to-claim, fallback, audit tamper detection incl. trigger-bypass).
  - Playwright 9/9 on the production build, offline leg RAN and passed.
- Local: production build works; crisis path browser-verified; card survives a killed server.
- - **How to read CI:** `git fetch -f origin ci-results:refs/remotes/origin/ci-results && git show origin/ci-results:SUMMARY.txt` (per-step logs sit beside it). No gh CLI / browser login needed.

## The UI is the mock-up itself (operator direction, 21 Sep)

- "the mock-up is exactly the ui i want" → `tools/convert-mockup.mjs` transpiles the mock-up markup to `src/lib/mockup/Phone.svelte` and carries its logic verbatim to `logic.js` (GENERATED — never edit; re-run the converter). 74 KB gz JS for all 40 screens.
- Real behaviour is layered on ONLY in `src/lib/mockup-runtime/wire.js` (override handlers / wrap renderVals). Deep links: `/?screen=<id>&overlay=checkin|sticker&dm=locked`.
- Seven screens had no help route in the design; operator approved a host-level HELP badge on all seven (L13). Help path deliberately creates no record (Data-Lifecycle t6).
- **Everything on screen is still the mock-up's demo state.** Next: wire flows through wire.js in §8 order — sign-up + consent (A1→A2→A2b→A3) first, then check-in, composer→lexicon→ticket, rooms/feed.

## Onboarding is real (L14)

A0→A1→A2→A2b→handle→codes→A3→home saves an account, 7 consent records (wording read from the mock-up, versioned), avatar recipe. Withdrawal propagates (check-in refuses live). NOT yet: S1/S2 toggles, s23/s24, optional recovery e-mail, expert sign-up path, check-in overlay wiring → M2 still open.

## Reactions, join/leave, submission pack — DONE (L19)

Respect/Solidarity saved (counted, no downvote, never ranks). Explicit room membership: design's A18 "Leave this room" works + reads "Join this room"; JOIN pill on the room screen; opening ≠ joining; posting = joining. **`docs/submission/HONESTY_REPORT.md` + `DEMO_SCRIPT.md` written.** Operator is producing SVG avatar art — when it lands: layer the saved recipe into real avatars and replace the ~1 MB of landing PNGs. NOT deployed (§12.2). Not built: M3 directory/experts, reporting, M5.

## Recovery + feed + rooms — BUILT (L18)

`/recover` screen (burns code, fresh session, regenerate five). Feed = joined rooms first then newest (NODE A5), real posts above the design's seeded ones. Rooms show real posts after the design thread; the room message box sends for real (converter INPUT SEAM). Decisions to confirm: opening/posting = joining; Better Man Journey wall; stock avatars + no mood ring for other men. Still demo: reactions/stickers on real posts, replies, rally, map, search, saved, notifications, DMs, experts, learn, moderator.

## Check-in + privacy centre — BUILT (L17)

Mood tap saved (encrypted, consent-gated; `heavy` → content-free ticket, unsigned config). S2 switches = consent records, hydrate from server. Download / Delete / Log out wired through converter ACTION SEAMS. s23 export; s24 = request → 30-day grace (design's words; `retention.v0.json` LEGAL-UNSIGNED) → eligibility-checked purge. "Nobody was notified" dropped → ordinary heavy words now reach the distress queue. **Fixed a real bug: `Referrer-Policy: no-referrer` broke every form sign-in (Origin: null vs SvelteKit CSRF).** M2 NOT closed: no recovery e-mail, no expert sign-up path, no s24 correction (recovery screen done in L18).

## GBV addendum — BUILT (L15–L16)

Operator answered Q1–Q5 on 22 Sep (`config/gbv.v0.json`). Lexicon v1 (3 GBV categories, unsigned), publish-first posts pipeline, distress-only `/review` queue with LEGAL-OPEN banner, room "Better Man Journey" via the mock-up's ROOMS list, two demo threads, GBV row on the crisis card (number copied from the MDR; verification-pending). **Three decisions await the operator — see ledger L16:** consent-gated pre-sort; generic distress phrases vs the card's "Nobody was notified"; report long-press is text only.

## Honest limits of "green"

Mechanism proven, clinical content not: lexicon, tiers, 120 s timeout are ⟦CLINICIAN-UNSIGNED⟧. Six crisis numbers still unverified (§12.4). Roster demo-seeded. Broadcast is DB state + dashboard, not a queue worker yet. No MFA on expert role yet (M3). Not load-tested.

## §12.4 re-dial list (as of L20)

All **seven** card numbers still need a human re-dial. **10111 and 10177 have no primary-source verification on file at all.** `0800 456 789` is now labelled "Cipla Mental Health Helpline (via SADAG)" — confirm **hours and cost by voice**. GBV Command Centre: number verified by the operator at the Department of Justice page (18 Sep) — confirm **hours and cost by voice**. SADAG Suicide Crisis Line, SADAG WhatsApp, LifeLine: dial.

## Waiting on the operator

1. **§12.4 — a human dials the six crisis numbers.** Submission is 23 Sep.
2. **Re-dial list is now 7 numbers** (GBV row added). Two card numbers appear in no project doc — see `docs/gbv/G0-reconcile.md` §3.
2a. Three GBV decisions in ledger L16 (consent-gated pre-sort; "Nobody was notified" vs NODE A6; report control).
2b. Mock-up A2 copy promises "12 months" retention and "hosting is in South Africa" — constitution says retention is OPEN; decide whether the words stay.
3. Avatar art at ~96 px WebP (landing now downloads ~1 MB of avatar PNGs on first visit) (~3–5 KB each) — the supplied PNGs total ~500 KB, too heavy for the landing on prepaid data; no image tooling in the approved deps.
4. The three missing docs (§1a).

## Next build work — M2 Identity & consent

Sign-up with 5 one-time recovery codes (+ optional opt-in email), A1 role fork, A2/A2b consent from extracted copy with consent records + withdrawal propagation, A3 avatar builder, S1/S2 privacy centre, s23/s24 endpoints, real rate limiter, `consent-gate` + `popia-endpoints` audits. Tier-1: consent capture/withdrawal, auth/session rotation, s23/s24 — test-first.

## Tooling notes for the next session

- Machine RAM is tight (7.6 GB, often <0.5 GB free): build with `NODE_OPTIONS=--max-old-space-size=768`; if Rolldown panics on allocation, free RAM and retry — it is not a code bug.
- Preview: `.claude/launch.json` here defines `mcsa-prod` (node build + `--env-file=.env`) and `mcsa-dev`.
- PDFs: no poppler; embedded JPEGs can be pulled straight from the PDF streams (DCTDecode).

## Ledger position

`BUILD_LEDGER.md` through **L11**.
