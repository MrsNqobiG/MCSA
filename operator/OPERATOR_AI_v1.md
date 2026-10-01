<!-- Operator decisions in session, 1 Oct 2026. Precedence: an operator message (CLAUDE.md §1 item 1). Recorded by the build; the operator's own words are quoted exactly. -->

# OPERATOR: AI, under irreproachable ethics, legality and accuracy · v1 · 1 Oct 2026

## The operator's words (1 Oct 2026)
- "approve dependency addition"
- "no-AI rule.... add AI without compromising irreproachable ethics and legality and accuracy standards"
- "offline check-in that waited for hours should still ecalate" *(sic)*

## Choices made on 1 Oct, in answer to the build's questions
- **First AI:** the moderator assistant (moderator spec M10), on the reports queue only.
- **Provider and legality:** Anthropic's Claude API, **behind a legal gate**. AI is off by default. The demo runs on synthetic posts only. Real people's data is refused at start-up until a lawyer's sign-off is recorded, covering the POPIA s72 cross-border transfer and an s21 operator agreement.
- **Passkeys:** staff only. Members wait for the shared-phone review (audit plan U26).

## What this changes
The Master Decision Record's general stance of "no AI at launch" is replaced by this: **AI may assist people off the crisis path; a person decides every action that affects anyone.**

## What does NOT change (each stays binding)
1. **CLAUDE.md §2 [LOCKED]:** "No AI, no ML model, no classifier anywhere on the crisis path." Untouched. No AI on the help path, the A7 button, triage, tickets, the distress queue, check-ins or anything clinical.
2. **Decision Record line 507:** no AI processing of mentor conversations.
3. **The moderator spec:** AI never receives distress-queue items. A post that the keyword pre-sort flags for distress or GBV is never sent to AI.
4. **POPIA s71:** no decision based solely on automated processing. Every AI output is a suggestion a named person approves, edits or rejects, and the person's decision is recorded.
5. **Legality before data:** no real person's content reaches an AI provider until the legal gate is signed (`config/ai-governance.v0.json`). The code refuses to start in live mode without it.
6. **Accuracy is measured, never claimed:** every AI feature has a synthetic evaluation set and a published measured result before it is relied on. A paid evaluation runs only with the operator's approval and the operator's own key.
7. **Transparency:** AI output is always labelled as AI and shows its reason. The privacy centre says where AI is used.

## Open items this creates
- **[LAWYER]** The s72 basis for processing outside South Africa, the s21 operator agreement with Anthropic, the data-retention terms, and whether members must be told or asked.
- **[LAWYER + REGULATORY]** For any later clinical AI (the professional spec's P8a transcripts and summaries): SAHPRA MD08 medical-device status. **Not in scope of this addendum.**
- **[OPERATOR]** The Anthropic account, the API key (set by the operator as an environment variable, never pasted into chat), and the spend for evaluations.
- **[CLINICIAN, recommended]** Confirm the operator's late-check-in decision (ledger L72).
