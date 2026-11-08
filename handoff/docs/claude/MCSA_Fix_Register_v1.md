# MCSA — Fix register from the 72-doc audit (19 Oct 2026)

**How this was made:** four read-only reviewers read all 72 project docs in full and checked them against `MCSA_CANONICAL_DECISIONS.md` and against each other.
- **Confidence:** high that the quotes are exact (copied from the reads). Severity is judgement.
- **Not re-checked against outside sources here:** citation corrections rely on `claude/MCSA_Citation_Verification_v1.md` (18 Sep).
- **Status:** nothing below is fixed yet. Fixes are applied one doc per block, highest severity first.

## Fix groups (about 150 findings, grouped)
| Group | What | Docs affected | Sev |
|---|---|---|---|
| F1 | **Name sweep:** "ManCaveSA" → MCSA | Master Decision Record, Data-Lifecycle, Risk-Mitigation v2, Business-Audit, Revenue-Strategy, Journey-Logic (.docx) | High |
| F2 | **AI-stance sweep:** "AI-free at launch"; AI admitted "at Phase 3"; the crisis-classifier path; "at launch" → "never" | Master Decision Record (Steps 8 and closing; Stage 4), Business-Audit ("settled"), Journey-Logic A7/A14, Data-Lifecycle type 5, Competition-Audit §C, Win Plan, Pro spec, SOTA §4/§11a | High |
| F3 | **Avatar sweep:** builder → "Describe your avatar" | Avatar Builder Spec (mark superseded), Master Decision Record Step 3, Screen Design System v2, Data-Lifecycle type 2, Journey-Logic A3, Screen Inventory A3, Master Build Plan S53, Build Plan v2 P4-13, NonLLM register (add an avatar-generation row), Ecosystem plan U20, **TIA v4 budget line "avatar builder … R126,650"** | High |
| F4 | **Age sweep:** 16–17 users → 18+ only, youth help for under-18s | Strategic Entry Brief, Master Decision Record, Journey-Logic A2/A11, Data-Lifecycle, Risk-Mitigation v2, Competition-Audit §F, Ecosystem plan, Sticker research | High |
| F5 | **Citation corrections** (per the Citation Verification doc) | Competition-Audit (psychiatrist stat; Constantino "minority" clause; SDL "40%"), Business-Audit + Revenue-Strategy (SDL 40%; Vimbo price), Strategic Entry Brief (Pritzker date; Nevada; Marshall journal; Steyn; Lamichhane), Master Decision Record (arXiv 2107.12677), Invention Disclosure (F1 0.37; isiZulu/isiXhosa claim) | High |
| F6 | **Crisis-number claims:** "verified 4 Sep … re-checked monthly"; SMS 31393 labelled SADAG (it's Cipla's per the citation doc). *The app's own config (cloud copy) labels its lines correctly and marks all numbers UNVERIFIED until a human dials them* | Screen Design System v2, Master Decision Record Step 11, Risk-Mitigation v2 §3.2 | High |
| F7 | **Overclaims:** voice navigation "running on the phone" (not built); "5 languages from named sources"; "pseudonymised audit events" (not built); per-record keys / threshold keys / post-quantum transport in the judge one-liner; in-app voice calls "[BUILT]"; "built to be the national layer"; TRL 5–7 targets | Win Plan, Intelligence Strategy, APS Security Lessons, Consumer Context, Consolidation, Strategic Entry Brief, TIA drafts | High |
| F8 | **Track wording:** "Track 3" only | Master Prompt Q2, Competition Evaluation, Feature Walkthrough, Weaknesses doc. **Blocked on Q-C1** | High |
| F9 | **Hosting:** "Fly jnb" as the decided host or deploy step | Master Prompt §N, Competition Evaluation, Weaknesses, Backend spec, TIA v4, APS/Arc docs | Med |
| F10 | **Experts, DMs and ratings:** open DMs, "expert reached out first", "No ratings and no reviews", "turned to by" sorting | Pro spec P11, Master Decision Record Expert Step 4, Journey-Logic B4, Screen Inventory A19/A22/A23, Master Prompt Q69 | High |
| F11 | **Names and menu:** Inner circles / rooms / Majita · Better Man · Indaba · You · Help / Home / "crew fireside" / "Big Brother" | Website Copy v2 (**public**), Consumer Context (§5 glossary), Screen Inventory, Brotherhood spec (N90), Welcome doc, Hilda doc, Pro spec (rubric item), Grootman, Moderator and Trust docs, Hospitality H9, Experience Excellence M11, Community Partners | High (public + rubric) |
| F12 | **Interaction updates not yet applied:** counts, mood ring, receipts, D2 "Reactive only", A12 rally consent, new screens (Worried, Room rules, Timeout, Edit history), crew counts (G2), crew DM, crew audio | Screen Inventory, Brotherhood spec, Welcome doc | High |
| F13 | **Business and legal docs:** MOI signing copy has no "draft / not legal advice" header and isn't tied to the SHA; SHA summary says each founder appoints a director (clause 5.1 says otherwise); SHA 4.1 "nothing else" vs wider ventures; Background IP Record omits the partner; Invention Disclosure says the operator alone did all the work; TIA v1 not marked superseded and says "72%" (recomputed 60.5%); TIA v4's real-user gate lacks "ethics approval received"; lawyer in months 1–3; stale "ask by 1 Oct"; submission date 23 vs 25 Sep | MOI, SHA, Background IP, Invention Disclosure, TIA v1/v4, Competition Evaluation | High (legal) |
| F14 | **Visual tokens:** Business-Audit's clay / steel-blue palette; Screen Design System (Inter, #FBF7F2) vs Visual System (no webfont, #F0E8DE); "v2" file headed "v3" | Business-Audit, Screen Design System v2, Visual System v1 | Med |
| F15 | **Store count:** "four" / "five" / a different four | Data-Lifecycle, Master Decision Record, Business-Audit, Strategic Entry Brief, Competition-Audit, Invention Disclosure, Risk-Mitigation v2. **Fix:** state the number as built, checked against the code on the laptop | Low |
| F16 | **This session's own slips:** Running Costs "Expiry…" line (Man Power never expires); "a goal step done" earns Man Power (now co-signed goal + reflection); moderator AI on Haiku vs Laya (pick one); edit history "staff moderators and verified pros" → staff moderators; Offline Demo Plan 40/40 vs 29/29; Coherence K10 "one primary frame"; Research R9 "operator to decide"; Community Partners "Indaba" | Running Costs, Interaction Audit, Offline Demo Plan, Coherence Review, Research doc, Community Partners | Low |
| F17 | **Older ideas to confirm:** AI pep talk after each check-in (Consumer Context, Master Prompt §R, Competition Eval §6); the distress queue open to all verified pros vs on-call rota only (Staff Privilege Lessons vs Master Prompt Q10); peer-voted awards (Man of the Month / Big Brother); speech input feeding the pre-sort; neural TTS for crisis audio; whether men ever pay in the app (premium courses) | various | **Blocked on Q-C / Q-D** |

