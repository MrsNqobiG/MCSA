# BUILD LEDGER — MCSA

Loop protocol per CLAUDE.md §6. Every loop: SPEC → (RED where Tier-1) → BUILD → SELF-AUDIT → LEDGER + commit.
Honesty rule: audits catch what they mechanically check, nothing more.

---

## L1 · Repo bootstrap — 16 Sep 2026

**SPEC:** git repo at `Projects\MCSA`; baseline commit of operator-supplied CLAUDE.md v1 + docs (pre-correction, diffable); supplementary sources copied from Downloads. Done-check: `git log` shows baseline + docs commits.
**FILES:** `.gitignore`, `docs/ManCaveSA-Loop3-Existing-Solutions.md`, `docs/design-canvas/**`, `docs/MCSA data_map.png`, `docs/MCSA Data collection & purpose_map.png`, `docs/ManCaveSA-Master-Risk-Mitigation-Plan.docx`.
**AUDITS:** none exist yet (M0 builds `scripts/audit/`). Manual check: excluded 132 MB `mancave.pdf` and takeout duplicates as specified.
**STUBBED/OPEN:** nothing.
**COMMITS:** `a58a92b`, `941b7ff`.

## L2 · Mockup extraction toolchain — 16 Sep 2026

**SPEC:** deterministic script extracting the design mockup's screens, tokens, crisis lines, lexicon, language tables and seed data (CLAUDE.md §1: "extract programmatically … do not retype"). Done-check: asserted invariants pass; two runs byte-identical.
**FILES:** `tools/extract-mockup.mjs`, `docs/extracted/**` (40 screen files + 7 json).
**AUDITS (mechanical):**
- 40 `data-screen-label` blocks extracted — assert hard-fails on any other count. ✅
- 6 crisis lines; hrefs cross-checked against an independent same-file reading (`tel:0800567567`, `tel:0800456789`, `wa.me/27768822775`, `tel:0861322322`, `tel:10111`, `tel:10177`). ✅ Numbers are extracted, never typed. Human re-dial still outstanding (§12.4).
- 12 token colours (7 palette + 5 mood), 9 lexicon phrases, 3×5 language strings. ✅
- Determinism: ran twice, `diff -r` clean. ✅
**STUBBED/OPEN:** `EXPERTS`/`TRACKS`/state seed data evaluated in a vm sandbox with stubs `R`, `A`, `M` — render-derived values (e.g. filtered lists) are intentionally not extracted; the screen HTML remains the authority for those. The lexicon ships `⟦CLINICIAN-UNSIGNED⟧`.
**COMMITS:** (this loop's commit)

## L3 · docx → markdown conversion — 16 Sep 2026

**SPEC:** CLAUDE.md v1 wrongly says the .docx are plain markdown; they are real OOXML. Convert all 7 to greppable md in `docs/converted/` (dependency-free zip reader + document.xml pass). Done-check: all convert; heading structures match the audit-time inventory.
**FILES:** `tools/convert-docs.mjs`, `docs/converted/*.md` (7 files).
**AUDITS (mechanical + spot-check):**
- 7/7 converted, 0 failures. ✅
- Data-Lifecycle: 10 numbered data types + "Cross-cutting security" — matches inventory. ✅
- Journey-Logic: Parts A/B/C present. Master-Decision-Record: 90 headings (step triads). Revenue-Strategy: 0 headings — expected, the source uses no Word heading styles. ✅
**STUBBED/OPEN:** bold/italic/numbering-depth dropped by design; source .docx stays authoritative. Image-only research PDFs are NOT converted — they have no text layer; vision/human reading only.
**COMMITS:** (this loop's commit)
