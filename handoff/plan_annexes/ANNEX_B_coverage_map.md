# Annex B to Amendment 02: coverage map (7 Nov 2026)

## Limits (read first)
- **This map covers only the items the six inventories (Annexes A2, A3 and A4) marked NOT COVERED** by START, Amendment 01 or the Master Plan. Items already covered keep their existing route and are not repeated here.
- **Descriptions are the inventories' one-line summaries,** not the source text. Open the source document named in each row before building anything.
- **The phase given to each row is my placement** (Claude, Cowork, 7 Nov). It is not an operator decision. A row placed in a phase still obeys every gate in that phase (lawyer, clinician, §12 stops).
- **"X"** means the row is a thing the records say never to build, or that is superseded; it is listed in Amendment 02 §6. **"R"** means it is a standing rule (§2), not a work item. **"D"** means it is a documents task (Track D).

## Totals

- Specs (S): 230. Experience (E): 64. Governance (G): 43. **Total: 337.**

| Placement | Rows |
|---|---|
| Phase 0 | 4 |
| Phase 1 | 17 |
| Phase 2 | 17 |
| Phase 3 | 35 |
| Phase 4 | 18 |
| Phase 5 | 14 |
| Phase 6 | 69 |
| Phase 7 | 6 |
| Phase 8 | 23 |
| Phase 9 | 54 |
| Phase 10 | 57 |
| Track D (documents) | 8 |
| Standing rule (§2) | 2 |
| Do-not-build register (§6) | 13 |

## Specs (Annex A2)