## Operator questions this audit raises
- **Q-C1** Which track was submitted as primary? (Guidelines: "One primary track only, FAQ 11.4".)
- **Q-C2** Pep talk after check-in: AI-written, combined from pre-written pieces, or dropped?
- **Q-C3** Distress queue: all verified pros, or the on-call rota only?
- **Q-C4** Do men ever pay inside the app (premium courses, ebooks)?
- **Q-D1** Inventorship: did your partner contribute to the invention?
- **Q-D2** Is there an agreement with CPUT on IP and prize money? (The prize is paid to CPUT, which decides allocation, T&Cs s10.33; CPUT may own IP if public funds flow.)
- **Q-D3** "All paid" staff while there's no cash: paid once funded?
- **Q-D4** Speech input: keep in-app voice input off the composer and crisis screens (keyboard dictation only)?

## Fix order
1. Public and judge-facing first: Website Copy (F11), the citation fixes (F5, F6), the overclaims (F7).
2. Legal and business: F13.
3. Superseded banners on old docs: Avatar spec, TIA v1, Master Build Plan v1, Open Questions v1.
4. Sweeps F1–F4, F9–F12, F14–F16.
5. **.docx files** (Decision Record, Business-Audit, etc.): the Projects tool rewrites docs as text, so editing them in place would turn a .docx into a text doc. **Proposed:** leave the originals and add `SUPERSEDED_NOTICE_<name>.md` beside each, or rewrite each as a fresh .md. Your call.

