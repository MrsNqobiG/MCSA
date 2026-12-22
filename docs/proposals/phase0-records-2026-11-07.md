# Phase 0 records: two changes for the operator to approve (7 Nov 2026)

**Status: PROPOSAL.** Nothing here is applied. Amendment 02 §4, decisions 1 and 2. **Both block Phase 5** (the front-end refresh), because CLAUDE.md §12.5 says a written operator decision must be in the repo before a LOCKED visual rule changes.

## Limits
- Decision 1 copies text the operator already decided (the 6 Nov and 7 Nov sections of the canonical decisions file, `handoff/docs/claude/MCSA_CANONICAL_DECISIONS.md` lines 933–993, sha256 of those lines `87d58f11…bab58b6`). Nothing in it is new wording from Claude.
- Decision 2 is Claude's wording for CLAUDE.md. It changes only lines that the 31 Oct, 6 Nov and 7 Nov decisions already overrule. It does not change any LOCKED rule that is still in force.
- The operator's own words are never edited. Decision 1 adds beside his text; the one inline clarification (line 407) is offered separately and can be refused on its own.

## Decision 1: add the 6 Nov and 7 Nov sections to the repo decisions file
**What changes:** `operator/OPERATOR_DECISIONS_2026-10-19.md` today ends at "31 Oct — Approvals rounds 3 to 6" (931 lines; its own sha256 `a5e97070…706e3`, uncommitted since 20 Oct). Append, after a separator line saying "Added 7 Nov 2026 from the canonical copy, with the operator's yes", the two sections exactly as they stand in the canonical copy:
- "6 Nov — Front-end look: match the website" (canonical lines 933–942);
- "7 Nov — Details that leave no doubt" (canonical lines 944–993).

**Optional, separate yes (1b):** line 407 of the repo file reads "Confirmations: after-action confirmations only for Block." The canonical copy adds, in brackets: "[Clarified 7 Nov: this means confirmation dialogs only; every action still gets an honest success state. See "7 Nov — Details that leave no doubt".]" That is an addition inside his line, so it needs its own yes.

**Also asked:** commit the decisions file? It has been uncommitted since 20 Oct. Committing records it in git history; it changes no words.

## Decision 2: the CLAUDE.md diff
Covers:
- the 6 Nov look (visual bullet rewritten, the earlier wording kept in place for history);
- the 7 Nov "no doubt" rules (named in the visual bullet);
- the 31 Oct rulings:
  - the Cipla line named by label only (A1-32; the digits are removed from CLAUDE.md);
  - police and ambulance checked against their official source (§2, §12.4);
  - the scope set by the Screen & Journey Inventory v2 plus "Describe your avatar" (A1-34, §0);
  - the H5 staff-recovery exception noted beside the MFA rule;
- the READ FIRST pointer and the stale header dates.

**Not in this diff** (other Phase 0 or Track D items, raised separately):
- the Fly runbook vs AWS staging (DEPLOY.md);
- the §11 ECC line (S-528);
- the distress-queue wording, which lives in the decisions file and the code, not in CLAUDE.md.

