# MCSA: open questions v2, consolidated and prioritised (3 Oct 2026)

**Replaces:** `MCSA_Open_Questions_v1.md` (Q1–Q62) and the questions asked later in chat (Q63–Q98).

**What changed:**
- Questions are de-duplicated.
- Questions answered by the build are removed (passkeys, SBOM, AI governance gate, slow-network tests, F-001).
- Questions answered by you in chat are removed (timeouts, admins, clinical lead, hardware rule).

The old number is in brackets so you can trace each one.

> **Status (4 Oct 2026): answered.**
> - The operator answered Q1–Q95 in chat on 3–4 Oct. Every answer is recorded in the **DECISIONS** block of `CLAUDE_CODE_MASTER_PROMPT_v2.md`; that block is the record, and this file is kept for traceability.
> - **Still open:**
>   - Q54 (the Hilda walk-through);
>   - Q81 (the 24/7 budget);
>   - Q83 (which pooler and key-vault choice);
>   - Q84 (pen test: no reply, look for others);
>   - Q91 (TIA: no reply);
>   - Q92 (city and who was told).
> - **To confirm** (my reading of a short answer):
>   - Q39 ("1+2 if not pre-agreed");
>   - Q44/Q47 (mesh sooner);
>   - Q94 (option 1);
>   - Q59 (who reviews the clinical lead).
> - **Agentic defences (4 Oct):** recorded in DECISIONS §T. **Open:**
>   - the sign-up limit value;
>   - the crisis-flood proposal (needs approval);
>   - lawyer review of the deception layer.
> - **The Rail (4 Oct):** recorded in DECISIONS §S. **Open:**
>   - the recovery path if a 2-of-2 key holder is unavailable;
>   - the key vault (Q83);
>   - proposed R10, the single transport module (confirm);
>   - lawyer items.
> - **Pep talks + R9 (4 Oct):** recorded in DECISIONS §R. **Open:**
>   - push notifications at all;
>   - the synthetic-call cap;
>   - the clinician's Heavy and Low wording;
>   - s72 for mood data (lawyer).
> - **Proposed, awaiting a decision (DECISIONS §Q):** the expert course engine, the recruitment and entrepreneurship hubs, and separation support.
> - **Avatar (4 Oct):** recorded in DECISIONS §P. **Open:**
>   - who reviews avatar change requests;
>   - the image provider (Google SA region unconfirmed);
>   - s72 for live generation (lawyer).
> - **Analytics (4 Oct):** recorded in DECISIONS §O. **Open:** the lawyer confirms the Tier B pseudonymous status and that destroying the map de-identifies it.
> - **Onboarding + review (4 Oct):** recorded in DECISIONS §N. **Open:**
>   - the goal presets wording;
>   - the accessibility-first order (confirm);
>   - whether the feelings consent can be required (lawyer).
> - **Bans (4 Oct):** recorded in DECISIONS §M. **Open:** whether safety data (sealed envelope, check-ins, "May we help you?" answers) may ever be used in sanctions.
> - **4 Oct discussion round:** recorded in DECISIONS §L. It covers R2, R3, R7, blockchain and regulated forgetting, Q33, Q57, Q59, the sealed envelope, and F-011 first.
> - In chat, Tier 1 was asked with Q1 split in two, so chat Q3–Q16 are Q2–Q15 here.

**How to answer:** "Q3: Track 3", "Q12: yes". **Tier 1 unblocks the build and the competition**, so start there. Anything you skip stays open.

**Limitations:**
- Q93–Q95 lost their original wording when the chat was compacted, so they're described, not quoted.
- Questions only a lawyer or clinician can answer are listed separately at the end, for them, not you.

---

## Tier 1: answer first (blocks the build or the competition)
1. **Who is the named Applicant on our entry, and on your partner's?** If both name the same university, T&Cs s4.7 may count them as one Applicant with two entries. [old Q1–2]
2. **Which primary track did we enter?** 1 Devices, 2 AI triage, or 3 Secure workflow. [old Q3]
3. **Shall I draft the email to info@satechchallenge.co.za?** It would ask about the rubric, shortlist date, presentation format and length, live demo, and the s4.7 question. [old Q4]
4. **Approve F-009 Option A?** In-app retry plus server idempotency, so a help request is never lost or duplicated, and never shown as sent until confirmed. [L76; plan P1-01]
5. **Approve F-008?** Distress posts get real outcomes. [plan P1-02]
6. **Merge `main` to the last green commit, and CI matrix:** all five browsers on every push, or Chromium per push with the full matrix nightly and before merges? [build review]
7. **Approve the AI evaluation spend** (44 synthetic calls, your key)? Who reviews the expected answers? [L75]
8. **Will you dial the 7 crisis numbers** and the 3 directory records, and run the zero-airtime tests (Please Call Me and 0800 on all four networks)? When? [§12.4; v1 Q83]
9. **Do you own a low-end Android phone** for the demo? Which model? [hardware rule]
10. **Confirm distress-queue access:** verified pros keep it "as now", or only on a rota? [old Q15]
11. **Shall I place the consolidation pack in the repo** at `docs/consolidation/` (four files, plus the Permission Layer spec) so Claude Code can read it? Nothing else in the repo changes.
12. **Breached-passphrase check mode:** (a) a downloaded list checked in-country, or (b) the range API, which sends 5 hash characters offshore? [old Q86]
13. **Timelock delay for crisis-setting changes**, e.g. 24 hours, with a logged clinical-lead emergency override? [old Q69; plan P1-11]
14. **Recovery code and the staff second factor:** keep the current behaviour (H5), or require the second factor for staff recovery? [ASVS item 1]
15. **Adopt the 8-step demo** and freeze new features until it's built and rehearsed? [old Q5–6]