## Answers (19 Oct)
- Q-C1 track: operator checking. Q-C2: pep talk dropped; Q-C2b: Man Power for the weekly look-back, not check-ins. Q-C3: on-call rota only. Q-C4: optional paid extras.
- Q-D1: operator checking with the partner. Q-D2: none yet; plan one. Q-D3: assumed paid once funded (OPEN). Q-D4: voice allowed everywhere (flags in CANONICAL).
- **F17 is now resolved** except the peer-voted awards (fold into shoutouts, no "of the month" ranking: proposed) and neural TTS for crisis audio (proposed: keep crisis audio as the phone's own read-aloud, since it's offline and free).

## Progress (19 Oct)
- **Done:**
  - superseded notices for 12 old docs (F1–F6 and F10 items in those docs are now flagged, though the originals are unchanged);
  - F15 resolved: six stores, verified in code;
  - F16 fixed in Running Costs, Interaction Audit, Coherence Review, Research doc, Community Partners and Offline Demo Plan.
- **Next:**
  - F11 public Website Copy (the live Claude Doc + the project snapshot);
  - F7 overclaims in Win Plan, Intelligence Strategy and APS Lessons;
  - F13 legal docs (header/summary fixes only; content waits for the lawyer);
  - F12 Screen Inventory and Brotherhood interaction updates;
  - F3 TIA v4 avatar budget line (needs the operator: whether a revision to CPUT is allowed).

## Progress (19 Oct, round 3)
- **F11 website: fixed in the live Claude Doc** (rev 267). Community / Better Me / Crisis numbers in the app-features table, then **reverted the same day to Majita / Better Man / Help** at the operator's request (rev 270), keeping the new Better Man description. It already said "Firesides". The project snapshot `MCSA_Website_Copy_v2.md` now has a superseded notice.
- **F7 overclaims:** Win Plan edited in place (open questions, voice demo step marked "planned, not built", languages honest). Intelligence Strategy, APS Lessons, Consolidation and Consumer Context are covered by `CORRECTION_NOTICE_F7_overclaims.md`.
- **F13 legal/business:** `CORRECTION_NOTICE_F13_legal_business.md`.
  - The SHA summary error was **verified by reading clause 5.1**.
  - The deadline was verified as 25 Sept from the primary-sourced brief.
  - **No legal wording was changed.**
- **F12:** the Screen Inventory has a 19 Oct banner and corrected lines (counts, mood ring, receipts, A22, locked rules). The Brotherhood spec is renamed to crew huddle, with the G2 fix, text-only huddles, and a 19 Oct section.
- **Remaining:**
  - F2/F4/F10/F11 in the newer .md docs not yet touched: Consumer Context, Hilda, Pro spec, Grootman, Moderator, Trust, Master Prompt, Feature Walkthrough, Build Plan v2, Competition Evaluation, Staff Privilege, SOTA, Ecosystem plan;
  - F9 hosting wording;
  - F14 visual tokens;
  - F5 citation fixes inside .md docs (Invention Disclosure, Competition Audit, already covered by notices).

