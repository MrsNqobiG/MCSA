# SESSION_STATE — updated 21 Sep 2026 (session 3: first verified build, offline proof, pushed to GitHub)

## What works (with evidence)

- **Production build succeeds locally** (adapter-node). Browser-verified at 375px: landing → "I need help now" → A7 → card in **2 taps**; card has 0 `<script>`, all 6 links verbatim, no overflow, no console errors.
- **Offline proof**: service worker registered, `/help` in Cache Storage; with the **server process killed** the card still renders every tel: link. (Ledger L9.)
- Audits PASS locally: secret-scan, token-diff, no-raw-html, log-scan, bundle-budget (client JS ~35 KB gz).
- **Pushed** to the private repo https://github.com/MrsNqobiG/MCSA (`main`, tracking set). CI (`.github/workflows/ci.yml`) runs migrate → provision → build → audits incl. store-isolation → Tier-1 vitest → Playwright against Postgres 16.
- Pre-push review fixed four first-run defects (pgcrypto/search_path in the audit chain, `/help` static-directory 404 in dev, tier1 tests not discovered, preview-under-CI). Ledger L9.

## Not verified yet

- **CI result unknown.** No `gh` CLI on this machine; the connected Chrome browsers are Macs and did not respond; the built-in browser pane is not signed in to GitHub (private repo → 404). The operator must sign in to GitHub in the pane (or read the Actions tab) — the agent never enters credentials.
- Therefore store-isolation, the Tier-1 spine tests and the Playwright suite are still unproven. **M0/M1 DoD remain open** until CI is green. Expect a first-run failure or two; fix from the Actions log.

## Waiting on the operator

1. CI: sign in to GitHub in the browser pane, or paste the failing step's log.
2. `operator/OPERATOR_GBV_v1.md` (GBV scope addendum, 17 Sep) is committed but **not actioned** — it was not mentioned in chat. Confirm and the agent starts its G0 (read-only reconcile → Q1–Q5).
3. Three missing docs (§1a); §12.4 human re-dial of the six crisis numbers — submission is 23 Sep.

## Design reference gained

`MCSA Semi-fiinal screens.pdf` = rendered captures of the mock-up screens (12 pages, ~40 JPEGs, rotated 90°; extractable straight from the PDF streams since there is no poppler here). It shows the current A0 landing is missing the avatar wall, shield mark and EN/isiXhosa/isiZulu pills — screen fidelity is the next build gap after CI.

## Next build work

Screen fidelity for A0/A1 from `docs/extracted/screens/` + avatar art in `docs/design-canvas/avatars/`; then M2 (sign-up + 5 recovery codes, consent A2/A2b, S1/S2, s23/s24 endpoints, consent-gate + popia-endpoints audits).

## Ledger position

`BUILD_LEDGER.md` through **L9**.
