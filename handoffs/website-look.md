# Screens and look: handoff to the "Screens and look" workstream (28 Nov 2026)

Written under workflow v2 (`C:\Users\nqobi\Projects\mcsa-workflow-v2.md`). This file points to the records; it does not copy them. Records: `BUILD_LEDGER.md` **L700–L709** on the branch; the shared note `side-session-notes/local_678861c1-.../HANDOFF_website-look_2026-11-21.md`; operator decisions in `operator/OPERATOR_DECISIONS_2026-10-19.md` + `OPERATOR_ANSWERS_2026-11-08.md`.

## Branch and tip
- Branch `claude/website-look`, worktree `.claude/worktrees/distracted-volhard-c3e522`, tip **`66fb61d`**. Tree clean, nothing pushed.
- Test DB `mcsa_wl_test`. Heavy runs ONLY under `Projects/mcsa-heavy.lock` (exact-token helper `scripts/dev/heavy-lock.sh`; label must NOT start with "session A"). Do not run `regress.sh` — the evidence session owns the final regression.

## Done, with evidence (ledger IDs hold the RED/GREEN detail)
- **L700/L701** website-look rollout: light-default theme + ready dark, 3 phone modes, Best-only photos + Caveat handwriting, 25 screens rebuilt natively via the SCREEN SEAM (operator "roll it out").
- **L702** extended look-modes e2e (25 screens + overlays, 5 configs) + home-feed axe fix. **L703** new-website-link diff: no token regeneration; mobile-bar/photography deltas LISTED only.
- **L704** merged v2-next `ced9cb1` (L313 expert banner) + showcase `d6dd66f` (L434 /api/staff/summary); crisis-path import union resolved. **L705** consent gate BLOCK fixed (A2 honest inactive CTA).
- **L706** in-phone staff shells E1–E4 + D2 with real `/api/staff/summary` counts (honest states; help never gated). **L707** `docs/design/DESIGN.md` (interim Visual System stand-in). **L708** evidence-regression batch fixed (consent, LOCKED plain-help guard, look guards, locator drift).
- **L709** feelings special-information consent in S2 (show / withdraw / give-again; POPIA s11(2)(b)).
- Verified under the lock: unit **861/861**, type-ratchet src 217, crisis Tier-1 18/18, feelings Tier-1 8/8 + e2e 13/13, look-modes 5 configs, token-diff/no-raw-html/ratchet PASS.

## Open, in priority order
1. **L709 RE-GATE first.** The full gate on 39f25c3 = BLOCK; all findings fixed + test-verified in `275c0fe`, but a test-verified fix is NOT a clean gate. Run the full gate (`full: true`) on `275c0fe`+; it must come back clean before L709 closes.
2. **#160 / E-126** (`docs/plan/v2-worklist.md`): `saveOrQueue` swallows a 4xx on a live send — a refused consent withdrawal shows no error (card stays truthful). Pre-existing, shared by all callers.
3. **CI failures:** text-spacing is FIXED (L708 rally solidarity-cluster cap, verified green at 320px). **theme-switch** and **recovery-feed** were named by the supervisor but I did NOT investigate them — treat as open/unknown.
4. **D1 (health), D3 (escalation), E5 (session)** — in-phone staff screens left as generated demo blocks (no server source in the seam); listed not-built.

## Operator decisions pending
- **Re-grant in S2 vs A2-only** — NOT confirmed by the operator; L709 stays as built (explicit re-grant in S2) pending their answer.
- **⟦NEEDS-SOURCE⟧ copy** — `config/copy-overrides.v0.json` `additions.feelings*` (L709) + other `COPY-UNREVIEWED` strings: clinician + lawyer review.

## Key files
- Look kit: `src/lib/look/` (look.css; tokens via `tools/gen-tokens.mjs` ← `docs/extracted/overrides/theme.website.json` → `src/lib/generated/tokens.css`).
- SCREEN SEAM: `tools/convert-mockup.mjs` (`SCREENS` list + drift check + per-screen `dropped`); rebuilt screens `src/lib/screens/*.svelte`; GENERATED `src/lib/mockup/Phone.svelte` — never edit.
- Host + override layer: `src/lib/MockupApp.svelte`, `src/lib/mockup-runtime/wire.js` — **view-model additions go in wire.js, never the generated `logic.js`** (L709 bug: a `logic.js` edit was wiped by regeneration).
- Consent: `src/lib/server/identity.ts`, `src/routes/api/consent/+server.ts`, `src/lib/server/checkin.ts` (the single feelings gate), `crisis-consent.ts` (gates crisis_features, NOT feelings). Design: `docs/design/DESIGN.md`.

## Suggested skills
- `quality-gate` — every class-A unit; pass `full: true` for the L709 re-gate (nine lenses + critic).
- `mattpocock-skills:tdd` / `test-driven-development` — RED first on crisis/consent/audit/stores.
- `frontend-design` — website-look UI work. `engineering-principles` — the pre-gate self-check (efficiency plan, 26 Nov).
- Call `advisor` before substantive work and before declaring done.