## Tier 2: design rules (each becomes a rule Claude Code enforces)
16. **R1** Privacy by default; anonymous modes indistinguishable from normal use? [old Q94]
17. **R2** No automatic linking of anonymous and identified activity, only by his choice? [old Q95]
18. **R3** Three tiers: anonymous, pseudonymous, identified by choice. Lock it? [old Q77]
19. **R4** Per-message rule: urgent gets more rungs, sensitive gets fewer; off-app channels content-free only? [old Q84]
20. **R5** Minimum group sizes before any count, review or locality shows? [privacy round 2]
21. **R6** Every approval shows exactly what will happen (what-you-see-is-what-you-sign)? [privacy round 2]
22. **R7** No channel forces a payment trail linking him to MCSA? [privacy round 2]
23. **R8** Re-identification red-team test before any data release? [old Q96]
24. **No blockchain:** borrow its techniques only? [old Q71]
25. **Five Safes plus differential privacy** for every number that leaves MCSA? [old Q63]
26. **A different pseudonym per study**, with two-person, ethics-approved re-linking? [old Q64]
27. **Bundle Protocol store-carry-forward** as the model for all offline sync? [old Q98]
28. **"Financial-grade information handling"** as a principle (exactly-once, reconciled, traced)? [old Q75]
29. **"Trust anchor" strategy:** MCSA issues, publishes, revokes and verifies? [old Q72]
30. **"Amazon + AWS"**: the app as first customer of an internal backbone, built as modules now and split later. Adopt? [consolidation]

## Tier 3: product decisions
**Permission Layer**
31. **Product name** for the white-label layer? [PL §12]
32. **Request expiry 72 h and re-ask cooldown 30 days**, or other values? [PL §12]
33. **May pros message men** in a care relationship who allowed it? This changes "an expert never initiates". [PL §12]
34. **Pre-agreed MCSA check-ins**, subject to a clinician's wording? [PL §12]
35. **No marketing messages to men at all?** [PL §12]
36. **Identified pro-to-pro consults only with the man's permission**, never on the "in his interest" route alone? [old Q21]
37. **Before records exist, "Request access" shows:** (a) his own check-ins and bookings, or (b) wait for records? [old Q11]

**"May we help you?"**
38. **Tickets he didn't ask for wait for his "yes"** before a pro contacts him? [old Q12]
39. **After "No thanks", caring check-ins only if he agreed beforehand?** [old Q13]
40. **"Why did you say no" research:** anonymous by design, one response per man? [old Q79]

**AI**
41. **Make Verified Consult the AI showcase?** Keep the name? [old Q22–23]
42. **Can the man read, correct or refuse his transcript and summary?** Recommended: yes. [old Q32]
43. **Discard consultation audio straight after transcription?** Recommended: yes. [old Q33]

**Reach and offline**
44. **Adopt the reach ladder,** with mesh as the top rung after the pilot? [old Q80]
45. **Shall I draft the Datafree enquiry** (zero-data app, including whether voice and video are allowed)? You'd send it. [old Q81, Q85]
46. **Please Call Me callback line:** who staffs it? Are you OK with seeing his number? [old Q82]
47. **Mesh relay** (native Android) on the long-term roadmap? [old Q80 earlier]

**Shared-phone safety**
48. **Neutral app icon and name** (G3)? [build]
49. **Leave-no-trace mode plus quick exit** now? [old Q90]
50. **Explore a duress PIN** with the clinician and lawyer? [old Q91]