## Stones closed (19 Oct, round 4)
1. **Code vs decisions:** the laptop is exactly one commit ahead of the cloud copy (940f9af vs 01677ab), and that commit touched only the service worker, its test and the ledger. **So the 2 Oct code findings hold.** A user-facing false claim was found: "Your crisis numbers were re-checked. All current." (it goes on the build list).
2. **Repo instruction files:**
   - `operator/OPERATOR_DECISIONS_2026-10-19.md` was written into the laptop repo;
   - a "READ FIRST" pointer was added under the title of `CLAUDE.md` and `SESSION_STATE.md`;
   - LOCKED rules are unchanged;
   - **nothing has been committed to git yet** (needs the operator, or delete permission for git's lock files).
3. **Uploaded files:** all 10 audited (the PDFs via the laptop copies). Forgotten items were decided: GBV help-first, the heavy check-in card, (Pty) Ltd. Pending items are listed below.
4. **Live website:** read end to end; the operator chose to add only the missing lines (rev 272).
5. **Project memory:** reconciled. Room mods paid; mood hidden unless shared; the AI line.
6. **Remaining older docs:** `CORRECTION_NOTICE_remaining_docs.md` (F2, F4, F9, F10, F11, F14).
7. **Canonical list completeness:** an "Also in force" section now points to the earlier decision records (His Net, safety plan, PIN/quick exit, F-009, Hospitality H1–H16 …).

## Round 5 (20 Oct)
1. **Screen & Journey Inventory v2** (Claude Doc): 11 journeys, 523 entries (about 513 distinct screens; 10 cross-listed). It is now the screen list of record. The code key in its opening section was corrected (PF profile, ST settings, PR professional). Mechanical checks: no unfilled sections, no banned names; the phone-number check covered only "0800" and "+27".
2. **Canonical corrected:** the heavy check-in line wrongly said he sees the help card. The code shows he doesn't (ledger: "The app does not navigate him to A7 after a heavy tap"). Now OPEN.
3. **DDIL gaps found in code** (DG1–DG4, Research doc Part D). The worst is DG1: a lost reply can create a duplicate on-call ticket. Plan U1–U8 approved by the operator ("our own DDIL build").
4. **Palantir and REA settled:** no cloning; no sync product for now; REA only on our own app, in the cloud workspace.

## Still open (only outsiders or the operator can close these)
- **Operator:**
  - track submitted as primary;
  - inventorship (with the partner);
  - TIA budget revision;
  - ~~confirm reversing the 1 Oct heavy-check-in escalation~~ (closed 20 Oct: escalate as on 1 Oct); help card after a heavy tap: decided 20 Oct, show it (not built yet);
  - git commit of the repo pointer files (approved 20 Oct);
  - one font/token set.
- **Clinician:** crisis rules sign-off; follow-up timings; pre-sort word list.
- **Lawyer (after the competition):**
  - POPIA (Information Officer, PIA, breach procedure, processor contracts, s69 consent, the health-information regulations vs sponsors);
  - SAHPRA intended-use statement;
  - HPCSA questions;
  - duty-to-warn / mandatory reporting;
  - retention periods;
  - the CPUT agreement;
  - MOI + SHA.
- **People:** dial the crisis numbers; the hallway test with real men; an ethics committee for research.
- **OPEN values:** sessions per sponsor, timings, the rating threshold, grootman caseload, Man Power rates, the auto-open wait, the edit window, the expert-answer cap, the worried-flag rate limit.
- **Inventory v2 flags (operator):**
  - ~~goal picks vs the 4 Oct rule~~ (closed 20 Oct: keep both; the rule covers screening questions only);
  - ~~who receives an "Ask an expert" question~~ (closed 20 Oct: he picks the pro); whether the word list reads it is still open;
  - what happens after a "Can we talk?" decline;
  - grootman supervisor reads vs "nobody else reads DMs";
  - who reviews held anger/harm-at-home posts;
  - community partners directory under Better Man (confirm);
  - copy clashes: "Finishing one unlocks nothing" vs Man Power; neutral app icon vs "MCSA logo, plainly"; journal voice dictation vs "nobody reads it"; the "Supervised weekly" line in `Phone.svelte` vs the decided monthly supervision ("Nobody was notified" was already dropped on 22 Sep, checked in `config/copy-overrides.v0.json`);
  - whether a pro sees his own ratings; the avatar do-over vote threshold; the co-sign window.
- **Forgotten items still to decide later:**
  - USSD/IVR/telco zero-rating channels;
  - traditional healers as partners;
  - the midlife persona research focus;
  - an independent acceptability study + retention target;
  - social impact bonds / licensing / public-sector delivery / donations;
  - the report count that triggers auto-hide;
  - post visibility levels (Trusted);
  - once-a-day notification batching;
  - expert response-time targets and missed-session policy;
  - credential-document retention.