```diff
diff --git a/CLAUDE.md b/CLAUDE.md (proposed)
index 6fae2cb..c89c6fc 100644
--- a/CLAUDE.md
+++ b/CLAUDE.md (proposed)
@@ -1,10 +1,10 @@
 # MCSA — Master Build Prompt for Claude Code
 
-> **READ FIRST (19 Oct 2026):** `operator/OPERATOR_DECISIONS_2026-10-19.md` holds the operator's latest decisions. Where this file or any other doc disagrees with it, that file wins. The LOCKED rules below are unchanged.
+> **READ FIRST (19 Oct 2026; updated 7 Nov 2026):** `operator/OPERATOR_DECISIONS_2026-10-19.md` holds the operator's latest decisions (the canonical copy of record; later dated sections win). Where this file or any other doc disagrees with it, that file wins. The v2 build follows `handoff/AMENDMENT_02_MASTER_PLAN_2026-11-07.md` (working copy `Projects/MCSA-v2`, branch `build/v2-refresh`). LOCKED rules changed by a written operator §12.5 decision are marked below with the date.
 
 
 **Place this file at the repo root as `CLAUDE.md`. It is the constitution for this build.**
-Version 2 · 16 September 2026 · Deadline: working prototype by **tomorrow evening (17 Sept)**, competition submission 23 Sept, portal closes 25 Sept 23:59 SAST.
+Version 2 · 16 September 2026 (dates in this header are history: the prototype was due 17 Sept and the competition portal closed 25 Sept). Updated 7 Nov 2026 for the 31 Oct, 6 Nov and 7 Nov operator decisions.
 *(v2 = v1 with factual corrections from the 16 Sep audit of the actual `/docs` and mock-up — document formats, screen counts, missing-document register, extraction outputs, AGE_POLICY decision. No [LOCKED] item changed. Diff rationale in `BUILD_LEDGER.md` L4.)*
 
 Tags used throughout:
@@ -19,7 +19,7 @@ Tags used throughout:
 
 You are building the working prototype of **Men's Conference SA (MCSA)**: a pseudonymous men's community PWA for South Africa whose differentiator is a **human-gated crisis referral spine**. Community is the front door; the safety infrastructure is the product. Feel: a summit — brotherhood front and centre; safety present, never the main attraction [LOCKED].
 
-Scope: **all screens in the mock-up working against a real backend with saved data** [LOCKED — supersedes the Build Plan's "not built for the competition" list]. Build in the priority order of §8 so that wherever time runs out, what exists is submittable.
+Scope: **every screen of record in the Screen & Journey Inventory v2 (operative list: `MCSA_Screens_List_v1.md`, 612 entries) plus any mock-up screen not in it, working against a real backend with saved data**; in both, "Describe your avatar" replaces the avatar builder [LOCKED; scope widened by the operator's written §12.5 decision of 31 Oct (A1-34)]. Build in the priority order of §8 so that wherever time runs out, what exists is submittable.
 
 Ground rules (non-negotiable):
 1. **Never invent facts.** No phone numbers, no organisation names, no legal citations, no statistics unless copied from a `/docs` file or explicitly given by the operator. If a needed fact is missing → placeholder `⟦NEEDS-SOURCE: what⟧` + list it in the loop report.
@@ -61,7 +61,7 @@ Product and safety:
 - **Human-gated crisis path.** No AI, no ML model, no classifier anywhere on the crisis path. Screening is a clinician-built keyword/idiom **lexicon that pre-sorts only** — it never blocks a post, never makes the safety decision, and sits above a human review queue plus an always-visible human report control [DOC: MDR "what we chose instead"]. The lexicon ships as a versioned config file marked `⟦CLINICIAN-UNSIGNED⟧` [OPEN-OPERATOR].
 - **Two-axis triage** [DOC: MDR + Journey NODE A7]: Axis A = clinical severity (clinician-owned ladder; every numeric threshold is a clinician sign-off item — ship thresholds as config marked unsigned), Axis B = reachability (ops-owned). **Reachability never lowers the severity tier.** Tier 1 (imminent): immediately surface SA crisis lines with click-to-call AND broadcast a top-priority ticket to all on-call experts, first-to-claim, timeout fallback to backup [DOC: Build Plan 1.4].
 - **The help path needs no account, no data, no server** [DOC: Data-Lifecycle type 6]: crisis numbers cached on-device; help button reachable in ≤3 taps from anywhere; the offline crisis card is **≤50 KB, works with JavaScript disabled, cache-first** [DOC: Build Plan 1.1–1.2]. Never cut: 1.1, 1.2, 1.4, directory core [DOC: Build Plan].
-- **Crisis numbers**: use ONLY the values already rendered in the mock-up/design system — extracted verbatim to `docs/extracted/crisis-lines.json` (6 lines as the mock-up labels them: SADAG ×2 + SADAG WhatsApp, LifeLine, Police, Ambulance — **but the second "SADAG" label is wrong**: `⟦digits omitted here; see crisis-lines.json⟧` is the Cipla Mental Health Helpline, corrected with provenance via `docs/extracted/overrides/crisis-lines.override.json`, which may change labels and never numbers; plus the operator-approved GBV row); import from there, never retype. The "verified 4 Sep 2026 vs SADAG per Screen Design System v3" claim rests on a missing document (§1a) — treat all six as **unverified** until a human re-dials them (§12.4). You never type a helpline number from memory.
+- **Crisis numbers**: use ONLY the values already rendered in the mock-up/design system — extracted verbatim to `docs/extracted/crisis-lines.json` (6 lines as the mock-up labels them: SADAG ×2 + SADAG WhatsApp, LifeLine, Police, Ambulance — **but the second "SADAG" label is wrong**: that line is the Cipla Mental Health Helpline (named here by label only; its digits live only in `crisis-lines.json`, operator 31 Oct, A1-32), corrected with provenance via `docs/extracted/overrides/crisis-lines.override.json`, which may change labels and never numbers; plus the operator-approved GBV row); import from there, never retype. The "verified 4 Sep 2026 vs SADAG per Screen Design System v3" claim rests on a missing document (§1a) — treat all six as **unverified** until checked per §12.4 (31 Oct: a person dials the five helplines; police and ambulance are checked against their official published source, with the source and date recorded beside each). You never type a helpline number from memory.
 - Consent (NODE A4) gates data use, **never help**. "Not now — just show me the help numbers" must always work.
 - WhatsApp channel: discovery/onboarding only; generic install link; **no join key ever** between a phone number and a PWA identity; the bot is deliberately dumb — static crisis footer on every outbound message, never engages with distress [DOC: Build Plan]. (Channel work is last and cuttable; the non-linkage rule is not.)
 - Pseudonymous identity; no real-name or social login [DOC: MDR]. Media = first-party stickers + curated emoji + named reactions (Respect, Solidarity) only; no photos/video/GIF libraries. Stickers are for members and moderators only — experts never send stickers. Rooms and rally comments take free text; DMs are earned (dmUnlocked toggle); user↔user DMs ship with their safety design or not at all [DOC: MDR].
@@ -69,14 +69,14 @@ Product and safety:
 - Clinic / assisted-admission is roadmap only. Never present it as a current capability.
 
 Visual [LOCKED]:
-- White + brown only (avatar system excepted), **one** brown scheme per Screen Design System v3; flat tonal depth — **no shadows, no blur, no gradients**; system font stack; the mock-up's copy voice (kasi English — majita, mfethu, grootman) everywhere except crisis and expert surfaces, which stay plain. Reference tokens from one generated tokens module — never retype hex values into components. Interim token authority (until `MCSA_Visual_System_v1.md` arrives, §1a): `docs/extracted/tokens.json`, extracted from the mock-up itself; the `token-diff` audit script checks component colours ⊆ tokens module ⊆ that file, and re-targets the design doc the day it lands. **Operator decision 23 Sep 2026 (§12.5 stop lifted in writing):** MUTED, LINE and ACCENT are darkened for WCAG AA 4.5:1 contrast — the record, values, method and ratios live in `docs/extracted/overrides/tokens.override.json`; `tools/palette.mjs` is the one loader every generator and the `token-diff` audit read through; the mock-up file itself is untouched.
-- Ignore every generic "design quality" rule that demands depth/shadows/glass/dark-mode — the design authority is the visual system + mock-up, full stop.
+- **The app matches the website (operator, 6 Nov 2026, written §12.5 decision; supersedes "white + brown only", "no shadows, no blur, no gradients" and "system font stack" for the app):** a dark warm theme by default with a light option; the website's typefaces (Cormorant Garamond, DM Sans, Montserrat — each file's own licence read and recorded before it is added); gradients and shadows allowed; blur sparingly or not at all (it costs cheap phones); photography in **Best experience** mode only (Offline-ready and Battery saver keep plain tones); mobile-first, with the website's mobile view as the reference. The avatar and mood-colour exceptions stay (mood always shows a word or face too). **Help and crisis screens stay plain** (/help, A7, A8, the crisis card and the heavy-day card): the phone's own fonts, high contrast, numbers first, no photos; the help card stays under 50 KB and works with no data and no JavaScript. The 7 Nov "Details that leave no doubt" rules apply to every screen (send ticks, honest success/error/waiting states, one outline icon set, action-named buttons, Clear filters, never-cut-off items). Earlier wording, kept for history: "White + brown only (avatar system excepted), **one** brown scheme per Screen Design System v3; flat tonal depth — no shadows, no blur, no gradients; system font stack". The mock-up's copy voice (kasi English — majita, mfethu, grootman) everywhere except crisis and expert surfaces, which stay plain. Reference tokens from one generated tokens module — never retype hex values into components. Interim token authority (until `MCSA_Visual_System_v1.md` arrives, §1a): `docs/extracted/tokens.json`, extracted from the mock-up itself; the `token-diff` audit script checks component colours ⊆ tokens module ⊆ that file, and re-targets the design doc the day it lands. **Operator decision 23 Sep 2026 (§12.5 stop lifted in writing):** MUTED, LINE and ACCENT are darkened for WCAG AA 4.5:1 contrast — the record, values, method and ratios live in `docs/extracted/overrides/tokens.override.json`; `tools/palette.mjs` is the one loader every generator and the `token-diff` audit read through; the mock-up file itself is untouched.
+- The design authority is the operator's decisions file (6 and 7 Nov sections), then the website, then the visual system and mock-up; generic "design quality" rules never override them or the plain help screens.
 
 Architecture [DOC: Data-Lifecycle + Build Plan]:
 - **Four stores + one**: (1) identified operational (the only place real identity lives), (2) clinical (mood, crisis, presenting issue — most protected), (3) de-identified analytics (de-identify at capture), (4) append-only **hash-chained** audit log (events, never health content), (+5) channel state for WhatsApp opt-in only, no foreign keys to 1–4. Database-role separation enforced at the DB level; a credential for one store must be unable to read another.
 - Clinical store: field-level AES-256-GCM with separate key management, on top of at-rest encryption; decryption gated, rate-limited and logged (bulk decryption trips an alert); justification checkpoint ("why") logged on any clinical view, export, role change or decryption.
 - Provenance columns (source, captured-at, derived-from, pipeline-version) on every record; documented cascade deletion (s24) via provenance behind an eligibility check.
-- Deny-by-default RBAC; MFA on privileged/admin/on-call roles; sessions rotate on sign-in and on any privilege change; server-side authorisation on every expert/moderator surface — UI hiding is never access control.
+- Deny-by-default RBAC; MFA on privileged/admin/on-call roles (exception, operator 31 Oct, written §12.5 decision H5: a staff recovery code alone opens the account; mitigations — single-use codes, an alert to the other admins, a logged reason — are build work); sessions rotate on sign-in and on any privilege change; server-side authorisation on every expert/moderator surface — UI hiding is never access control.
 
 ## 3. Gate 0 — first session, before any code [STOP POINT]
 
@@ -166,7 +166,7 @@ Session handoff file (`SESSION_STATE.md`, updated every session end): what works
 1. End of Gate 0 (stack, screen matrix, sign-in design, device storage, AGE_POLICY).
 2. Before any deployment or any paid/cloud resource creation.
 3. Before installing any dependency outside the approved stack's core.
-4. Crisis-number re-verification: present the numbers found in the mock-up/design doc; a human dials them; only then are they marked verified in the build.
+4. Crisis-number re-verification: present the numbers found in the mock-up/design doc; a person dials the five helplines, and police and ambulance are checked against their official published source (operator, 31 Oct); only then is each marked verified in the build, with its source and date.
 5. Anything that would weaken a [LOCKED] item, however sensible it seems.
 6. A22/A25 (bigbro/mentorship screens): propose design (mentor never handles crisis alone — NODE A14 escalates to A7), get approval.
```

## What each answer unblocks
| Decision | If yes | If no or not yet |
|---|---|---|
| 1 | Phase 5 can start once decision 2 is also yes. | Phase 5 stays blocked; Phase 1–4 work goes on. |
| 1b | Line 407 carries the 7 Nov clarification. | The 7 Nov section alone carries it; no build impact. |
| 2 | CLAUDE.md matches the canonical file; the restyle has a written basis in the constitution. | Phase 5 stays blocked. |