**Billing and admin**
51. **Payments in the pilot:** on, or designed but kept off? [old Q25]
52. **Billing rail after the competition** (checker, then switch partner, then AI rejection desk), and a roadmap slide only for the competition? [old Q26–27]
53. **Shall I draft questions for the switching houses**? You'd send them. [old Q28]
54. **Admin-convenience features into the plan**, plus a 20-minute walk-through with Hilda? [old Q29]
55. **Pro interface language:** English only, or all five? [old Q30]
56. **How often to re-check pro registration**? [old Q31]
57. **Call relay (TURN):** self-host, or a vendor? [old Q34]
58. **Live captions:** on-device, in-country provider, or none? [old Q35]

## Tier 4: roles and community
59. **Moderator sanction ladder** and how long each step lasts? [old Q36]
60. **Approve the staff-trust screens ST1–ST7?** [old Q37]
61. **Publish moderation numbers** publicly, or to funders only? [old Q38]
62. **Paid or volunteer moderators?** [old Q39]
63. **Grootman AI from metadata only** (keep Decision Record line 507)? [old Q40]
64. **Approve the bigbro proposal** (§12.6), with coordinator matching, voice, groups, no in-person? [old Q41]
65. **Mentor team:** moderators, or a coordinator role? [old Q42]
66. **Mentees per grootman, and the supervisor ratio?** [old Q43]
67. **May a grootman message first** within a pairing? [old Q44]
68. **Anonymous concern channel** (code names) in the pilot? [old Q87]
69. **Anonymous verified reviews** for services and directory only, not pros? [old Q93]
70. **Members' passkeys** after the shared-phone review (U26)? [L74]

## Tier 5: long-term strategy
71. **"Bloomberg-style intelligence, without the ad-tech"** as the vision? [old Q45]
72. **A separate entity or data trust** for the backbone and intelligence business? (The consolidation recommends one.) [old Q46]
73. **First intelligence product:** sponsor dashboards, or the "State of SA Men" report? [old Q47]
74. **Keep pharma out as a buyer** until legal and ethics review? [old Q49]
75. **Open-source the non-secret core** (Health Kit)? [old Q50]
76. **First Care Circle use case?** [old Q51]
77. **Shareable by default:** summaries only, or full notes with his consent? Lock "private process notes"? [old Q52]
78. **Alliance partners** you'd want? [old Q53]
79. **Research go-ahead:** map SA practice-management and EHR vendors and how they'd connect? (Gap 6) [consolidation]
80. **Backbone developer platform** (sandbox, SDKs, status page): when? [consolidation]

## Tier 6: technology, security and operations
81. **24/7 human operations:** who staffs the on-call rota, and what's the budget? (The biggest operational gap.) [consolidation gap 2]
82. **Upgrade TypeScript 6 to 7**: now or later? [old Q54]
83. **Pooler and key-management choices?** [old Q55]
84. **Pen test:** any reply to your form? [old Q56]
85. **Vulnerability disclosure policy and patch timelines?** [old Q57]
86. **Signed build provenance:** public Sigstore (writes the private repo's name to a public log), GitHub Enterprise, or stay at Level 1? [L86]
87. **Oblivious HTTP relay partner** in the pilot? [old Q92]
88. **Threat-intelligence monitoring budget** after launch? [old Q88]
89. **Anonymous tokens to replace per-IP limits** (Claude Code checks for an audited library first)? [old Q78]
90. **Add the "Where's my referral?" tracking and the daily reconciliation job?** [old Q76]
91. **TIA pre-seed (closed 1 Oct):** did Halimah confirm whether the revised budget and personnel costs were accepted? [old Q58]
92. **Invention disclosure facts only you hold:** city, "reduced to practice" date, who you've told. [old Q59]

## Tier 7: lost wording (please confirm, or ask me to re-pose)
93. **SAHPRA wording fixes:** which of options A, B and C did you pick for rewording "triage" and "decision support"? [old Q60]
94. **Linux accessibility tools:** adopt Orca and TalkBack testing, and eSpeak NG voices? [old Q61]
95. **API pricing decisions:** the WhatsApp bot, payments, and phone-line fallback. Any go-aheads? [old Q62]

---

## Not yours: for the lawyer and clinician (collected)
- **Lawyer:**
  - in-app consent as "writing" (NHA s14(2), ECTA s12);
  - s72 cross-border for AI and hosting;
  - s21 operator agreements (Fly.io, Anthropic, future tenants);
  - s57 prior authorisation for cross-organisation identifier linking;
  - retention schedule (unblocks crypto-shredding);
  - research route (s27, ethics);
  - HPCSA rules on reviews and testimonials;
  - duress PIN;
  - the backbone's legal structure.
- **Clinician:**
  - crisis thresholds and lexicon;
  - the F-010 event list;
  - "May we help you?", check-in and help-page wording;
  - the Verified Consult checklist;
  - velocity-alert numbers;
  - the late check-in decision (L72);
  - sticker phrases.