| ID | What it is | Source | Placement |
|---|---|---|---|
| S-003 | Replace all 26 swallowed `catch(() => {})` sites with logged, user-visible failures (M-4; 19 in `MockupApp.svelte`) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-4, B1) | Phase 3 |
| S-004 | Split the mock-up monolith by screen (`Phone.svelte` 1,120 lines etc., M-6); add a file-size/complexity rule | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-6, B1) | Phase 3 |
| S-006 | Fix F-001: the crisis test exercises a function production doesn't use | MCSA_Backend_Security_Safety_Spec_v1.md (Backend "Plus earlier findings", B2) | Phase 3 |
| S-007 | Raise branch coverage on `crypto.ts` (50%), `audit.ts` (67%), `rights.ts` (63%), `env.ts` (60%); `metrics.ts` 0% | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-8, B2) | Phase 3 |
| S-010 | Audit fallback queue is a local file (`audit-queue.ts:20`); make it survive machine loss before multi-server | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-10) | Phase 8 |
| S-012 | Connection pooler and fewer pools (M-12: 30 connections/server, ~3 servers max) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-12, B3; Open decision 3) | Phase 8 |
| S-014 | Single server accepted for pilot only if multi-instance changes are built and tested behind a switch before scaling past one server | MCSA_Backend_Security_Safety_Spec_v1.md (Backend Probe F patch) | Phase 8 |
| S-015 | Read replicas later; CDN for static assets; capacity test at 100k-scale synthetic data | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B3) | Phase 8 |
| S-017 | Index the 15 foreign-key columns with no index starting on them (e.g. `posts.account_id`, `dm_messages.sender_id`) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-13, B4) | Phase 8 |
| S-019 | Expand-and-contract migrations with a migration test; naming-convention check | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B4) | Phase 3 |
| S-020 | Plan the Postgres 16 → 18 upgrade | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B5) | Phase 8 |
| S-023 | In-region encrypted object storage for documents and audio | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B5) | Phase 10 |
| S-024 | Retention engine (pro spec P16) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B5) | Phase 6 |
| S-025 | Data quality: validation at every boundary, ISO/IEC 25012 dimensions as automated checks, Unicode normalisation in 5 languages, duplicate removal, quality dashboard, quarantine for bad records | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B6) | Phase 3 |
| S-029 | Security header and CSP review (M-17) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend M-17, B9) | Phase 2 |
| S-030 | Security and privacy threat models | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B9) | Phase 2 |
| S-031 | Independent penetration test before launch | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B9; Open decision 4) | Phase 9 |
| S-032 | Vulnerability disclosure policy and patch timelines per severity | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B9; Open decision 5) | Phase 2 |
| S-035 | ISO 14971-style risk file; IEC 62304-style lifecycle with SOUP list and safety classes; safety requirements traced to tests; structured safety case | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B10) | Phase 9 |
| S-036 | Named clinical safety officer role (DCB0129 model) | MCSA_Backend_Security_Safety_Spec_v1.md (Backend B10) | Phase 9 |
| S-039 | Upgrade TypeScript 6 → 7 now or later | MCSA_Backend_Security_Safety_Spec_v1.md (Backend Open decision 2) | Phase 0 |
| S-042 | C1: new `consent` store with its own Postgres role and migration (`grants`, `access_requests`, `contact_permissions`, `receipts`); grants are health-revealing so kept out of operational store | MCSA_Permission_Layer_Spec_v1.md (Perm §2, §3, §11 C1) | Phase 6 |
| S-043 | C2: Decision Engine `decide()` gates every clinical read; no permit caching; build audit fails if any clinical read skips it | MCSA_Permission_Layer_Spec_v1.md (Perm §2, §10(a)1, §11 C2) | Phase 6 |
| S-044 | C3: access-request state machine + API (draft→sent→approved/approved_less/declined/expired/reported/withdrawn/blocked) | MCSA_Permission_Layer_Spec_v1.md (Perm §4, §11 C3) | Phase 6 |
| S-045 | Rules: silence is never consent; only the man approves; approve needs signed-in session + explicit tap; step-up for mental-health categories; approve-less always offered; grant ≤ request; offline decision never shown approved until server confirms | MCSA_Permission_Layer_Spec_v1.md (Perm §4 rules) | Phase 6 |
| S-046 | No open-ended grants (`ends_at` required); `private_process_notes` never grantable; `copy` off by default | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §10(a)9) | Phase 6 |
| S-047 | C4: man's request card (who/what/why/how long/what if no; Allow · Allow less · Say no · Something feels off) + "My permissions" + receipt download, 5 languages, read-aloud | MCSA_Permission_Layer_Spec_v1.md (Perm §6, §11 C4) | Phase 6 |
| S-048 | C5: pro "Request access" + shared view + consent badges (P-a, P-b); depends on pro records (P16) | MCSA_Permission_Layer_Spec_v1.md (Perm §8, §11 C5) | Phase 6 |
| S-049 | C6: Contact Gate `mayContact()` wraps `notify()` and every future sender; audit "no sender bypasses"; gate denials counted without content | MCSA_Permission_Layer_Spec_v1.md (Perm §2, §5, §11 C6) | Phase 6 |
| S-050 | A request never depends on `notify()` succeeding; operational-store notification is generic text + `ref` only | MCSA_Permission_Layer_Spec_v1.md (Perm §2 consequences) | Phase 6 |
| S-052 | C7: pre-authorised MCSA-team check-in preference (M-b) | MCSA_Permission_Layer_Spec_v1.md (Perm §5, §8 M-b, §11 C7, §12 Q4) | Do-not-build register (§6) |
| S-053 | Care-team message pro→man when active grant/booking and channel preference allow (would replace "an expert never initiates") | MCSA_Permission_Layer_Spec_v1.md (Perm §5, §12 Q3) | Phase 6 |
| S-054 | Research invitation: ask once, respect refusal permanently; marketing only with s69 consent + stop link; recommendation: no marketing to men at all | MCSA_Permission_Layer_Spec_v1.md (Perm §5, §12 Q5) | Phase 6 |
| S-055 | C8: ISO/IEC TS 27560-shaped, DPV-termed, hash-chained receipts + receipt verifier (A-a) | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §8 A-a, §11 C8) | Phase 6 |
| S-056 | "Who has seen my record" view (POPIA s23) | MCSA_Permission_Layer_Spec_v1.md (Perm §1, §6) | Phase 6 |
| S-057 | C9: request-abuse queue (M-a); `note_to_man` screened against a human-written coercion list, no AI | MCSA_Permission_Layer_Spec_v1.md (Perm §7, §8 M-a, §11 C9) | Phase 6 |
| S-058 | Only verified pros (T4) request, only for men with booking/referral/care relationship; per-pro rate limits, cooldown, velocity alerts | MCSA_Permission_Layer_Spec_v1.md (Perm §7) | Phase 6 |
| S-059 | Emergencies: no automatic grants; statutory disclosures (NHA s14(2)(b)–(c), MHCA s13) by named humans offline | MCSA_Permission_Layer_Spec_v1.md (Perm §7) | Phase 6 |
| S-060 | Layer off for 16–17-year-olds if `AGE_POLICY` ever widens; no proxy/guardian consent in v1 | MCSA_Permission_Layer_Spec_v1.md (Perm §7) | Phase 6 |
| S-061 | C10: consent health panel (aggregate counts, no names/content) | MCSA_Permission_Layer_Spec_v1.md (Perm §8 M-c, §11 C10) | Phase 6 |
| S-062 | C11: POPIA requests queue (access/correction/deletion) with response clocks, on `rights.ts` | MCSA_Permission_Layer_Spec_v1.md (Perm §8 M-d, §11 C11) | Phase 6 |
| S-063 | C12: FHIR R5 `Consent` export (P-e) | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §11 C12) | Phase 10 |
| S-064 | P-f: AI-drafted summary → signed by pro → shareable; `ai_signed_summaries` grant category | MCSA_Permission_Layer_Spec_v1.md (Perm §3, §8 P-f) | Do-not-build register (§6) |
| S-065 | C13: white-label tenant model + public API (`/v1/access-requests`, contact-checks, receipts, webhooks, embeddable card); per-tenant keys and chains | MCSA_Permission_Layer_Spec_v1.md (Perm §9, §11 C13) | Phase 10 |
| S-066 | C14: legal sign-off pack (e-consent as "writing" under NHA s14(2)/ECTA s12; s21 operator agreements) | MCSA_Permission_Layer_Spec_v1.md (Perm §11 C14, Limits) | Phase 9 |
| S-067 | Usability test of the request card with pilot men incl. read-aloud; clinician review of wording | MCSA_Permission_Layer_Spec_v1.md (Perm Probe G patch) | Phase 7 |
| S-068 | Renewal by reminder before expiry, never open-ended | MCSA_Permission_Layer_Spec_v1.md (Perm Probe F patch) | Phase 6 |
| S-069 | Product name for the layer; request expiry (72 h) and cooldown (30 days) values | MCSA_Permission_Layer_Spec_v1.md (Perm §12 Q1–Q2) | Phase 6 |
| S-071 | Role-specific sessions: inactivity timeout pros/admins ≤15 min, moderators ≤1 h, all ≤12 h overall; sign out all sessions on role/status change | MCSA_Staff_Privilege_Lessons_v1.md (Priv P-1, §5 #2, §6 decision 4) | Phase 2 |
| S-077 | Sealed break-glass account (T7): credential split 2-of-3; every use alerts all admins and clinical lead; reviewed within 24 h; tested quarterly; documented ceremony | MCSA_Staff_Privilege_Lessons_v1.md (Priv §4 T7, §5 #8) | Phase 2 |
| S-078 | Purpose-bound code paths: moderator/admin code never imports clinical decrypt purposes; import-boundary audit like `monitor-boundary` | MCSA_Staff_Privilege_Lessons_v1.md (Priv §3) | Phase 2 |
| S-082 | Privilege tier model T0–T7 + data-class × tier matrix | MCSA_Staff_Privilege_Lessons_v1.md (Priv §4) | Phase 2 |
| S-085 | SimpleWebAuthn mitigations: pin exact versions, commit lockfile, Scorecard, keep TOTP fallback for moderators, review each upgrade changelog | MCSA_Staff_Privilege_Lessons_v1.md (Priv §6 passkey check) | Phase 2 |
| S-086 | Admin background check | MCSA_Staff_Privilege_Lessons_v1.md (Priv §4 T6) | Phase 9 |
| S-093 | Confidential computing (enclave/confidential VM) for in-country AI transcription/summaries | MCSA_APS_Security_Lessons_v1.md (APS L7; roadmap #7) | Phase 10 |
| S-096 | Do not copy: no blockchain/ledger for men's data; no "enclaves solve everything"; never roll own crypto | MCSA_APS_Security_Lessons_v1.md (APS "What NOT to copy") | Do-not-build register (§6) |
| S-097 | Judge line "designed to … per-record keys …" only once items 1–4 are built; until then "designed to" | MCSA_APS_Security_Lessons_v1.md (APS "How to say this") | Phase 4 |
| S-109 | Branch protection: required PR, passing checks, CODEOWNERS review on `triage.ts`, `api/crisis/**`, `service-worker.ts`, `help-card.html`, `config/triage*.json`, `config/lexicon*.json` | CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md (Brief "Gated items" 4) | Phase 3 |
| S-113 | A profile with any `null` skips visibly ("harsh profile NOT RUN — needs sourced values"); never invent values | CLAUDE_CODE_BRIEF_slow_network_tests.md (Slow §3) | Phase 3 |
| S-115 | First check and record whether CDP throttling applies to service-worker requests | CLAUDE_CODE_BRIEF_slow_network_tests.md (Slow §4) | Phase 1 |
| S-121 | Every distress review ends in a recorded next step: five outcomes replace "Mark reviewed" (professional, invite, refer, wait, no action); no default; "No action" not first | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §3b) | Phase 1 |
| S-129 | Audit `review.outcome_recorded` carries `{ itemId }` only; invite/refer text has no lexicon word, flag/review/distress or post text; man never told he was flagged | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §2.4–2.5, tests 6, 11) | Phase 1 |
| S-130 | `/review` must never hide/remove/warn/report a post; `two-queues.mjs` stricter: `/review` must not import `dm.ts` or call `openThread` | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §2.2, §4 Audits) | Phase 1 |
| S-131 | Reviewer UI: real `<button>` per outcome ≥48 px, no gesture-only handlers, in-page confirmations (no `alert`/`confirm`), new header line | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §3c) | Phase 1 |
| S-132 | E2E: moderator signs in → reason → queue → professional tier 1 → on-call expert sees the broadcast | CLAUDE_CODE_BRIEF_F-008_distress_outcomes.md (F-008 §4) | Phase 1 |
| S-135 | Promise register: one row per in-app promise, in exact words; no row may read Backed without a named test/audit/code path; new promise may not ship without a row | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 rules) | Phase 3 |
| S-136 | A Conflict row blocks any public launch until the words or the system change | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 rules) | Phase 9 |
| S-137 | Audit that fails when on-screen promise copy has no register row | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 "Future build item"; §7 item 8) | Phase 3 |
| S-139 | Round-trip audit of POPIA s23 access / s24 deletion endpoints | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2 row "He can see and delete his data") | Phase 3 |
| S-140 | Dedicated test for "Your handle, never your name" composer promise | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2) | Phase 3 |
| S-141 | E3 "name and registration stay off the profile" and E1 "A person reads this, not a model" — unbacked until built | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §2) | Phase 3 |
| S-147 | Before every release: re-verify crisis numbers, walk the promise register, run every audit, confirm no unsigned clinical config in production | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) | Phase 8 |
| S-148 | Monthly: dial every crisis number and update checked date; game day (server down, DB down, roster empty, load-shedding); review every alert incl. false alarms, log threshold changes | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) | Phase 8 |
| S-149 | Quarterly restore drill from backup and incident runbook re-read; six-monthly OWASP SAMM review and CIS CSAT re-run | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) | Phase 8 |
| S-150 | Copy change → promise-register review; changed consent wording creates a new version; staff notices need re-acknowledgement; clinical change → new signed version shown to staff | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) | Phase 8 |
| S-151 | Crisis card cache hazard: on a number change publish at once, bump card version so phones re-cache, keep "checked on" date visible, CI confirms new card replaces old in cache | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §4) | Phase 1 |
| S-152 | Trust measured without watching people: promise coverage count, number freshness, time to claim Tier-1, rights-request times, consent withdrawals by purpose, directory "did this help?", reports/complaints, staff notice/practice/unsigned-rule counts; below 30 report count only | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §5) | Phase 8 |
| S-153 | Written emergency procedure to correct a wrong crisis number (override route cannot change a number); decide if a wrong row may be withdrawn at once | MCSA_Trust_Optimisation_and_Maintenance_v1.md (Trust §6, §7 item 7) | Phase 1 |
| S-157 | Research questions R1–R8 (time to human, referral funnel, brotherhood & WHO-5 cohort, help-seeking change, offline help-seeking, equity, what men value, staff wellbeing) with consent tiers | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §A2) | Phase 9 |
| S-162 | What men get back: "Your data helped" receipts, quarterly "you said, we did", incentives only if REC decides | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §A7) | Phase 10 |
| S-166 | Trained compression dictionary from public content | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B) | Phase 10 |
| S-171 | "Get ready" prefetch before his booking, crew huddle, next lesson | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B) | Phase 8 |
| S-173 | CRDT merging for goals, drafts, safety plan | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B) | Phase 10 |
| S-175 | Load-shedding awareness for pre-sync and roster: design now, build after; schedule source later | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research Part B, §6) | Phase 8 |
| S-181 | Measure battery/data per mode on the demo phone (data per session, requests/hour, CPU time); report only measured numbers | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research C4) | Phase 8 |
| S-184 | DG2 two tabs can flush the same queue → U4 one tab sends at a time (browser support checked first) | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §D3 DG2, §D4 U4) | Phase 1 |
| S-187 | U7 REA audit of our own build, in Claude's cloud workspace only, never on laptop or as a dependency | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §D1, §D4 U7) | Phase 3 |
| S-188 | DG4 / U8 design note for "only what changed" reads (feed, notifications reload in full) | MCSA_Research_Programme_and_AI_DDIL_v1.md (Research §D3 DG4, §D4 U8) | Phase 8 |
| S-192 | A doorway to people: every branch ends with a person or a verified number | MCSA_USSD_Layer_Spec_v1.md (USSD rule 1) | Phase 10 |
| S-193 | He never types anything about how he feels (menus only; clear-text network) | MCSA_USSD_Layer_Spec_v1.md (USSD rule 2) | Phase 10 |
| S-194 | Help first: "Help now" is option 1; verified numbers within 2 screens | MCSA_USSD_Layer_Spec_v1.md (USSD rule 3) | Phase 10 |
| S-200 | 1.2 "A counsellor calls me": content-free request to the on-call rota (source "ussd"); no one free → told plainly + numbers | MCSA_USSD_Layer_Spec_v1.md (USSD 1.2) | Phase 10 |
| S-201 | 1.3 "Someone else is in danger" and 1.4 "Things are hard at home" (help-first, never perpetrator-framed; GBV lines) | MCSA_USSD_Layer_Spec_v1.md (USSD 1.3–1.4) | Phase 10 |
| S-202 | Meet-ups near me: province → town → staff-entered public events; opt-in SMS reminder | MCSA_USSD_Layer_Spec_v1.md (USSD 2) | Phase 10 |
| S-203 | A small step today: steps ≤106 chars from the clinician-reviewed library; weekly SMS opt-in, stop by one reply, quiet hours | MCSA_USSD_Layer_Spec_v1.md (USSD 3) | Phase 10 |
| S-204 | Talk to a grootman: request to coordinator (founders); crews near me; crisis → Help now first | MCSA_USSD_Layer_Spec_v1.md (USSD 4) | Phase 10 |
| S-205 | Callback opening line neutral ("Hi, it's MCSA returning your call…"), clinician-signed | MCSA_USSD_Layer_Spec_v1.md (USSD Risks) | Phase 10 |
| S-206 | Grootman calls need masked calling or an MCSA line | MCSA_USSD_Layer_Spec_v1.md (USSD Risks) | Phase 10 |
| S-207 | Competition shows USSD as a labelled design (screens as text), not working USSD | MCSA_USSD_Layer_Spec_v1.md (USSD Risks) | Phase 4 |
| S-223 | O7(b) professional session transcription behind the legal gate | MCSA_AI_Placement_and_Net_v1.md (Placement O7) | Phase 10 |
| S-225 | O9 synthetic data generation with disclosure check before release | MCSA_AI_Placement_and_Net_v1.md (Placement O9) | Phase 4 |
| S-233 | Net safeguards: abuse check (coercive control) with report route; net size/alerts never used in analytics; alert cap per member per week + pointer to their own support | MCSA_AI_Placement_and_Net_v1.md (Placement §2 items 8–9) | Phase 6 |
| S-236 | Free webinars without an account, audio by default with data warning on video, transcript + read-aloud | MCSA_AI_Placement_and_Net_v1.md (Placement §3) | Phase 6 |
| S-237 | Data-free access via reverse-billing provider later; pitch never says "we are in talks" | MCSA_AI_Placement_and_Net_v1.md (Placement §3) | Phase 10 |
| S-238 | Statutory-report route: build now; wording UNSIGNED until lawyer reviews | MCSA_AI_Placement_and_Net_v1.md (Placement §3) | Phase 6 |
| S-240 | Booking identity shared with consent, with that one professional only | MCSA_AI_Placement_and_Net_v1.md (Placement §3) | Phase 6 |
| S-250 | On-device room suggestion while typing (deterministic keyword match against room descriptions; nothing stored) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §2, §18 item 8) | Phase 6 |
| S-252 | Rule-based referral/expert matching (language, province, cost, availability) via plain graph algorithms | MCSA_NonLLM_AI_Register_v1.md (NonLLM §4, §18 item 8) | Phase 6 |
| S-253 | Fraud-style sign-up detection as rules (velocity limits exist + duplicate detection) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §11) | Phase 2 |
| S-255 | Transcribing professional sessions: ROADMAP behind the legal gate (30 Sep) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §13) | Phase 10 |
| S-256 | Audio noise reduction on low-bandwidth audio consults (with call provider) | MCSA_NonLLM_AI_Register_v1.md (NonLLM §13) | Phase 10 |
| S-264 | U3 rules-only organiser cards (no AI): on-call pro crisis tickets (source, tier, reachability, claim, lease, timeline), distress items (categories, lexicon version, legal_open, wait), worried flags, grouped reported-post cards, spam-burst card, coordinator queue with pre-filled match note, pro bookings | MCSA_AI_Helper_Proposals_v1.md (Helper §U3) | Phase 6 |
| S-265 | Organiser never changes the decided queue order and never shows check-ins, journal, mentor conversations or counts of past reports about him | MCSA_AI_Helper_Proposals_v1.md (Helper §U3) | Phase 6 |
| S-269 | G13: moderator's "needs a care person" escalation route (Q48 "On-call professional (care or risk to others)") that marks the post "never to AI", hands him to a person without touching the distress store, triggers the ask-first notice; needed with or without AI | MCSA_AI_Helper_Proposals_v1.md (Helper §U5 design 1, §U7 G13) | Phase 1 |
| S-270 | U6 silent-test plan phases 0–4 with measures (agreement, false removals, missed breaks, unsure rate, both switch kinds, per language) and stop rules | MCSA_AI_Helper_Proposals_v1.md (Helper §U6) | Phase 10 |
| S-271 | Phase 0: review/sign the 44-post moderator-assistant answer key; native speakers write synthetic posts in the four other languages (no MT); `tools/ai-eval.mjs` split by language | MCSA_AI_Helper_Proposals_v1.md (Helper §U6 phase 0–1, G2) | Phase 10 |
| S-273 | Remove the old "Ask for an AI suggestion" button; first/second call columns; blind second-moderator store (when U5 ever proceeds) | MCSA_AI_Helper_Proposals_v1.md (Helper §U5 code needs) | Phase 6 |
| S-274 | G10 regulatory adviser confirms organiser cards on crisis/distress/worried add no clinical decision support | MCSA_AI_Helper_Proposals_v1.md (Helper G10) | Phase 9 |
| S-275 | Silent test needs a note/amendment to "Every AI output is a suggestion a named person approves" (G8a) | MCSA_AI_Helper_Proposals_v1.md (Helper G8a) | Phase 10 |
| S-279 | P4 "Today" single hub on phone and laptop (sessions, queue, on-call switch, tickets, status strip) | MCSA_Pro_Experience_Spec_v1.md (Pro P4; Probe G patch) | Phase 6 |
| S-281 | P6 online walk-in queue (going online, next man, intake, wait times, crisis boundary) | MCSA_Pro_Experience_Spec_v1.md (Pro P6) | Phase 6 |
| S-283 | WebRTC relay (TURN): self-hosted Johannesburg or vendor | MCSA_Pro_Experience_Spec_v1.md (Pro Open decision 4) | Phase 10 |
| S-284 | Live captions only on-device or in-country (no offshore clinical audio) + network-request test | MCSA_Pro_Experience_Spec_v1.md (Pro Risk 4; Open decision 5) | Phase 10 |
| S-285 | P8a AI transcript + summary with human sign-off | MCSA_Pro_Experience_Spec_v1.md (Pro P8a; Open decisions 9–13) | Do-not-build register (§6) |
| S-286 | P15 AI practice assistant ("receptionist") | MCSA_Pro_Experience_Spec_v1.md (Pro P15; Open decision 14) | Do-not-build register (§6) |
| S-288 | P18 C-SSRS assessment and Stanley-Brown plan built with the man; seek both licences | MCSA_Pro_Experience_Spec_v1.md (Pro P18) | Phase 9 |
| S-289 | P19 phone-line fallback bridge with masked pro number | MCSA_Pro_Experience_Spec_v1.md (Pro P19) | Phase 6 |
| S-290 | P20 pro-to-pro advice (no man identity by default) and supervision with scoped logged access, intern co-signing | MCSA_Pro_Experience_Spec_v1.md (Pro P20) | Phase 6 |
| S-291 | P21 documentation toolkit: problem list, meds/allergies, ICD-10, treatment plans, templates, sick notes (Rule 16) | MCSA_Pro_Experience_Spec_v1.md (Pro P21) | Phase 6 |
| S-292 | P22 multi-party/group sessions with consent covering everyone | MCSA_Pro_Experience_Spec_v1.md (Pro P22) | Phase 10 |
| S-293 | P23 calendar free/busy sync; CPD tracking; NPR identity check only when needed | MCSA_Pro_Experience_Spec_v1.md (Pro P23) | Phase 6 |
| S-294 | P9 referral and follow-up (to pro, psychiatrist, services, grootman) with NHA s14 consent | MCSA_Pro_Experience_Spec_v1.md (Pro P9) | Phase 6 |
| S-297 | P12 contributing content (pinned posts, courses, hosting Indaba; ATAG 2.0) | MCSA_Pro_Experience_Spec_v1.md (Pro P12) | Phase 6 |
| S-299 | P14 leaving/suspension/lapsed registration: remove verified marker, records custody, handover of open patients | MCSA_Pro_Experience_Spec_v1.md (Pro P14) | Phase 6 |
| S-300 | X1 WCAG 2.2 AA for pros incl. screen reader, switch, voice control, Deaf/HoH pros, ATAG | MCSA_Pro_Experience_Spec_v1.md (Pro X1) | Phase 5 |
| S-302 | X3 pro notifications with lock-screen privacy | MCSA_Pro_Experience_Spec_v1.md (Pro X3) | Phase 6 |
| S-304 | Who holds the clinical record (pro vs MCSA as s21 operator) and custody if a pro leaves or MCSA closes | MCSA_Pro_Experience_Spec_v1.md (Pro Open decision 3; P16 C11) | Phase 9 |
| S-305 | Emergency-plan wording and who the pro calls if the man is in danger mid-call | MCSA_Pro_Experience_Spec_v1.md (Pro Open decision 6) | Phase 9 |
| S-306 | P16 C1 append-only record with signed, hash-chained amendments; signing locks an entry | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C1) | Phase 6 |
| S-311 | P16 C6 correction/restriction workflow (s24, s14(6)); notify prior recipients | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C6) | Phase 6 |
| S-312 | P16 C7 man's view of his record incl. "who has seen my record" (s23(1)) | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C7) | Phase 6 |
| S-313 | P16 C8 AI in filing (tags, placement, draft summaries) only as signed-off drafts | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C8) | Do-not-build register (§6) |
| S-314 | P16 C9 uploads: PDF/JPEG/PNG with limits, EXIF/GPS stripped, malware scanning, encrypted, never public URL | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C9) | Phase 6 |
| S-315 | P16 C10 records shaped like FHIR R5 (Encounter, Composition, DocumentReference, Consent) | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C10) | Phase 10 |
| S-316 | P16 C12 PAIA manual and named Information Officer | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C12) | Phase 9 |
| S-317 | P16 C13 clinical pages `no-store`; pro devices keep no offline clinical copies; man's download his choice with size shown | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C13) | Phase 2 |
| S-318 | P16 C14 Tier-1 tests: no update/delete on entries; amendment keeps original; retention destroys key; legal hold blocks; access log lists every reader; unauthorised read refused + logged; AI draft unreadable until signed; EXIF stripped | MCSA_Pro_Experience_Spec_v1.md (Pro P16 C14) | Phase 6 |
| S-321 | Roadmap (after pilot): e-prescribing, SMART on FHIR (NHA s17(2)(i) approval), lab results, MHCA admission guidance (never gates crisis path) | MCSA_Pro_Experience_Spec_v1.md (Pro Roadmap) | Phase 10 |
| S-326 | M5 distress queue next steps (fixes F-008): bring in a professional, reach out, suggest a grootman, refer out; never an enforcement action | MCSA_Moderator_Experience_Spec_v1.md (Mod M5) | Phase 1 |
| S-329 | M8 escalation: on-call pro, safety team, outside services, admin for staff misconduct, GBV routing | MCSA_Moderator_Experience_Spec_v1.md (Mod M8) | Phase 1 |
| S-333 | M12 practice shifts on synthetic items, policy library, calibration exercises | MCSA_Moderator_Experience_Spec_v1.md (Mod M12) | Phase 6 |
| S-338 | Tests: no sanction row without `decided_by`; every reviewed distress item records an outcome; pre-sort-flagged item never enters AI input | MCSA_Moderator_Experience_Spec_v1.md (Mod Risk register 1–4) | Phase 6 |
| S-340 | Sanction ladder (warn → mute → suspend → remove) and durations | MCSA_Moderator_Experience_Spec_v1.md (Mod Open decision 3) | Phase 9 |
| S-344 | G3 training ~40–60 h benchmark, assessed completion (scenario questions), no mentee until finished; low-data modules | MCSA_Grootman_Experience_Spec_v1.md (Groot G3; Probe G patch) | Phase 6 |
| S-345 | G4 written agreement / code of conduct (iNAPS values), notice of what is logged, signed in app | MCSA_Grootman_Experience_Spec_v1.md (Groot G4) | Phase 6 |
| S-350 | G8 grootman-led group sessions "inside inner circles", moderator may join | MCSA_Grootman_Experience_Spec_v1.md (Groot G8) | Phase 6 |
| S-354 | G12 AI helper from metadata only (reminders, scheduling, nudges) + accessibility AI | MCSA_Grootman_Experience_Spec_v1.md (Groot G12; Open decision 1) | Do-not-build register (§6) |
| S-364 | Data dictionary and event taxonomy: every field has purpose, lawful basis, sensitivity, retention, and "may this ever leave as an aggregate? yes/no" (extends B12) | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §6.1; §9 Q4) | Phase 10 |
| S-365 | Standards-shaped records: FHIR-shaped pro records, ICD-10 coding, HNSF alignment, published directory schema | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §6.2) | Phase 10 |
| S-369 | Directory as a product: verification dates, source per field, "did this help?" signal | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §6.6) | Phase 6 |
| S-370 | Separate entity or data trust for the intelligence business | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §7, §9 Q2) | Phase 10 |
| S-372 | Independent ethics and data board with men's representatives; published transparency reports on data products | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §7, §8c) | Phase 10 |
| S-373 | Never use SA ID numbers to link with scheme/NHI/other datasets without Regulator prior authorisation (POPIA s57(1)(a)); no offshore buyers/processors for health data without adequacy check | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8a) | Phase 2 |
| S-374 | Intelligence layer never touches identifiable records; aggregates computed inside the clinical store | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8a NHA row) | Phase 2 |
| S-377 | Keep pharma out as a buyer until legal and ethics review | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8a; §9 Q5) | Phase 10 |
| S-379 | Trust/compliance programme: ISO 27001/27701, ISO 42001 once AI touches records, ISO 8000/25012 data quality, published methods/limits, registered Information Officer, PIA per data product, annual transparency report | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §8c) | Phase 10 |
| S-380 | Sequence stages 0–6 (app → pro tools → referral network → sponsor dashboards → public data → terminal → research platform) | MCSA_Intelligence_Platform_Strategy_v1.md (Intel §5) | Phase 10 |
| S-381 | Wedge: independent mental-health practitioners + GPs; free core (Rail chat, referrals, directory), paid premium later; never charged per referral; build after December | MCSA_Independent_Practice_Network_Scope_v1.md (IPN "Operator decisions") | Phase 10 |
| S-382 | Rail chat pro↔pro and care teams (Rail restructure, DECISIONS §S) | MCSA_Independent_Practice_Network_Scope_v1.md (IPN offer 1, sequence 1) | Phase 10 |
| S-383 | Referral network + live capacity shared with practice consent; men referred via consent and "Request access" (Permission Layer, F-011) | MCSA_Independent_Practice_Network_Scope_v1.md (IPN offer 2–3) | Phase 10 |
| S-384 | Practice tools (P15/P16) as first premium; private benchmarks with DP; evidence library + CPD; billing convenience | MCSA_Independent_Practice_Network_Scope_v1.md (IPN offer 4–6, 9) | Phase 10 |
| S-387 | Open: pilot practices (5–10), HPCSA rules on networks/directories/advertising, CPD route, premium prices | MCSA_Independent_Practice_Network_Scope_v1.md (IPN Open) | Phase 10 |
| S-389 | Docker image build step was not run (no daemon); image step must be verified | MCSA_Audit_U0_Build_and_Test_Reproduction.md (U0 Results "image") | Phase 3 |
| S-390 | Sign-up rush p50 5.1 s / p95 6.6 s (argon2); judge acceptability on a low-end phone (U20) | MCSA_Audit_U0_Build_and_Test_Reproduction.md (U0 Results "load"; Note 5) | Phase 8 |
| S-392 | `npm audit`: 3 low (`cookie <0.7.0` via `@sveltejs/kit` / `adapter-node`) to resolve | MCSA_Audit_U0_Build_and_Test_Reproduction.md (U0 Results "install") | Phase 3 |
| S-404 | Master key needs documented, tested two-person backup and recovery | MCSA_Data_Self_Defence_Spec_v1.md (DSD "Never build" item 3) | Phase 2 |
| S-479 | Design tools impeccable (Apache-2.0, laptop only) and ui-skills (MIT) | MCSA_Build_Toolkit_v1.md (Toolkit "Design") | Phase 3 |
| S-483 | `/ponytail-review` on each change and one `/ponytail-audit` of the whole repo | MCSA_Build_Toolkit_v1.md (Toolkit order step 3) | Phase 3 |
| S-484 | Playwright CLI and MCP for every-role journeys, keyboard-only and screen-reader checks, random "monkey" run | MCSA_Build_Toolkit_v1.md (Toolkit "Journey and accessibility tests"; order step 4) | Phase 3 |
| S-487 | OpenTelemetry self-hosted for errors and slow paths; no third-party crash tools | MCSA_Build_Toolkit_v1.md (Toolkit "Monitoring") | Phase 8 |
| S-491 | Simba-TTS (CC BY 4.0) as best free TTS candidate for af/st/xh/tn if ever needed, after data-licence check and native review; no isiZulu voice | MCSA_Build_Toolkit_v1.md (Toolkit HF addendum) | Phase 5 |
| S-492 | Online gatherings: owncast (audio-first, directory listing off); small huddles via browser P2P audio (TURN costs money) | MCSA_Build_Toolkit_v1.md (Toolkit "Gatherings online") | Phase 10 |
| S-494 | Legal "reverse engineer": study public docs/open code, clean-room; no decompiling, non-public code, licence bypass; CC-BY-SA duties accepted; assume MCSA is "commercial" | MCSA_Build_Toolkit_v1.md (Toolkit "Reverse engineer") | Standing rule (§2) |
| S-496 | Rejected repos: chisel, spy-debugger, surveillance/defence, blockchain, unlicensed, AGPL video with paid APIs, agent OSes; triage repos (triage-flow, rakshai, MentalLLaMA, CPsyCoun, wp-triage) | MCSA_Build_Toolkit_v1.md (Toolkit "Rejected"; triage addendum) | Do-not-build register (§6) |
| S-497 | ReproSchema for research questionnaires only (R9, ethics-gated; instrument terms checked) | MCSA_Build_Toolkit_v1.md (Toolkit triage addendum) | Phase 10 |
| S-500 | Validated loneliness/belonging measure still to choose (RULS-8, 3-item UCLA not validated for SA men) | MCSA_Build_Toolkit_v1.md (Toolkit sociology addendum) | Phase 9 |
| S-502 | Toolkit order step 6, before launch: independent pen test, TLS + post-quantum check, native-speaker recordings | MCSA_Build_Toolkit_v1.md (Toolkit order step 6) | Phase 9 |
| S-503 | Set superpowers telemetry opt-out | MCSA_Build_Toolkit_v1.md (Toolkit batch-3 row) | Phase 3 |
| S-509 | osv-scanner: image OS packages + licence allowlist; `--offline` covers vuln DB only; licence/image jobs send package list to deps.dev (operator accepts egress or drops); never `osv-scanner fix` | MCSA_Toolchain_Harmonised_v1.md (TC §3, §7 item 4) | Phase 3 |
| S-511 | ui-skills skill copy | MCSA_Toolchain_Harmonised_v1.md (TC decide 4) | Phase 3 |
| S-512 | Trail of Bits `supply-chain-risk-auditor` not used (runs bundled Python calling osv.dev, npm, GitHub; needs `uv`) | MCSA_Toolchain_Harmonised_v1.md (TC §3) | Do-not-build register (§6) |
| S-513 | Playwright CLI pinned, laptop/localhost only, never CI, never `--persistent`, never `attach`; MCP only as fallback with `--isolated`, own §12.3 ask | MCSA_Toolchain_Harmonised_v1.md (TC §3, §7 items 6–6b, §8) | Phase 3 |
| S-515 | impeccable: scan from source before the §12.3 ask; laptop only (downloads native binary) | MCSA_Toolchain_Harmonised_v1.md (TC decide 6, Limits) | Phase 3 |
| S-518 | No crisis fix waits for a new tool's approval; gated items skipped and reported | MCSA_Toolchain_Harmonised_v1.md (TC §4) | Standing rule (§2) |
| S-521 | Each new CI step gets an `id`, `continue-on-error: true`, an outcome echo in the "record this job's outcomes" block, and the report gate's `-ge 27` count raised by one | MCSA_Toolchain_Harmonised_v1.md (TC §4) | Phase 3 |
| S-523 | Each milestone: `/ponytail-audit`; ToB `agentic-actions-auditor` on `.github/workflows/`; refresh ASVS map; one repomix pack for fresh-agent review | MCSA_Toolchain_Harmonised_v1.md (TC §4 "Each milestone") | Phase 3 |
| S-526 | No repo-wide Prettier (would move `mutation-check.mjs` exact strings, touch generated files); ESLint only for a rule no audit covers | MCSA_Toolchain_Harmonised_v1.md (TC §8, §12) | Phase 3 |
| S-527 | OpenTelemetry deferred: Block M monitor now; OTel only after hosting exists, through `monitor-boundary` and `log-scan` | MCSA_Toolchain_Harmonised_v1.md (TC §8) | Phase 8 |
| S-528 | ECC: CLAUDE.md §11 "If ECC is absent" branch applies; E-37 refuted | MCSA_Toolchain_Harmonised_v1.md (TC §1, §8) | Track D (documents) |
| S-531 | Refused (paid/egress/licence): Semgrep Pro, Snyk, CodeQL private, AI pentest agents, ToB second-opinion, open-design/open-codesign, spy-debugger, chisel, AGPL-with-paid-API tools, Reticulum, non-commercial voice data | MCSA_Toolchain_Harmonised_v1.md (TC §10–12) | Do-not-build register (§6) |
| S-532 | Merge Toolchain doc + Build Toolkit into Build Toolkit v2 once accepted | MCSA_Toolchain_Harmonised_v1.md (TC "Companion to") | Track D (documents) |
| S-534 | impeccable: laptop design tool only, never in app | MCSA_Repo_Security_Scan_v1.md (Scan1 §2) | Phase 3 |
| S-536 | Don't install open-design / open-codesign (telemetry, attack surface); don't use baoyu-design (CDN scripts) | MCSA_Repo_Security_Scan_v1.md (Scan1 Results) | Do-not-build register (§6) |
| S-538 | Honest accuracy framing: rule of three (zero misses in n → miss rate < 3/n); target "no man left without help because a machine missed him" | MCSA_Repo_Security_Scan_v1.md (Scan1 §5.1) | Phase 4 |
| S-539 | OSSU gap: cross-store write consistency (no cross-store transactions) | MCSA_Repo_Security_Scan_v1.md (Scan1 §6) | Phase 2 |
| S-541 | Never copy repos with committed keys (Sign-Language-Recognition, HandyVoice); replace mirotalkbro's shipped TLS key before any use; no-licence repos are read-only | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Safety findings" 1–3) | Do-not-build register (§6) |
| S-542 | AGPL tools (mirotalkbro, VoiceStudio, OpenMontage, OpenViking, Orodruin) bind us if run modified as a service; Reticulum bars AI-dataset use | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Safety findings" 4) | Do-not-build register (§6) |
| S-544 | Run pqc-tools' scanner once on our code (no key needed) | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Post-quantum") | Phase 2 |
| S-546 | Live gatherings: owncast or mediamtx, audio-first, low-bitrate, recordings in Courses; skip plugNmeet and mirotalkbro | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Consider"; Combination 2) | Phase 10 |
| S-550 | Accessibility lessons: on-device/offline first; screen reader and switch access first-class; work with phone's head-tracking/dwell services; vibration + visual alerts and captions for Deaf men | MCSA_Repo_Scan_Batch2_v1.md (Batch2 "Study only") | Phase 5 |
| S-558 | Re-check Lelapa AI Vulavula TTS periodically (isiZulu/isiXhosa "Coming Soon"; Setswana not available) | MCSA_TTS_Provider_Research_v1.md (TTS §4) | Phase 10 |
| S-559 | Lwazi/NCHLT academic route is non-commercial as packaged; licensing conversation with SADiLaR/CSIR/NWU-MuST needed before commercial use | MCSA_TTS_Provider_Research_v1.md (TTS §5) | Phase 10 |
| S-566 | Usability per ISO 9241-11; SUS for real-user tests (U30) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §2) | Phase 7 |
| S-568 | EN 301 549 V4.1.1, cognitive accessibility ("Making Content Usable"), WAI-ARIA 1.2, WAI Input guidance (keyboard/switch, label = name, large targets, enough time) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §3) | Phase 5 |
| S-571 | AI governance yardsticks (NIST AI RMF + AI 600-1, ISO 42001, OWASP GenAI Top 10); don't cite an SA AI policy in funding docs (draft withdrawn 26 Apr 2026) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §5) | Phase 10 |
| S-574 | Data quality: ISO/IEC 25012, ISO 8000-1, DAMA NL 12 dimensions as checks in the directory verification cadence | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §8) | Phase 6 |
| S-575 | Stay on latest Postgres 16.x minor (16.15) meanwhile; upgrade to 18 available, not urgent; PITR + restore tests (U18); NIST SP 800-88 Rev 2 for deletion | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §9) | Phase 8 |
| S-578 | Safari 7-day script-storage eviction: help must also exist as a phone-number fallback that needs no app (e.g. a saved contact) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §10 Risk 2) | Phase 1 |
| S-582 | Staff tools meet WCAG 2.2 AA; authoring tools meet ATAG 2.0 | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §11) | Phase 5 |
| S-586 | Back office: four incident roles, one live incident doc, explicit handover (SRE); 24/7 single-team cover ≈ 8 people with a per-shift cap (staffing question) | MCSA_SOTA_Benchmark_Register_v1.md (SOTA §11d) | Phase 8 |
| S-587 | U0 add-on: production-mode start (`CLINICAL_RULES_MODE=enforce`) to capture exactly what refuses, and runs under both `AGE_POLICY` values | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U0) | Phase 3 |
| S-588 | Part I system audits: U1 ontology (6 schemas, all migrations), U2 state machines, U3 action register, U4 role × action permissions incl. live DB grants vs docs, U6 screen inventory build vs prototype, U13 per-role walkthrough in demo and production-like modes, U7 traceability decision → node → screen → route → test | MCSA_Ecosystem_Audit_Plan_v1.md (Eco Part I) | Phase 3 |
| S-589 | U5 hand-offs inside and outside the system (helplines, emergency services, NGOs, GBV shelters, hospitals): agreement/MOU, warm transfer, man told what happens next; family and worried-friend referrals | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U5) | Phase 9 |
| S-592 | U16 clinical hazard log (hazard → control → test → residual risk → signer) incl. release-blocker register of all 121 CLINICIAN-UNSIGNED / NEEDS-SOURCE / UNREVIEWED marker lines (F-003) | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U16) | Phase 9 |
| S-593 | U24 GBV: partner and victim as stakeholders, routing checks, `gbv_own_behaviour` legal-open issue, GBV-sector review | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U24) | Phase 9 |
| S-594 | U25 platform-abuse cases (grooming mentors, sextortion, scams, extremist recruitment, doxxing, brigading, fake accounts, ban evasion, moderator abuse) → control → test vs `threat-model.md` | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U25) | Phase 2 |
| S-602 | U8 notification matrix incl. lock-screen exposure | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U8) | Phase 1 |
| S-605 | U18 infrastructure: image build and scan (needs Docker host), non-root, health checks, backups and restore, backup host, data in-country | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U18) | Phase 3 |
| S-614 | U11 gap register for new scope (Hilda's requirements, navigation changes, Revenue Strategy exposure: payments, consumer protection); U12 prioritised gap list with severity, owner type and go-live gate | MCSA_Ecosystem_Audit_Plan_v1.md (Eco U11–U12) | Track D (documents) |
| S-615 | F-004: Indaba is not built (no "indaba"/"webinar" in `src`) | MCSA_Ecosystem_Audit_Plan_v1.md (Eco F-004) | Phase 6 |

## Experience (Annex A3)

| ID | What it is | Source | Placement |
|---|---|---|---|
| E-043 | Huddle live transport (SSE/polling; audio later) | AN | Phase 6 |
| E-054 | R17 hallway test with first-time men | CAN 27 Oct | Phase 7 |
| E-057 | Measure <2 min first action, day-30, return after help | EE §2; HS; WMO | Phase 7 |
| E-063 | M6 data-free access after competition | EE §9 | Phase 10 |
| E-064 | Data per session shown; demo bytes counter | EE M6; HS H11 | Phase 4 |
| E-073 | Website: 12 official languages | EE §2 | Track D (documents) |
| E-078 | D4 monthly supervision budgeted | EE §9 | Phase 9 |
| E-107 | I5 DHIS/FHIR | EE | Phase 10 |
| E-108 | I6 HTA, WHO-5, NICE | EE | Phase 10 |
| E-112 | I9b independent audit | EE | Phase 9 |
| E-119 | V3 test accounts shown VERIFIED | SR | Phase 3 |
| E-124 | F3 account-bound queue items | SR | Phase 1 |
| E-126 | F5 surface 4xx refusals | SR | Phase 5 |
| E-133 | F15 staff double-submit | SR | Phase 1 |
| E-145 | Resilience panel | SR §4 | Phase 4 |
| E-147 | Showcase §2c serious visual list | SR | Phase 5 |
| E-148 | Showcase §2d minor visual list | SR | Phase 5 |
| E-149 | Code minor F17–F29 | SR | Phase 3 |
| E-152 | On-device room suggestion | SR §5 | Phase 6 |
| E-162 | U12 demo script + claim reconciliation | ODP | Phase 4 |
| E-164 | U1b re-check offline tests | ODP | Phase 3 |
| E-166 | Voice and tone guide, one joke max | WMO §1 | Phase 5 |
| E-169 | Common-ground line N108 | WMO | Phase 6 |
| E-171 | Silent-switch test | WMO F-R4 | Phase 8 |
| E-177 | Shoutout daily cap | WMO | Phase 6 |
| E-209 | Brotherhood pilot measures, WHO-5 | BG §7 | Phase 9 |
| E-211 | Server sticker categories | IRA A3 | Phase 6 |
| E-213 | "What works here" line | IRA B1 | Phase 5 |
| E-230 | Voice notes later | IRA Q19 | Phase 10 |
| E-249 | Hospitality pilot measures | HS §4 | Phase 9 |
| E-250 | Hospitality audit loops | HS §5 | Phase 7 |
| E-279 | Naming sweep | SDS | Track D (documents) |
| E-284 | Semantic red? | VS | Phase 0 |
| E-286 | Motion ≤200 ms | VS | Phase 5 |
| E-287 | Staff surfaces separated | VS | Phase 5 |
| E-288 | Verified date same size | VS | Phase 5 |
| E-290 | Anonymous reach-back | FW U3 | Phase 10 |
| E-294 | Second server | FW | Phase 8 |
| E-295 | "Number didn't work" button; daily check | FW | Phase 1 |
| E-302 | "What we hold" readable view | FW U13 | Phase 6 |
| E-303 | De-identify, don't cascade | FW U13 | Phase 6 |
| E-304 | Complete export + audit | FW | Phase 6 |
| E-305 | Correction request → IO | FW | Phase 6 |
| E-306 | Backup retention + purge on restore | FW | Phase 2 |
| E-307 | Next-of-kin process | FW | Phase 9 |
| E-310 | TalkBack/switch tests; Please Call Me | FW | Phase 5 |
| E-322 | Coping demo path | CT §4 | Phase 4 |
| E-324 | Sticker do-not-use list | STK | Phase 6 |
| E-325 | Sticker imagery rules | STK | Phase 6 |
| E-327 | Sticker open decisions | STK | Phase 6 |
| E-328 | 70 flagged sticker rows | STK | Phase 9 |
| E-336 | Partner demo | CP | Phase 4 |
| E-344 | Pros' hours | BA | Phase 6 |
| E-349 | Consultation online queue | HF; CC | Phase 6 |
| E-354 | Restorative bans, probation | CC | Phase 9 |
| E-355 | Sealed envelope | CC | Phase 10 |
| E-356 | Decliner follow-up research | CC | Phase 10 |
| E-357 | Opportunity hubs | CC | Phase 10 |
| E-358 | Divorce circle | CC | Phase 10 |
| E-361 | Feed order, pro content intervals | CC | Phase 6 |
| E-381 | Count abandoned drafts | CAN 29 Oct | Phase 9 |
| E-382 | Verdict 1 | VER | Track D (documents) |
| E-383 | Verdict 2 | VER | Track D (documents) |
| E-392 | Verdict 5 | VER | Phase 3 |

## Governance (Annex A4)

| ID | What it is | Source | Placement |
|---|---|---|---|
| G-004 | Is there a scoring rubric or weighting? (T&Cs: none; "including but not limited to") | TC | Phase 4 |
| G-009 | Due-diligence folder: CIPC; SARS tax compliance; CPUT institutional confirmation; technical spec; test evidence; ethics status; POPIA summary; NDA and advisor agreements | WIN §4; GL p.6 | Phase 4 |
| G-010 | 10-slide deck, 2-page technical summary, 3-min video with offline backup | WIN §2; WT C9; EVAL §5 | Phase 4 |
| G-014 | Demo-day guards: Wi-Fi failure, clean phone, a judge taps "I'm not safe" (2nd device claims it), open the app twice beforehand, 3-min timed rehearsal, honest "real man?" answer | WT §14 Y1–Y6 | Phase 4 |
| G-017 | Keep TRL 4 everywhere; TIA target G = 6: "Confirm with CPUT before committing to G" | WT C8; TIA6 §I | Phase 4 |
| G-018 | Mark confidential information (s12.2); media consent separate (s14.5–14.7) | TC | Phase 4 |
| G-019 | Hallway test: 5–8 men, synthetic accounts, "before Stage 3"; script and consent note; also the R17 test | WT §18 U7; CAN 19 Oct, 25 Oct | Phase 4 |
| G-021 | Advisory board (clinical, legal/privacy, tech/security, lived experience) with credentials | WT T3, §18; CAUD §N | Phase 9 |
| G-022 | Letters of support: SADAG, a clinician, CPUT, a provincial health contact | WT D1; IDA; SEB | Phase 4 |
| G-035 | Manus price LOW confidence: "Replace these with your actual invoice amount before submitting" | TIA6 limit 3 | Phase 9 |
| G-036 | VAT on imported digital services applied inconsistently | TIA6 limit 7 | Phase 9 |
| G-041 | TIA 3.1f "[confirm — none known]"; 3.1g | TIA6 §H | Phase 9 |
| G-044 | Export dated git history, tags and originals; email them to self | BIP | Phase 9 |
| G-045 | Pipeline of 3+ funders; milestone budget | WT B3 | Phase 9 |
| G-046 | AI Fluency Company workshop R5,000 ("scope and VAT unconfirmed") | TIA6 M0 | Phase 9 |
| G-047 | Accessibility audit and re-audit, DevOps consultant, code review, test phones | TIA6 M1, §F | Phase 9 |
| G-051 | CIPC beneficial ownership "within 10 Business Days of incorporation" and of any change | SHA 3.4 | Phase 0 |
| G-060 | Indigenous-knowledge question to CPUT (vernacular idioms) | IDA | Phase 9 |
| G-062 | Sticker commission IP, logo ownership, trade mark (2 classes R1,180), domain, email | WT L10; TIA6 M4 | Phase 9 |
| G-070 | Information Officer (eServices), impact assessment (Reg 4(1)(b)), s22 breach procedure, PAIA manual: "BEFORE any real user data" | DOCX-RMAP §3.1 #7; DOCX-DL; WT L6; IDA | Phase 9 |
| G-083 | Licences: fonts (OFL); Stanley-Brown (own plan used); stigma scale; voice data (no commercial isiZulu) | AMD §5; CAN 24, 29 Oct | Phase 9 |
| G-093 | Directory verified core (about 50–80 entries, dialled); "not yet checked" label; substance-use services | IDA; CAUD §H; CAN 25, 29 Oct; OQ2 Q8 | Phase 9 |
| G-096 | Hilda 20-min walk-through (Q54) | OQ2 | Phase 7 |
| G-097 | Postvention and critical-incident protocol; media comms protocol | WT K12, G6, §18 | Phase 9 |
| G-098 | Safe-messaging guidelines and room rules | WT K8 | Phase 9 |
| G-102 | Name who does the safety work for the demo and hallway test | CAN 19 Oct | Phase 4 |
| G-108 | GBV reviewer sign-off on framing | WT E3 | Phase 9 |
| G-114 | Pen test before launch; top ASVS items (32 gaps) | WT P1; DOCX-DL; DOCX-MDR | Phase 9 |
| G-117 | Indemnity, liability and cyber insurance: "Quote before launch" (est. R23,255) | WT B5; TIA6 | Phase 9 |
| G-118 | CPD accreditation "applied for after the competition" | CAN | Phase 10 |
| G-119 | Founding-cohort invite-only launch; content calendar | CAN 26 Oct; WT U11 | Phase 9 |
| G-120 | Podcast launch "1 November 2026" | WEB; (memory) | Phase 0 |
| G-121 | Website before a real waitlist: legal identity, privacy contact, retention; verified helpline links only | WEB | Phase 9 |
| G-122 | Official-channels list and impersonation guard around the podcast and events | ARC lesson 7 | Phase 9 |
| G-125 | Launch dates and report period "operator's to decide" | FRV | Phase 9 |
| G-126 | Outside human cold read of the Foundations doc | FRV #3 | Track D (documents) |
| G-150 | OQ2 to confirm: Q39, Q44/47, Q94, Q59 | OQ2 | Phase 9 |
| G-151 | 4 Oct opens: sign-up limit, flood proposal, deception-layer review, 2-of-2 recovery, push at all, synthetic-call cap, avatar reviewer, Tier B status, feelings consent, sanctions data | OQ2 | Phase 9 |
| G-152 | Items only in OQ1 (Q7–Q10, Q14, Q24, Q48); resolution unverified | OQ1; OQ2 header | Phase 9 |
| G-155 | Key-person risk: second technical person, handover | WT T1 | Phase 9 |
| G-156 | Founders' time split | WT T2 | Phase 9 |
| G-157 | Test the name with men | WT G4 | Phase 9 |
| G-158 | Real iPhone/Safari offline run | WT R6 | Phase 8 |

