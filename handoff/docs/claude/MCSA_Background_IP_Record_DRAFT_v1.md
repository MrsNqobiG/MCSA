# MCSA: background IP record (DRAFT for the operator and, later, the lawyer) · v1, 5 Oct 2026

**Purpose:** to record, with dated evidence, what existed **before any public funding** (e.g. TIA pre-seed via CPUT), so that ownership of this "background IP" can be argued separately from any IP created with public money (IPR-PFRD Act 51 of 2008; see U17 in `MCSA_Feature_Walkthrough_v1.md`).

## Limitations, read first
- **This is not legal advice and not a legal instrument.** It's an evidence index for your lawyer.
- **Dates come from the build ledger and project documents.** File-system dates on your laptop only show when files were *copied into* the repo (the mock-up and the docs show 16 Sep 2026), not when they were created. **The strongest evidence is the git history and the original files' own dates. Export them yourself (steps below).**
- **I don't know:**
  - your full legal name (shown as `[NAME]`);
  - whether you are a CPUT student or staff member;
  - whether you used any CPUT resources;
  - whether any public money has been received.
  
  Each changes the answer. **CPUT's own IP policy may claim student or staff work regardless of funding.** That's for the lawyer or CPUT's tech-transfer office.

## Who and what
- **Creator and holder of record:** `[NAME]`, operator of MCSA (Men's Conference SA). GitHub repository `MrsNqobiG/MCSA` (private), per HONESTY_REPORT.
- **Public funding received to date:** `[CONFIRM: none]`. The TIA pre-seed application was submitted via CPUT; the reply is still awaited (Q91).
- **CPUT resources used:** `[CONFIRM]`.

## Timeline (from project records)
| Date | Evidence | What existed |
|---|---|---|
| June 2026 | Invention disclosure answers: "Conceived in June 2026… The earliest written records are project research and analysis documents dated 29–30 June 2026" | The concept and research |
| Before 16 Sep 2026 | The design mock-up `MCSA_App_-_Offline.html`, the decision record and the journey docs, copied into the repo on 16 Sep | The full screen design (40 screens), the decision record, the data lifecycle, the journey logic |
| 16 Sep 2026 | `BUILD_LEDGER.md` L1 "Repo bootstrap" | The code repository begins |
| 21 Sep 2026 | L9 "first verified build, offline proof"; L14 "M2 onboarding wired to the real backend — CI green". The invention disclosure proposes 21 Sep as "reduced to practice" | A working prototype with crisis spine end-to-end tests against a real database |
| 23 Sep 2026 | L52 green checkpoint merged to `main` (HONESTY_REPORT: `checkpoint-2026-09-23`, commit `c1a32c2`) | The submitted-era prototype |
| 1–2 Oct 2026 | L75 (moderator AI behind a legal gate) … L87; `build/st5` at `8c95a56` (SESSION_STATE) | The hardened prototype: 87 ledger entries |
| 3–5 Oct 2026 | `docs/consolidation/*` (design decisions §A–W, Rail, Permission Layer, SWOT, walkthrough) | Designs and specifications not yet built |

## Export these yourself, today (preserves the evidence)
In the MCSA folder, in your WSL or Git terminal:
1. `git log --all --format="%H %ad %an %s" --date=iso > MCSA_git_history_2026-10-05.txt`
2. `git rev-parse HEAD` and `git tag`: note the current commit and tags.
3. Keep copies of the **original** mock-up, research PDFs and docs with their original dates (e.g. the emails or downloads they arrived in).
4. Send the bundle to yourself by email, or another dated third-party channel, so the date is independently recorded.

## What to ask, when you can (free first)
- **CPUT's technology-transfer office** (free to ask): "If TIA pre-seed funds flow through CPUT, how is MCSA's IP owned, and how is pre-existing (background) IP treated?"
- **Later, the IP lawyer:** confirm the IPR-PFRD position, the licence-back or assignment route (NIPMO), and the effect on a future MCSA entity (Q72).
