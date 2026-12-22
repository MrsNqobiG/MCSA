# MCSA: plan to win the 2026 SA MedTech Innovation Challenge, Category A (v1, 30 Sept 2026)

> **Updated 19 Oct 2026 (fix register F7/F8):** three lines corrected (open questions, the voice demo step, languages). Where this plan disagrees with `claude/MCSA_CANONICAL_DECISIONS.md`, the canonical doc wins.

## Limitations first
- **Nobody can guarantee a win.** The criteria weightings are in the Terms and Conditions, which we haven't seen. The other entries and the panel are unknown. This plan maximises our odds against the **verified** guidelines (`claude/MCSA_MedTech_Guidelines_Verified_v1.md`); it does not promise an outcome.
- **The shortlist date and format are unknown.** FAQ 11.8 says shortlisted entrants may face "interviews, presentations, demonstrations, due diligence processes". This plan prepares for all four.
- **One operator answer is still open:** which track was submitted as primary (FAQ 11.4 allows one primary track; the pitch treats Tracks 2 and 3 as equals). The AI question is settled: "AI never decides anything about a man in pain" (canonical decisions, 19 Oct).

## The thesis (what the panel should remember)
**One connected system, device + AI + workflow, built for the hardest case:** a man on a cheap Android with no data balance reaches a human in a crisis. Edge AI makes it usable if he's blind, paralysed or Deaf. AI drafts the clinician's paperwork, and **a human signs off every AI output**. It is POPIA-native end to end.

This answers readiness checklist item 7 ("integration across device, AI-enabled functionality, and secure workflow components") and names every improvement dimension on p.5: accessibility, affordability, clinical effectiveness, operational efficiency.

## 1. The demo: one scripted story across every role (about 5 minutes)
1. **Device.** A low-end Android, with mobile data off and an empty prepaid balance. The app opens from cache, and the crisis card works offline.
2. **Edge AI (Track 2: "offline or edge-based AI… particularly encouraged").** *Planned, not yet built:* he navigates by voice and has screens read aloud. Read-aloud uses the phone's own voices. Where voice recognition is processed is **unverified** (the browser may send audio to its maker), so say that on stage.
3. **Workflow.** He taps for help. The request is queued and **never shown as sent while offline**. When the connection returns, a Tier-1 ticket goes out, a human claims it, and the audit log records every step.
4. **Moderator.** A distress post lands in `/review` and leads to real actions: bring in a professional, reach out, refer out. This is the F-008 fix.
5. **Pro.** A consultation. AI transcribes and summarises, and the clinician edits and signs. Unsigned output is never saved to the record. Requires the operator's approval.
6. **Trust.** Show the tamper-evident audit chain, the justified access to clinical content, and store isolation.
7. **Honesty slide.** The keyword pre-sort (rules, **not AI**) caught 44 of 91 synthetic distress posts (48%) and none of the indirect, SMS-style or misspelt ones (`docs/demo/redteam-presort.md`). So it never makes the safety decision: humans do, and here is why that's the safe design. *(Corrected 5 Oct 2026: this line previously called it "the AI pre-sort".)*

**Demo rule:** rehearse it on the real phone, and have an offline video backup in case the venue network fails.

## 2. The evidence pack, by criterion (p.7)
| Criterion | Already have | To produce |
|---|---|---|
| Innovation and value addition | Human-gated referral; offline crisis card; store isolation; 5 UI languages planned (crisis wording partly translated; say "English + partial" honestly) | IP position: the invention disclosure plus a novelty opinion (budgeted) |
| Clinical utility and usability | Consultation flows specified | **Named clinical advisor** + signed crisis rules; usability results with men on low-end phones, including disabled men; UX cohesion fix |
| Technical support & security robustness | U0: 114/114 unit, 93/93 end-to-end, 8/8 fault injection, 5/5 game day, audit chain | Type and lint checks in the CI pipeline (approved); pen test or at least an independent review; threat model; security summary |
| Scalability & health-system integration | Load test with 0 errors at pilot scale | Multi-instance readiness (B3); human-ops cost model; referral pathway into health services; partner letters |
| Team capability | Operator + AI-assisted build | Named clinician, UX/UI expert, DevOps consultant, AI governance partner (AI Fluency Co), CPUT affiliation, each with a one-line credential |
| Quality, clarity, completeness | Specs and audits | A 10-slide deck + a 2-page technical summary + the demo video |

**TRL: claim TRL 4, honestly.** The guidelines define TRL 5 as "Review by the regulatory body…". Overclaiming would fail due diligence.

## 3. Build order before the shortlist stage (each is its own Claude Code brief)
1. **F-008:** distress posts get real actions in `/review` (M5).
2. **F-001:** the crisis test covers the code path actually used.
3. **F-002:** crisis wording in the other languages from **named, clinician-approved sources** (no machine translation).
4. **B1 hygiene:** clear the type errors; type checks and linting become blocking steps in the CI pipeline.
5. **Edge accessibility AI:** voice navigation and read-aloud (verify where the speech is processed first; POPIA s72).
6. **Pro AI decision support** with the sign-off state machine, **only after operator approval** of the locked-decision change and a provider choice.
7. **The demo path end to end,** rehearsed on the real phone.

## 4. Due-diligence folder (p.6)
CIPC registration; SARS tax compliance; CPUT institutional confirmation; technical specification; the test evidence; ethics application status; POPIA design summary; the NDA and advisor agreements.

## 5. What could lose it (with a guard for each)
- **The demo breaks on the day** → rehearse on the real phone, keep a video backup, and use a scripted path.
- **Overclaiming** (TRL, AI accuracy, "not a medical device") → claim only what the evidence shows.
- **No clinician on the team** → name one before the shortlist stage.
- **AI appearing to decide in a crisis** → show that AI drafts and humans decide, everywhere.
- **Eligibility** (the partner's separate entry, per the strategy brief) → confirm in writing with the organisers.

## Operator decisions (30 Sept 2026)
- **TRL claimed: 4.**
- **AI on the pro side, with human sign-off: approved, on one condition.** In the operator's words: "If we can find a way to do it without violating POPIA then cool… cause processing info offshore could be a violation." The crisis path stays human.
  - **Transcription:** Azure AI Speech in **South Africa North** supports real-time and batch speech-to-text (Microsoft's regions.md, fetched 30 Sept). The supported speech-to-text locales are **en-ZA, zu-ZA and af-ZA**. isiXhosa, Setswana, Sesotho and Sepedi are **not** supported.
  - **Summaries:** **no in-country hosted model has been confirmed.** Microsoft's model-availability page, as fetched, listed no southafricanorth deployments; that's medium confidence because the tables may not have been extracted fully. Options:
    - (A) a self-hosted open model in an SA cloud region;
    - (B) a small model running on the pro's own laptop;
    - (C) offshore, under a lawful POPIA s72(1) basis (a binding agreement giving adequate protection, or consent), with the lawyer's sign-off.
  - **Lawyer to confirm:** s72 and the rules for special personal information (health data), the provider's data-processing terms, and patient consent to recording and AI transcription.
