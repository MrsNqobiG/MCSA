# MCSA: full competition evaluation (v1, 4 Oct 2026)
**Entry:** 2026 SA MedTech Innovation Challenge, Category A, **Track 3** (Secure Workflow and Referral Systems), **TRL 4**, Applicant **CPUT**.

## Limitations first
- **Facts vs judgement.** Facts come from the repo copy read on 4 Oct (its `BUILD_LEDGER.md` and `SESSION_STATE.md` match the laptop's by size), the verified T&Cs (`MCSA_Competition_TandCs_Verified_v1.md`) and the verified guidelines (`MCSA_MedTech_Guidelines_Verified_v1.md`). The **ratings are my judgement**: they passed disciplined self-review but were not externally judged.
- **No weightings exist.** The T&Cs list six criteria "including but not limited to", with no weights. The **tie-break order** (s9.2–9.4) is the only signal of priority: Innovation, then Clinical Utility, then Scalability.
- **Unknown:** the other entries, the panel, the shortlist date, and the presentation format. I can't give a probability of winning, and any number would be invented.
- **Unknown:** whether work done after the 25 Sep submission counts at Stage 2. It certainly counts at a Stage 3 demo and in due diligence (s10.18 checks "Technology Readiness Level claims").

## 1. Is it eligible?
| Test | Status | Evidence |
|---|---|---|
| Category A needs TRL 4–7 and a working prototype | **Yes** | "Category A applicants should generally be able to demonstrate a prototype…" (challenge page). The build is a working PWA with a real backend, tested in CI. TRL 4 is claimed honestly; the TIA draft's TRL 5–6 targets must not leak into this entry. |
| Track 3 fit | **Yes, strong** | Track 3 asks for "secure, POPIA-compliant information exchange and referral management… low-bandwidth and offline-first environments". That is MCSA's core. |
| **One entry per Applicant (s4.7)** | **AT RISK, the biggest single threat** | "A company, institution, university… shall be regarded as a single Applicant." Both our entry and the partner's are **CPUT**. Penalties include disqualification "including after winner selection". **Get written confirmation** from info@satechchallenge.co.za. You said you'd handle this; it's still open. |
| Due diligence (s10.18): TRL claims, regulatory approvals, IP | **Partly ready** | No regulatory claim should be made. The SAHPRA wording decisions (Q93: intended-use statement, rename, written regulatory opinion) are recorded but **not done**. IP opinion: budgeted, not done. |
| Supporting documents | **Check** | For a university Applicant, the institutional authorisation comes from CPUT. Prize money is paid to CPUT, and the university decides the allocation (s10.33). |

## 2. Is it relevant? The problem it solves
- **The problem:** men in South Africa seek help late or not at all, and the help that exists assumes data, airtime, a workplace or a medical scheme. One example of the gap: 850 psychiatrists actively practising in April 2019, 1.53 per 100,000 (*Health Policy and Planning*, per `MCSA_Citation_Verification_v1.md`).
- **The challenge's language matches MCSA directly:**
  - "accessibility, affordability… potential health system impact" (p.5);
  - "social impact, particularly within resource-limited environments";
  - the challenge page's word "**assistive**".
- **Weakest fit: the "device" component.** The guidelines want "system-level integration" of hardware or device capability, AI, and secure workflow (readiness item 7). MCSA's device is the man's **low-end phone**. That's defensible, but thin until the offline and mesh behaviour (native Android shell, decided "mesh sooner") and the demo on a real low-end phone exist.

## 3. Criterion by criterion (my ratings; evidence-based)
| Criterion | Rating | Why |
|---|---|---|
| **Innovation and value addition** (tie-break 1) | **Strong concept, medium evidence** | The human-gated referral spine, the offline crisis card (5.6 KB, works with JS off and the server killed), store isolation and the hash-chained audit are built. The privacy architecture (consent layer, receipts, regulated forgetting, study tokens, combination-only AI requests) is genuinely distinctive, but **mostly designed, not built**. |
| **Clinical utility and usability** (tie-break 2) | **Weak, the biggest lever** | No clinician named or signed; every threshold is `⟦CLINICIAN-UNSIGNED⟧`. **7 crisis numbers have never been dialled**: "the single most dangerous fact about the prototype" (HONESTY_REPORT). F-011, a claimed ticket with no channel back to him, is unbuilt. No man has used it, and no real-device or screen-reader pass has been done. |
| **Technical robustness and security** | **Strong, our best** | CI on five browser engines; formal model (Alloy); STPA; ASVS 5.0 map; mutation testing; supply-chain checks; store isolation proven against real Postgres; data budgets enforced. Few TRL-4 entries will show this. Gaps: not deployed, no pen test. |
| **Scalability and health-system integration** (tie-break 3) | **Medium** | Load test at pilot scale; the backbone design (consent, receipts, FHIR consent export) is integration-friendly. But: no partner letters (Q78 list only), the human-ops cost is unmodelled (Business Audit), and nothing is deployed. |
| **Team capability** | **Weak** | One builder plus AI. No named clinician, lawyer or UX/DevOps advisor yet (the Win Plan said to name a clinician before the shortlist). |
| **Presentation** | **Not started** (as far as the repo shows) | `docs/submission` holds `DEMO_SCRIPT.md` and `HONESTY_REPORT.md`; I found **no deck or video** in the repo copy. They may exist elsewhere. |

## 4. Do I like it? (honest opinion)
**Yes.**
- The problem is real and under-served.
- The core design choice is right and defensible to a clinical panel: humans decide in a crisis, and AI never touches that path.
- The engineering honesty is rare.

**What worries me:**
1. **Scope sprawl.** The 3–4 Oct decision rounds added **39** build units (DECISIONS §K, counted) and four AI showcases (Verified Consult, avatar generation, pep talks, course engine) plus three hubs. Judges reward one thing that works end to end over ten things designed.
2. **Rigour has outrun the man's experience.** The security evidence is deep, but no man has used it, no number has been dialled, and no clinician has signed.
3. **Claims that could fail due diligence:**
   - "none works on an empty prepaid balance" (invention disclosure): zero-rating isn't in place, and 0800 calls have been charged on at least one network (MyBroadband test, Dec 2021, Cell C);
   - the consent screen's "12 months… then delete", "hosting is in South Africa", and an unverified responsible-party entity (§N);
   - anything implying regulatory status.

## 5. Your job is not only the build and the sticker library
The items that move the score most are mostly **operator actions**, and most of them aren't code:
1. **s4.7 email to the organisers.** Eligibility; nothing else matters if this fails.
2. **Dial the 7 crisis numbers and the 3 directory records** (§12.4). Clinical utility, and safety.
3. **Name a clinician** and get the crisis rules signed (Hilda? Q54). This is the second tie-breaker.
4. **Deploy the demo** (Fly `jnb`, synthetic data) and **push/merge** L84–L87.
5. **Build the demo set first** (Q15): F-011, F-008, F-009, the onboarding redesign, one AI showcase.
6. **Presentation:** a 10-slide deck, a 2-page technical summary and a demo video with an offline backup (Win Plan).
7. **Team:** named people with one-line credentials.
8. **Stickers:** fine, but they need clinician-cleared phrases (TIA budget), and they score far less than items 1–7.

## 6. Recommended focus to the shortlist
- **Pick ONE AI showcase for the demo.** I'd pick **pep talks, combination-only**: it's visible, accessible, works offline, sends no personal data to the AI, and is easy to explain. Keep Verified Consult, avatars and courses as roadmap slides.
- **Freeze new ideas** until items 1–6 above are done; log them as §Q-style proposals.
- **Tell one story:** the Win Plan's single scripted demo across every role, rehearsed on a real low-end phone.

## Certificate
- **Facts** (eligibility quotes, repo states, criteria): verified by reading the sources named above on 4 Oct.
- **Ratings and opinion:** passed disciplined self-review; **not externally judged**.
